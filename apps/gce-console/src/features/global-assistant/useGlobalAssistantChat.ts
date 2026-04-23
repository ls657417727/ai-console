import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { extractChartFromEvent } from '@/components/chat-chart'
import {
  chatConversationLatestGet,
  chatHistoryGet,
} from '@/servers'
import type {
  GlobalAssistantMessage,
  InputLockState,
  SessionMode,
  StopState,
  UseGlobalAssistantChatParams,
  WsAssistantMessage,
  HistoryTimeRange,
} from './chat-runtime/types'
import {
  HISTORY_PAGE_SIZE,
  collectHistoryTimeRange,
  createChatId,
  createMessageId,
  formatHistoryTimestamp,
  mapHistoryMessages,
  mergeHistoryTimeRange,
  normalizeChatHistory,
} from './chat-runtime/history'
import { extractErrorMessage, parseMessageChunk } from './chat-runtime/message-parser'
import {
  applyAssistantChunk,
  type MessageMergeTracker,
} from './chat-runtime/message-merge'
import { buildRuntimeWsUrl, closeWs, parseWsPayload, sendWsJson } from './chat-runtime/ws-client'
import { HIDDEN_RUN_LOG_CATEGORIES } from './constants'

/**
 * 全局助手主对话 Hook：
 * - 管理消息/输入锁/停止按钮/历史分页状态；
 * - 管理 WS 连接与消息生命周期；
 * - 对外暴露稳定 API，供 Entry 容器层消费。
 */

const STOP_GRACE_TIMEOUT = 1800

export type { WsAssistantMessage, GlobalAssistantMessage }

export const useGlobalAssistantChat = ({
  wsUrl,
  assistantId,
  assistantName,
  assistantDescription = '',
  enableHistory = true,
  includeChatId = true,
}: UseGlobalAssistantChatParams) => {
  const [messages, setMessages] = useState<GlobalAssistantMessage[]>([])
  const [chatId, setChatId] = useState(() => createChatId())
  const [inputLock, setInputLock] = useState<InputLockState>({
    locked: false,
    reason: '',
  })
  const [stop, setStop] = useState<StopState>({
    show: false,
    disable: false,
  })
  const [readyState, setReadyState] = useState<number>(WebSocket.CLOSED)
  const [sessionMode, setSessionMode] = useState<SessionMode>('fresh')
  const [hasVisibleNonHiddenTextInCurrentRun, setHasVisibleNonHiddenTextInCurrentRun] =
    useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false)
  const [historyHasMore, setHistoryHasMore] = useState(false)
  const [historyTimeRange, setHistoryTimeRange] = useState<HistoryTimeRange | null>(null)

  const messagesRef = useRef(messages)
  const inputLockRef = useRef(inputLock)
  const wsRef = useRef<WebSocket | null>(null)
  const openPromiseRef = useRef<Promise<boolean> | null>(null)
  const openResolveRef = useRef<((value: boolean) => void) | null>(null)
  const currentChatIdRef = useRef(chatId)
  const continueRef = useRef(false)
  const hasVisibleNonHiddenTextInCurrentRunRef = useRef(false)
  const mergeTrackerRef = useRef<MessageMergeTracker>({
    assistantMessageId: null,
    runLogMessageIds: {},
  })
  const stopFallbackTimerRef = useRef<number | null>(null)
  const manualCloseRef = useRef(false)
  const historyCursorRef = useRef<number | null>(null)
  const historyBootstrapRef = useRef(false)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    inputLockRef.current = inputLock
  }, [inputLock])

  const clearStopFallbackTimer = useCallback(() => {
    if (stopFallbackTimerRef.current === null) return
    window.clearTimeout(stopFallbackTimerRef.current)
    stopFallbackTimerRef.current = null
  }, [])

  const releaseRunningState = useCallback(() => {
    clearStopFallbackTimer()
    mergeTrackerRef.current = {
      assistantMessageId: null,
      runLogMessageIds: {},
    }
    hasVisibleNonHiddenTextInCurrentRunRef.current = false
    setHasVisibleNonHiddenTextInCurrentRun(false)
    setInputLock({ locked: false, reason: '' })
    setStop({ show: false, disable: false })
  }, [clearStopFallbackTimer])

  useEffect(() => {
    currentChatIdRef.current = chatId
  }, [chatId])

  const closeSocket = useCallback(() => {
    clearStopFallbackTimer()
    manualCloseRef.current = true
    if (openResolveRef.current) {
      openResolveRef.current(false)
      openResolveRef.current = null
    }
    openPromiseRef.current = null
    closeWs(wsRef.current)
    wsRef.current = null
    setReadyState(WebSocket.CLOSED)
  }, [clearStopFallbackTimer])

  const resetSession = useCallback(() => {
    closeSocket()
    const nextChatId = createChatId()
    setMessages([])
    setChatId(nextChatId)
    currentChatIdRef.current = nextChatId
    continueRef.current = false
    hasVisibleNonHiddenTextInCurrentRunRef.current = false
    setHasVisibleNonHiddenTextInCurrentRun(false)
    mergeTrackerRef.current = {
      assistantMessageId: null,
      runLogMessageIds: {},
    }
    setInputLock({ locked: false, reason: '' })
    setStop({ show: false, disable: false })
    setSessionMode('fresh')
    setHistoryLoading(false)
    setHistoryLoadingMore(false)
    setHistoryHasMore(false)
    setHistoryTimeRange(null)
    historyCursorRef.current = null
    clearStopFallbackTimer()
  }, [clearStopFallbackTimer, closeSocket])

  const applyHistoryMessages = useCallback(
    (historyMessages: GlobalAssistantMessage[], mode: 'replace' | 'prepend') => {
      setMessages((prev) => {
        const merged = mode === 'prepend' ? [...historyMessages, ...prev] : historyMessages
        const seenKeys = new Set<string>()
        const deduped: GlobalAssistantMessage[] = []

        for (const item of merged) {
          const key =
            typeof item.messageId === 'number' ? `mid:${item.messageId}` : `id:${item.id}`
          if (seenKeys.has(key)) continue
          seenKeys.add(key)
          deduped.push(item)
        }

        let earliestMessageId: number | null = null
        for (const item of deduped) {
          if (typeof item.messageId !== 'number') continue
          earliestMessageId =
            earliestMessageId === null
              ? item.messageId
              : Math.min(earliestMessageId, item.messageId)
        }
        historyCursorRef.current = earliestMessageId

        return deduped
      })
    },
    []
  )

  const bootstrapLatestConversation = useCallback(async () => {
    if (!enableHistory) return false
    if (historyBootstrapRef.current) return false
    historyBootstrapRef.current = true
    setHistoryLoading(true)
    setHistoryLoadingMore(false)

    try {
      const { data: latestConversation, error: latestError } =
        await chatConversationLatestGet()
      if (latestError) {
        setSessionMode('fresh')
        setHistoryHasMore(false)
        setHistoryTimeRange(null)
        historyCursorRef.current = null
        return false
      }

      const latestConversationId = latestConversation?.conversationId?.trim()
      if (!latestConversationId) {
        setSessionMode('fresh')
        setHistoryHasMore(false)
        setHistoryTimeRange(null)
        historyCursorRef.current = null
        return false
      }

      const { data: historyPayload, error: historyError } = await chatHistoryGet({
        flow_id: assistantId,
        chat_id: latestConversationId,
        page_size: HISTORY_PAGE_SIZE,
      })
      if (historyError) {
        setSessionMode('fresh')
        setHistoryHasMore(false)
        setHistoryTimeRange(null)
        historyCursorRef.current = null
        return false
      }

      const historyRows = normalizeChatHistory(historyPayload)
      const historyMessages = mapHistoryMessages(historyRows)
      if (!historyMessages.length) {
        setSessionMode('fresh')
        setHistoryHasMore(false)
        setHistoryTimeRange(null)
        historyCursorRef.current = null
        return false
      }

      closeSocket()
      setChatId(latestConversationId)
      currentChatIdRef.current = latestConversationId
      continueRef.current = false
      mergeTrackerRef.current = {
        assistantMessageId: null,
        runLogMessageIds: {},
      }
      setInputLock({ locked: false, reason: '' })
      setStop({ show: false, disable: false })
      applyHistoryMessages(historyMessages, 'replace')
      setSessionMode('history')
      setHistoryHasMore(historyRows.length >= HISTORY_PAGE_SIZE)
      setHistoryTimeRange(collectHistoryTimeRange(historyRows))
      return true
    } catch {
      setSessionMode('fresh')
      setHistoryHasMore(false)
      setHistoryTimeRange(null)
      historyCursorRef.current = null
      return false
    } finally {
      setHistoryLoading(false)
    }
  }, [applyHistoryMessages, assistantId, closeSocket, enableHistory])

  const loadMoreHistory = useCallback(async () => {
    if (!enableHistory) return false
    if (sessionMode !== 'history') return false
    if (historyLoading || historyLoadingMore || !historyHasMore) return false

    const runtimeChatId = currentChatIdRef.current
    const cursor = historyCursorRef.current
    if (!runtimeChatId || typeof cursor !== 'number') {
      setHistoryHasMore(false)
      return false
    }

    setHistoryLoadingMore(true)
    try {
      const { data: historyPayload, error: historyError } = await chatHistoryGet({
        flow_id: assistantId,
        chat_id: runtimeChatId,
        message_id: cursor,
        page_size: HISTORY_PAGE_SIZE,
      })
      if (historyError) return false

      const historyRows = normalizeChatHistory(historyPayload)
      const historyMessages = mapHistoryMessages(historyRows)
      if (!historyMessages.length) {
        setHistoryHasMore(false)
        return false
      }

      const previousCursor = historyCursorRef.current
      applyHistoryMessages(historyMessages, 'prepend')
      setHistoryTimeRange((current) => mergeHistoryTimeRange(current, historyRows))
      const nextCursor = historyCursorRef.current
      const hasProgress =
        typeof previousCursor === 'number' &&
        typeof nextCursor === 'number' &&
        nextCursor < previousCursor

      setHistoryHasMore(hasProgress && historyRows.length >= HISTORY_PAGE_SIZE)
      return hasProgress
    } catch {
      return false
    } finally {
      setHistoryLoadingMore(false)
    }
  }, [
    applyHistoryMessages,
    assistantId,
    historyHasMore,
    historyLoading,
    historyLoadingMore,
    enableHistory,
    sessionMode,
  ])

  const updateAssistantMessage = useCallback(
    ({
      category,
      chunkText,
      chunkReasoning,
      thought,
      markEnd = false,
      preferNew = false,
      cover = false,
      files,
      chart,
      logKey,
    }: {
      category: string
      chunkText: string
      chunkReasoning: string
      thought?: string
      markEnd?: boolean
      preferNew?: boolean
      cover?: boolean
      files?: WsAssistantMessage['files']
      chart?: WsAssistantMessage['chart']
      logKey?: string
    }) => {
      setMessages((prev) => {
        const merged = applyAssistantChunk({
          prevMessages: prev,
          tracker: mergeTrackerRef.current,
          category,
          chunkText,
          chunkReasoning,
          thought,
          markEnd,
          preferNew,
          cover,
          files,
          chart,
          logKey,
        })
        mergeTrackerRef.current = merged.tracker
        return merged.messages
      })
    },
    []
  )

  const handleIncomingMessage = useCallback(
    (data: WsAssistantMessage) => {
      const currentChatId = currentChatIdRef.current
      if (includeChatId && data.chat_id && currentChatId && data.chat_id !== currentChatId)
        return

      if (data.category === 'error') {
        clearStopFallbackTimer()
        setInputLock({ locked: true, reason: extractErrorMessage(data) })
        setStop({ show: false, disable: false })
        mergeTrackerRef.current = {
          assistantMessageId: null,
          runLogMessageIds: {},
        }
        return
      }

      const category = data.category || 'answer'
      const shouldHideRunLog = HIDDEN_RUN_LOG_CATEGORIES.has(category)
      const chunk = parseMessageChunk(data.message)
      const thought =
        typeof data.intermediate_steps === 'string' ? data.intermediate_steps : ''
      const files = Array.isArray(data.files) ? data.files : undefined
      const chart = extractChartFromEvent(data)
      const hasVisibleNonHiddenTextChunk =
        !shouldHideRunLog && Boolean(chunk.text.trim() || chart)

      if (
        hasVisibleNonHiddenTextChunk &&
        !hasVisibleNonHiddenTextInCurrentRunRef.current
      ) {
        hasVisibleNonHiddenTextInCurrentRunRef.current = true
        setHasVisibleNonHiddenTextInCurrentRun(true)
      }

      if (data.type === 'begin') {
        if (!continueRef.current) {
          setStop({ show: true, disable: false })
        }
        return
      }

      if (data.type === 'start') {
        if (!continueRef.current) {
          setStop({ show: true, disable: false })
        }
        if (!shouldHideRunLog) {
          updateAssistantMessage({
            category,
            chunkText: chunk.text,
            chunkReasoning: chunk.reasoning,
            thought,
            preferNew: true,
            markEnd: false,
            files,
            chart,
            logKey: data.extra,
          })
        }
        return
      }

      if (data.type === 'stream') {
        if (!shouldHideRunLog) {
          updateAssistantMessage({
            category,
            chunkText: chunk.text,
            chunkReasoning: chunk.reasoning,
            thought,
            markEnd: false,
            files,
            chart,
            logKey: data.extra,
          })
        }
        return
      }

      if (data.type === 'end' || data.type === 'end_cover' || data.type === 'over') {
        // 结束态控制：over 直接结束；end/end_cover 仅在出现可见非隐藏文本后才结束。
        clearStopFallbackTimer()
        if (!shouldHideRunLog) {
          updateAssistantMessage({
            category,
            chunkText: chunk.text,
            chunkReasoning: chunk.reasoning,
            thought,
            markEnd: true,
            cover: data.type === 'end_cover',
            files,
            chart,
            logKey: data.extra,
          })
        }
        const shouldReleaseRunningState =
          data.type === 'over' || hasVisibleNonHiddenTextInCurrentRunRef.current
        if (shouldReleaseRunningState) {
          setInputLock({ locked: false, reason: '' })
          setStop({ show: false, disable: false })
        }
        if (data.receiver?.is_self) {
          // 后端标记 is_self 时，下一次发送使用 continue。
          continueRef.current = true
        }
        return
      }

      if (data.type === 'close') {
        clearStopFallbackTimer()
        setInputLock({ locked: false, reason: '' })
        setStop({ show: false, disable: false })
      }
    },
    [clearStopFallbackTimer, includeChatId, updateAssistantMessage]
  )

  const connect = useCallback(
    async (targetChatId?: string) => {
      if (!wsUrl) return false
      if (wsRef.current?.readyState === WebSocket.OPEN) return true
      if (
        wsRef.current?.readyState === WebSocket.CONNECTING &&
        openPromiseRef.current
      ) {
        return openPromiseRef.current
      }

      const runtimeChatId = includeChatId
        ? targetChatId || currentChatIdRef.current
        : undefined
      const url = buildRuntimeWsUrl(wsUrl, runtimeChatId)

      manualCloseRef.current = false
      openPromiseRef.current = new Promise<boolean>((resolve) => {
        openResolveRef.current = resolve
        try {
          const ws = new WebSocket(url)
          wsRef.current = ws
          setReadyState(ws.readyState)

          ws.onopen = () => {
            setReadyState(ws.readyState)
            openResolveRef.current?.(true)
            openResolveRef.current = null
            openPromiseRef.current = null
          }

          ws.onmessage = (event) => {
            const payload = parseWsPayload(event.data)
            if (payload && typeof payload === 'object') {
              handleIncomingMessage(payload as WsAssistantMessage)
            }
          }

          ws.onclose = () => {
            clearStopFallbackTimer()
            wsRef.current = null
            setReadyState(WebSocket.CLOSED)
            if (openResolveRef.current) {
              openResolveRef.current(false)
              openResolveRef.current = null
            }
            openPromiseRef.current = null
            const latestLock = inputLockRef.current
            if (!manualCloseRef.current && latestLock.locked && !latestLock.reason) {
              setInputLock({ locked: false, reason: '' })
              setStop({ show: false, disable: false })
            }
          }

          ws.onerror = () => {
            clearStopFallbackTimer()
            wsRef.current = null
            setReadyState(WebSocket.CLOSED)
            if (openResolveRef.current) {
              openResolveRef.current(false)
              openResolveRef.current = null
            }
            openPromiseRef.current = null
            const latestLock = inputLockRef.current
            if (latestLock.locked && !latestLock.reason) {
              setInputLock({ locked: false, reason: '' })
            }
            setStop({ show: false, disable: false })
          }
        } catch {
          clearStopFallbackTimer()
          wsRef.current = null
          setReadyState(WebSocket.CLOSED)
          openResolveRef.current?.(false)
          openResolveRef.current = null
          openPromiseRef.current = null
        }
      })

      return openPromiseRef.current
    },
    [clearStopFallbackTimer, handleIncomingMessage, includeChatId, wsUrl]
  )

  const sendRaw = useCallback((payload: Record<string, unknown>) => {
    return sendWsJson(wsRef.current, payload)
  }, [])

  const buildPayload = useCallback(
    (action: string, text: string) => {
      const history = messagesRef.current.map((item) => ({
        message: item.text,
        category: item.category,
        isSend: item.role === 'user',
        thought: item.thought,
        reasoning_log: item.reasoning,
        files: item.files || [],
        chart: item.chart ?? null,
        end: item.end ?? true,
      }))

      const payload: Record<string, unknown> = {
        chatHistory: history,
        flow_id: assistantId,
        name: assistantName,
        description: assistantDescription,
        inputs: text ? { input: text } : {},
      }
      const runtimeChatId = currentChatIdRef.current || chatId
      if (includeChatId && runtimeChatId) {
        payload.chat_id = runtimeChatId
      }

      if (action === 'continue') {
        payload.action = action
      }

      return payload
    },
    [assistantDescription, assistantId, assistantName, chatId, includeChatId]
  )

  const sendMessage = useCallback(
    async (value: string) => {
      const text = value.trim()
      if (!text || inputLock.locked) return false

      // 发送阶段先把用户消息入栈，再进入“锁输入”状态，避免并发提交。
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId('user'),
          role: 'user',
          text,
          category: 'input',
          end: true,
          createdAt: Date.now(),
        },
      ])

      hasVisibleNonHiddenTextInCurrentRunRef.current = false
      setHasVisibleNonHiddenTextInCurrentRun(false)
      setInputLock({ locked: true, reason: '' })
      setStop({ show: true, disable: false })
      const action = continueRef.current ? 'continue' : ''
      continueRef.current = false
      const payload = buildPayload(action, text)
      const opened = await connect(currentChatIdRef.current)

      // 连接阶段若用户已手动终止，本次发送应中止，避免继续下发 payload。
      if (!inputLockRef.current.locked) {
        return false
      }

      if (!opened || !sendRaw(payload)) {
        setInputLock({ locked: false, reason: '连接失败，请重试' })
        setStop({ show: false, disable: false })
        return false
      }

      return true
    },
    [buildPayload, connect, inputLock.locked, sendRaw]
  )

  const stopRun = useCallback(() => {
    if (stop.disable) return
    setStop({ show: true, disable: true })
    const sent = sendRaw({ action: 'stop' })
    if (!sent) {
      releaseRunningState()
      return
    }

    // stop 不是强一致信号：若后端未回结束包，超时后本地兜底释放输入锁。
    clearStopFallbackTimer()
    stopFallbackTimerRef.current = window.setTimeout(() => {
      if (!inputLockRef.current.locked) {
        clearStopFallbackTimer()
        return
      }
      releaseRunningState()
    }, STOP_GRACE_TIMEOUT)
  }, [clearStopFallbackTimer, releaseRunningState, sendRaw, stop.disable])

  useEffect(() => {
    if (!wsUrl) {
      closeSocket()
      setReadyState(WebSocket.CLOSED)
    }
  }, [closeSocket, wsUrl])

  useEffect(() => {
    return () => {
      closeSocket()
    }
  }, [closeSocket])

  const placeholder = useMemo(() => {
    if (inputLock.reason) return inputLock.reason
    if (readyState === WebSocket.CLOSED && !wsUrl) return '当前会话不可用'
    return '请描述您的问题'
  }, [inputLock.reason, readyState, wsUrl])

  const historyTimeLabel = useMemo(() => {
    if (!historyTimeRange) return ''
    const startLabel = formatHistoryTimestamp(historyTimeRange.start)
    const endLabel = formatHistoryTimestamp(historyTimeRange.end)
    if (!startLabel || !endLabel) return ''
    if (historyTimeRange.start === historyTimeRange.end) return startLabel
    return `${startLabel} ~ ${endLabel}`
  }, [historyTimeRange])

  return {
    messages,
    chatId,
    sessionMode,
    readyState,
    historyLoading,
    historyLoadingMore,
    historyHasMore,
    historyTimeLabel,
    inputLock,
    hasVisibleNonHiddenTextInCurrentRun,
    stop,
    placeholder,
    sendMessage,
    stopRun,
    resetSession,
    bootstrapLatestConversation,
    loadMoreHistory,
    closeSocket,
  }
}
