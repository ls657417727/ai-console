import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import useFlowStore from '@/features/space/build/flow/flowStore'
import { useMessageStore as useFlowMessageStore } from '@/features/space/build/flow/FlowChat/messageStore'
import type { ChatMessageType, InputFormSchema } from '@/features/space/build/flow/FlowChat/chat-type'
import type { ChatChartPayload } from '@/components/chat-chart'
import { chatSensitiveAuthorizationGet, chatSensitiveAuthorizationRequestPost } from '@/servers'
import { useChatWebSocket } from './useChatWebSocket'

type FlowChatParam = {
  tab?: string
  key: string
  value?: unknown
}

type FlowChatGroup = {
  params: FlowChatParam[]
}

type FlowChatNodeData = {
  tab?: { value: string }
  group_params: FlowChatGroup[]
}

type FlowChatNode = {
  id: string
  data: FlowChatNodeData
}

export type FlowChatFlow = {
  id: string
  name: string
  nodes: FlowChatNode[]
  edges: unknown[]
  viewport: unknown
  logo?: string
  flow_type?: string
  data?: unknown
  [key: string]: unknown
}

type ChatInputPayload = {
  nodeId?: string
  msg?: string
  category?: string
  extra?: string
  files?: string[]
  source?: number
  message_id?: string
  formData?: Record<string, unknown>
}

type WsResponse = {
  category: string
  type?: string
  chat_id?: string | null
  message?: string | Record<string, unknown>
  message_id?: string | number | null
  source?: number
  extra?: string | Record<string, unknown>
  files?: unknown
  chart?: ChatChartPayload | null
  receiver?: { user_name?: string } | null
  flow_id?: string
  user_id?: number
  liked?: boolean | number
}

type SensitiveExtra = {
  contains_sensitive_info?: boolean
}

type InputFormEventDetail = {
  data: Record<string, unknown>
  msg: string
}

type OutputMsgEventDetail = {
  nodeId: string
  data: Record<string, unknown>
  message: ChatMessageType
}

type UseFlowChatParams = {
  wsUrl: string
  flow: FlowChatFlow | null
  chatId: string
  autoRun?: boolean
}

const FLOW_HIDDEN_CATEGORIES = new Set(['node_run', 'guide_question'])

const getFlowDisplayText = (message: ChatMessageType['message']): string => {
  if (typeof message === 'string') return message
  if (!message || typeof message !== 'object') return ''
  const payload = message as Record<string, unknown>
  if (typeof payload.msg === 'string') return payload.msg
  if (typeof payload.content === 'string') return payload.content
  if (typeof payload.output === 'string') return payload.output
  if (typeof payload.guide_word === 'string') return payload.guide_word
  return ''
}

const hasVisibleFlowMessage = (list: ChatMessageType[]): boolean =>
  list.some((item) => {
    if (FLOW_HIDDEN_CATEGORIES.has(item.category || '')) return false
    const text = getFlowDisplayText(item.message).trim()
    const hasFiles = Array.isArray(item.files) ? item.files.length > 0 : Boolean(item.files)
    const hasChart = Boolean(item.chart)
    const hasReasoning = Boolean(item.reasoning_log?.trim())
    return Boolean(text || hasFiles || hasChart || hasReasoning)
  })

const getSensitiveInfoFlag = (extra: WsResponse['extra']): boolean => {
  if (!extra) return false
  if (typeof extra === 'string') {
    try {
      const parsed = JSON.parse(extra) as SensitiveExtra
      return parsed.contains_sensitive_info === true
    } catch {
      return false
    }
  }
  return (extra as SensitiveExtra).contains_sensitive_info === true
}

const normalizeQrCodeBase64 = (value?: string): string => {
  const content = value?.trim()
  if (!content) return ''
  if (content.startsWith('data:image')) return content
  return `data:image/png;base64,${content}`
}

const getStreamChunkText = (message: WsResponse['message']): string => {
  if (typeof message === 'string') return message
  if (!message || typeof message !== 'object') return ''
  const payload = message as Record<string, unknown>
  if (typeof payload.msg === 'string') return payload.msg
  if (typeof payload.content === 'string') return payload.content
  if (typeof payload.output === 'string') return payload.output
  return ''
}

export const useFlowChat = ({
  wsUrl,
  flow,
  chatId,
  autoRun = true,
}: UseFlowChatParams) => {
  const { t } = useTranslation('flow')
  const setRunCache = useFlowStore((state) => state.setRunCache)
  const addNotification = useFlowStore((state) => state.addNotification)

  const {
    messages,
    hisMessages,
    createSendMsg,
    createWsMsg,
    streamWsMsg,
    updateCurrentMessage,
    overWsMsg,
    insetNodeRun,
    setInputForm,
    inputForm,
    insetSeparator,
    changeChatId,
    destory,
  } = useFlowMessageStore()

  const [guideQuestions, setGuideQuestions] = useState<string[]>([])
  const [hasStartedConversation, setHasStartedConversation] = useState(false)
  const [inputLock, setInputLock] = useState({ locked: true, reason: '' })
  const [inputReady, setInputReady] = useState(false)
  const [accepts, setAccepts] = useState<string>('*')
  const [stop, setStop] = useState<{ show: boolean; disable: boolean }>({
    show: false,
    disable: false,
  })
  const [thinking, setThinking] = useState(false)
  const [thinkingText, setThinkingText] = useState('')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [initializing, setInitializing] = useState(Boolean(wsUrl))
  const [restarted, setRestarted] = useState(false)
  const [sensitiveAuthConfirmOpen, setSensitiveAuthConfirmOpen] = useState(false)
  const [sensitiveAuthQrOpen, setSensitiveAuthQrOpen] = useState(false)
  const [sensitiveAuthQrCode, setSensitiveAuthQrCode] = useState('')
  const [sensitiveAuthRequesting, setSensitiveAuthRequesting] = useState(false)
  const [sensitiveAuthPolling, setSensitiveAuthPolling] = useState(false)
  const [sensitiveAuthAuthorized, setSensitiveAuthAuthorized] = useState(false)
  const [sensitiveAuthChatKey, setSensitiveAuthChatKey] = useState('')

  const latestMessagesRef = useRef(messages)
  const latestHisMessagesRef = useRef(hisMessages)
  const initializedKeyRef = useRef<string>('')
  const inputNodeIdRef = useRef<string>('')
  const messageIdRef = useRef<string>('')
  const currentChatIdRef = useRef<string | null>(null)
  const restartCallBackRef = useRef<Record<string, (() => void) | null>>({})
  const restartFallbackTimerRef = useRef<number | null>(null)
  const reRunStateRef = useRef<boolean>(false)
  const hasFlowErrorRef = useRef<boolean>(false)
  const connectRef = useRef<() => Promise<void>>(() => Promise.resolve())
  const sendRef = useRef<(payload: Record<string, unknown>) => boolean>(() => false)
  const needsResyncRef = useRef(false)
  const resyncResolveRef = useRef<(() => void) | null>(null)
  const resyncTimerRef = useRef<number | null>(null)
  const sensitivePollingTimerRef = useRef<number | null>(null)
  const sensitivePollingBusyRef = useRef(false)
  const sensitivePendingChatKeyRef = useRef<string | null>(null)
  const sensitiveAuthorizedChatKeysRef = useRef<Set<string>>(new Set())
  const activeStreamMessageIdRef = useRef<string>('')
  const activeStreamChatKeyRef = useRef<string>('')

  const clearRestartFallbackTimer = useCallback(() => {
    if (restartFallbackTimerRef.current === null) return
    window.clearTimeout(restartFallbackTimerRef.current)
    restartFallbackTimerRef.current = null
  }, [])

  const clearResyncWait = useCallback(() => {
    if (resyncTimerRef.current !== null) {
      window.clearTimeout(resyncTimerRef.current)
      resyncTimerRef.current = null
    }
    resyncResolveRef.current = null
  }, [])

  const resolveResyncWait = useCallback(() => {
    const resolve = resyncResolveRef.current
    if (!resolve) return
    clearResyncWait()
    resolve()
  }, [clearResyncWait])

  const normalizeChatKey = useCallback((value?: string | null) => {
    if (typeof value !== 'string') return ''
    return value.trim()
  }, [])

  const resolveChatKey = useCallback((value?: string | null) => {
    const incoming = normalizeChatKey(value)
    if (incoming) return incoming
    const current = normalizeChatKey(currentChatIdRef.current)
    if (current) return current
    return normalizeChatKey(chatId)
  }, [chatId, normalizeChatKey])

  const clearSensitiveAuthPolling = useCallback(() => {
    if (sensitivePollingTimerRef.current === null) return
    window.clearInterval(sensitivePollingTimerRef.current)
    sensitivePollingTimerRef.current = null
    setSensitiveAuthPolling(false)
  }, [])

  const dismissSensitiveAuthConfirm = useCallback(() => {
    setSensitiveAuthConfirmOpen(false)
    setSensitiveAuthChatKey('')
    sensitivePendingChatKeyRef.current = null
  }, [])

  const cancelSensitiveAuth = useCallback(() => {
    clearSensitiveAuthPolling()
    setSensitiveAuthConfirmOpen(false)
    setSensitiveAuthQrOpen(false)
    setSensitiveAuthQrCode('')
    setSensitiveAuthRequesting(false)
    setSensitiveAuthChatKey('')
    sensitivePendingChatKeyRef.current = null
    sensitivePollingBusyRef.current = false
  }, [clearSensitiveAuthPolling])

  const handleSensitiveAuthSuccess = useCallback((chatKey: string) => {
    clearSensitiveAuthPolling()
    sensitiveAuthorizedChatKeysRef.current.add(chatKey)
    setSensitiveAuthConfirmOpen(false)
    setSensitiveAuthQrOpen(false)
    setSensitiveAuthQrCode('')
    setSensitiveAuthRequesting(false)
    setSensitiveAuthChatKey('')
    sensitivePendingChatKeyRef.current = null
    sensitivePollingBusyRef.current = false
    const currentChatKey = resolveChatKey()
    setSensitiveAuthAuthorized(Boolean(currentChatKey && currentChatKey === chatKey))
    addNotification({
      type: 'success',
      title: t('chat.sensitiveAuthSuccessTitle'),
      description: t('chat.sensitiveAuthSuccessDescription'),
    })
  }, [addNotification, clearSensitiveAuthPolling, resolveChatKey, t])

  const startSensitiveAuthPolling = useCallback((chatKey: string) => {
    clearSensitiveAuthPolling()
    setSensitiveAuthPolling(true)
    sensitivePollingTimerRef.current = window.setInterval(async () => {
      if (sensitivePollingBusyRef.current) return
      sensitivePollingBusyRef.current = true
      try {
        const { data, error } = await chatSensitiveAuthorizationGet({
          chat_id: chatKey,
        })
        if (error || !data) return
        if (data.authorized) {
          handleSensitiveAuthSuccess(chatKey)
        }
      } finally {
        sensitivePollingBusyRef.current = false
      }
    }, 1000)
  }, [clearSensitiveAuthPolling, handleSensitiveAuthSuccess])

  const confirmSensitiveAuth = useCallback(async () => {
    const chatKey = normalizeChatKey(sensitiveAuthChatKey)
    if (!chatKey) {
      dismissSensitiveAuthConfirm()
      return
    }

    setSensitiveAuthConfirmOpen(false)
    setSensitiveAuthQrOpen(true)
    setSensitiveAuthQrCode('')
    setSensitiveAuthRequesting(true)
    sensitivePendingChatKeyRef.current = chatKey

    const { data, error } = await chatSensitiveAuthorizationRequestPost({
      chat_id: chatKey,
    })

    if (error) {
      setSensitiveAuthRequesting(false)
      addNotification({
        type: 'error',
        title: t('chat.sensitiveAuthRequestFailedTitle'),
        description: t('chat.sensitiveAuthRequestFailedDescription'),
      })
      return
    }

    const qrCode = normalizeQrCodeBase64(data?.qr_code_base64)
    setSensitiveAuthQrCode(qrCode)

    if (data?.authorized) {
      handleSensitiveAuthSuccess(chatKey)
      return
    }

    setSensitiveAuthRequesting(false)
    startSensitiveAuthPolling(chatKey)
  }, [addNotification, dismissSensitiveAuthConfirm, handleSensitiveAuthSuccess, normalizeChatKey, sensitiveAuthChatKey, startSensitiveAuthPolling, t])

  const openSensitiveAuthConfirmIfNeeded = useCallback((chatKey: string) => {
    if (!chatKey) return

    if (sensitiveAuthorizedChatKeysRef.current.has(chatKey)) {
      const currentChatKey = resolveChatKey()
      if (currentChatKey && currentChatKey === chatKey) {
        setSensitiveAuthAuthorized(true)
      }
      return
    }

    if (sensitivePendingChatKeyRef.current) return

    sensitivePendingChatKeyRef.current = chatKey
    setSensitiveAuthChatKey(chatKey)
    setSensitiveAuthConfirmOpen(true)
  }, [resolveChatKey])

  useEffect(() => {
    latestMessagesRef.current = messages
  }, [messages])

  useEffect(() => {
    latestHisMessagesRef.current = hisMessages
  }, [hisMessages])

  useEffect(() => {
    setErrorMessage('')
    setHasStartedConversation(false)
    hasFlowErrorRef.current = false
    setInitializing(Boolean(wsUrl))
    setInputReady(false)
    setInputForm(null)
    currentChatIdRef.current = chatId
    clearResyncWait()
    needsResyncRef.current = false
    clearSensitiveAuthPolling()
    setSensitiveAuthConfirmOpen(false)
    setSensitiveAuthQrOpen(false)
    setSensitiveAuthQrCode('')
    setSensitiveAuthRequesting(false)
    setSensitiveAuthChatKey('')
    sensitivePendingChatKeyRef.current = null
    sensitivePollingBusyRef.current = false
    activeStreamMessageIdRef.current = ''
    activeStreamChatKeyRef.current = ''
    const currentChatKey = normalizeChatKey(chatId)
    setSensitiveAuthAuthorized(Boolean(currentChatKey && sensitiveAuthorizedChatKeysRef.current.has(currentChatKey)))
  }, [chatId, clearResyncWait, clearSensitiveAuthPolling, normalizeChatKey, wsUrl])

  useEffect(() => () => {
    clearRestartFallbackTimer()
    clearResyncWait()
    clearSensitiveAuthPolling()
  }, [clearRestartFallbackTimer, clearResyncWait, clearSensitiveAuthPolling])

  const buildPayload = useCallback(
    (action: string, payload: ChatInputPayload): Record<string, unknown> => {
      if (!flow) return { action }
      const { nodeId, msg, category, extra, files, source, message_id, formData } = payload
      const resolvedChatId = resolveChatKey()
      if (action === 'refresh_flow') {
        const other = { ...flow }
        Reflect.deleteProperty(other, 'data')
        const { edges, nodes, viewport } = other
        return {
          action: 'init_data',
          // chat_id: resolvedChatId,
          flow_id: flow.id,
          data: { ...other, edges, nodes, viewport },
        }
      }
      if (action === 'flowInfo') {
        return {
          flow_id: flow.id,
          // chat_id: resolvedChatId,
        }
      }
      if (action === 'getInputForm') {
        const node = flow.nodes.find((item) => item.id === nodeId)
        if (!node) return {}
        const tabValue = node.data.tab?.value
        if (tabValue === 'input') return {}
        let form: FlowChatParam | null = null
        node.data.group_params.some((group) =>
          group.params.some((param) => {
            if (param.tab === 'form') {
              form = param
              return true
            }
            return false
          })
        )
        return form ?? {}
      }
      if (action === 'input') {
        if (!nodeId) {
          return {
            action,
            // chat_id: resolvedChatId,
            flow_id: flow.id,
          }
        }
        const node = flow.nodes.find((item) => item.id === nodeId)
        if (!node) {
          return {
            action,
            // chat_id: resolvedChatId,
            flow_id: flow.id,
          }
        }
        if (formData && Object.keys(formData).length > 0) {
          return {
            action,
            flow_id: flow.id,
            // chat_id: resolvedChatId,
            data: {
              [nodeId]: {
                data: formData,
                message: msg,
                message_id,
                category,
                extra,
                source,
              },
            },
          }
        }
        const tab = node.data.tab?.value ?? 'input'
        let variable = ''
        node.data.group_params.some((group) =>
          group.params.some((param) => {
            if (param.tab === tab) {
              variable = param.key
              return true
            }
            return false
          })
        )
        return {
          action,
          flow_id: flow.id,
          // chat_id: resolvedChatId,
          data: {
            [nodeId]: {
              data: {
                [variable]: msg,
                dialog_files_content: files,
              },
              message: msg,
              message_id,
              category,
              extra,
              source,
            },
          },
        }
      }
      return {
        action,
        // chat_id: resolvedChatId,
        flow_id: flow.id,
        // data: flow,
        data: {...flow,data:undefined},
      }
    },
    [flow, resolveChatKey]
  )

  const syncAfterReconnect = useCallback(async () => {
    if (!flow || !needsResyncRef.current) return

    needsResyncRef.current = false

    const waitAck = new Promise<void>((resolve) => {
      clearResyncWait()
      resyncResolveRef.current = resolve
      resyncTimerRef.current = window.setTimeout(() => {
        resolveResyncWait()
      }, 1200)
    })

    const syncPayload = buildPayload('check_status', {})
    const sent = sendRef.current(syncPayload)
    if (!sent) {
      resolveResyncWait()
      return
    }

    await waitAck
  }, [buildPayload, clearResyncWait, flow, resolveResyncWait])

  const ensureSocketReadyForInput = useCallback(async () => {
    try {
      await connectRef.current()
    } catch {
      return false
    }

    await syncAfterReconnect()
    return true
  }, [syncAfterReconnect])

  const sendNodeLogEvent = useCallback((data: WsResponse) => {
    const payload =
      typeof data.message === 'string' || !data.message ? undefined : data.message
    if (!payload || typeof payload.node_id !== 'string') return
    const isError = !!(payload as { reason?: string }).reason
    const event = new CustomEvent('nodeLogEvent', {
      detail: {
        nodeId: payload.node_id,
        action: isError ? '' : data.type === 'start' ? 'loading' : 'success',
        data: isError ? { error: (payload as { reason?: string }).reason } : (payload as { log_data?: unknown }).log_data,
      },
    })
    window.dispatchEvent(event)
  }, [])

  const handleWsMessage = useCallback((data: WsResponse) => {
    resolveResyncWait()
    setInitializing(false)
    const payload =
      typeof data.message === 'string' || !data.message ? undefined : data.message

    if (data.category && !['node_run', 'guide_question', 'processing'].includes(data.category)) {
      setThinking(false)
    }

    if (data.category === 'error') {
      hasFlowErrorRef.current = true
      const errorPayload =
        payload && typeof payload === 'object'
          ? (payload as {
            status_code?: string | number
            status_message?: string
            data?: Record<string, unknown>
          })
          : undefined
      const statusCode = errorPayload?.status_code ?? 'unknown'
      const statusMessage = errorPayload?.status_message ?? ''
      const exception =
        typeof errorPayload?.data?.exception === 'string'
          ? errorPayload.data.exception
          : ''
      const params = (errorPayload?.data ?? {}) as Record<string, string>
      const errorKey = `errors.${String(statusCode)}`
      const hasLocalizedError = i18next.exists(errorKey, { ns: 'flow' })
      const localized = hasLocalizedError ? t(errorKey, params) : ''
      const fallbackMessage = statusMessage || exception || t('chat.serviceError')
      const displayMessage = statusMessage || localized || exception || t('chat.serviceError')
      const errorMsg = displayMessage || fallbackMessage
      const hasVisibleConversation =
        hasVisibleFlowMessage(latestHisMessagesRef.current) ||
        hasVisibleFlowMessage(latestMessagesRef.current)

      setInputLock({
        locked: true,
        reason: '',
      })
      setGuideQuestions([])
      setStop({ show: false, disable: false })
      setThinking(false)
      setThinkingText('')
      if (hasVisibleConversation) {
        setErrorMessage('')
        createWsMsg({
          category: 'error',
          type: 'over',
          message_id: `flow-error-${Date.now()}`,
          message: errorMsg,
          is_bot: true,
        })
      } else {
        setErrorMessage(errorMsg)
      }
      addNotification({
        type: 'error',
        title: t('runError'),
        description: errorMsg,
      })
      return
    } else if (data.category === 'node_run') {
      if (!payload) return
      const nodeId = typeof (payload as { node_id?: string }).node_id === 'string'
        ? (payload as { node_id?: string }).node_id as string
        : ''
      if (nodeId) {
        inputNodeIdRef.current = nodeId
      }
      if (data.type === 'start') {
        const nodeName = typeof (payload as { name?: string }).name === 'string'
          ? (payload as { name?: string }).name as string
          : ''
        setThinkingText(nodeName)
        setThinking(true)
      }
      if (data.type === 'end' && (payload as { input_data?: unknown; node_id?: string }).input_data && (payload as { node_id?: string }).node_id) {
        setRunCache(
          (payload as { node_id?: string }).node_id as string,
          (payload as { input_data?: Record<string, string> }).input_data as Record<string, string>
        )
      }
      insetNodeRun(data as Parameters<typeof insetNodeRun>[0])
      return sendNodeLogEvent(data)
    } else if (data.category === 'guide_word') {
      if (payload && typeof (payload as { guide_word?: string }).guide_word === 'string') {
        ;(payload as { msg?: string }).msg = (payload as { guide_word?: string }).guide_word
      }
    } else if (data.category === 'input') {
      setInputReady(true)
      if (!payload) return
      const nodeId = typeof (payload as { node_id?: string }).node_id === 'string'
        ? (payload as { node_id?: string }).node_id as string
        : ''
      const inputSchema = (payload as { input_schema?: InputFormSchema }).input_schema
      inputNodeIdRef.current = nodeId
      messageIdRef.current = data.message_id ? String(data.message_id) : ''
      if (inputSchema?.tab === 'dialog_input') {
        const schemaItem = inputSchema.value?.find((item) => item.key === 'dialog_file_accept')
        const fileAccept = typeof schemaItem?.value === 'string' ? schemaItem.value : ''
        if (fileAccept === 'image') {
          setAccepts('.png,.jpeg,.jpg,.bmp')
        } else if (fileAccept === 'file') {
          setAccepts('.pdf,.txt,.md,.html,.xls,.xlsx,.csv,.doc,.docx,.ppt,.pptx')
        } else {
          setAccepts('.png,.jpeg,.jpg,.bmp,.pdf,.txt,.md,.html,.xls,.xlsx,.csv,.doc,.docx,.ppt,.pptx')
        }
      }
      if (inputSchema?.tab === 'form_input') {
        setInputForm(inputSchema)
      } else {
        setInputForm(null)
        setInputLock({ locked: false, reason: '' })
      }
      return
    } else if (data.category === 'guide_question') {
      const questions = Array.isArray((payload as { guide_question?: string[] })?.guide_question)
        ? (payload as { guide_question?: string[] }).guide_question?.filter((q): q is string => !!q)
        : []
      setGuideQuestions(questions ?? [])
      return
    } else if (data.category === 'stream_msg') {
      streamWsMsg(data as Parameters<typeof streamWsMsg>[0])
    } else if (data.type === 'stream') {
      const chunkText = getStreamChunkText(data.message)
      if (!chunkText) return
      const streamChatKey = resolveChatKey(data.chat_id)
      if (!streamChatKey) return
      const currentStreamMessageId = activeStreamMessageIdRef.current
      const isSameStream = Boolean(
        currentStreamMessageId
        && activeStreamChatKeyRef.current
        && activeStreamChatKeyRef.current === streamChatKey
      )
      if (isSameStream) {
        updateCurrentMessage({
          ...data,
          message_id: currentStreamMessageId,
          message: chunkText,
        } as Parameters<typeof updateCurrentMessage>[0])
        return
      }
      const nextMessageId = data.message_id != null
        ? String(data.message_id)
        : `flow-stream-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      activeStreamMessageIdRef.current = nextMessageId
      activeStreamChatKeyRef.current = streamChatKey
      createWsMsg({
        ...data,
        message_id: nextMessageId,
        message: chunkText,
      } as Parameters<typeof createWsMsg>[0])
      return
    } else if (data.category === 'end_cover' && data.type === 'end_cover') {
      setInputLock({ locked: true, reason: '' })
      sendRef.current({ action: 'stop' })
      return overWsMsg(data as Parameters<typeof overWsMsg>[0])
    }

    if (data.type === 'close' && data.category === 'processing') {
      if (!hasFlowErrorRef.current) {
        insetSeparator(t('chat.chatEndMessage'))
      }
      setGuideQuestions([])
      setInputLock({ locked: true, reason: '' })
      setThinking(false)
      setThinkingText('')
      activeStreamMessageIdRef.current = ''
      activeStreamChatKeyRef.current = ''
      const restartChatId = data.chat_id ?? ''
      const callback = restartCallBackRef.current[restartChatId] ?? restartCallBackRef.current['']
      if (callback) {
        clearRestartFallbackTimer()
        callback()
        restartCallBackRef.current[restartChatId] = null
        restartCallBackRef.current[''] = null
      }
    } else if (data.type === 'over') {
      const overChatKey = resolveChatKey(data.chat_id)
      const hasActiveStream = Boolean(
        activeStreamMessageIdRef.current
        && activeStreamChatKeyRef.current
        && activeStreamChatKeyRef.current === overChatKey
      )
      const overText = getStreamChunkText(data.message)
      if (hasActiveStream && data.category === 'answer' && overText) {
        updateCurrentMessage({
          ...data,
          message_id: activeStreamMessageIdRef.current,
          message: overText,
        } as Parameters<typeof updateCurrentMessage>[0])
      } else {
        createWsMsg(data as Parameters<typeof createWsMsg>[0])
      }
      activeStreamMessageIdRef.current = ''
      activeStreamChatKeyRef.current = ''
      if (getSensitiveInfoFlag(data.extra)) {
        const sensitiveChatKey = resolveChatKey(data.chat_id)
        openSensitiveAuthConfirmIfNeeded(sensitiveChatKey)
      }
    }
  }, [addNotification, clearRestartFallbackTimer, createWsMsg, insetNodeRun, insetSeparator, openSensitiveAuthConfirmIfNeeded, overWsMsg, resolveChatKey, resolveResyncWait, sendNodeLogEvent, setInputForm, setRunCache, streamWsMsg, t, updateCurrentMessage])

  const { connect, send, close, readyState } = useChatWebSocket({
    wsUrl,
    onMessage: (raw) => {
      const data = raw as WsResponse
      if (data.type === 'begin') {
        hasFlowErrorRef.current = false
        setStop({ show: true, disable: false })
      } else if (data.type === 'close' && data.category === 'processing') {
        if (!reRunStateRef.current) {
          setStop({ show: false, disable: false })
        }
        reRunStateRef.current = false
      }
      if (data.chat_id && currentChatIdRef.current && currentChatIdRef.current !== data.chat_id) return
      handleWsMessage(data)
    },
    onClose: () => {
      needsResyncRef.current = true
      resolveResyncWait()
    },
    onError: () => {
      needsResyncRef.current = true
      resolveResyncWait()
      setInitializing(false)
      setInputLock({ locked: true, reason: '' })
      setThinking(false)
      setThinkingText('')
    },
  })

  useEffect(() => {
    connectRef.current = connect
    sendRef.current = send
  }, [connect, send])

  useEffect(() => {
    const handleSendForm = async (event: Event) => {
      const detail = (event as CustomEvent<InputFormEventDetail>).detail
      if (!detail || !detail.data) return
      if (!flow || !wsUrl) return
      const { data, msg } = detail
      setInputForm(null)
      setHasStartedConversation(true)
      createSendMsg(msg)
      setThinking(true)
      setInputLock({ locked: true, reason: '' })
      const connected = await ensureSocketReadyForInput()
      if (!connected) {
        setThinking(false)
        setThinkingText('')
        setInputLock({ locked: false, reason: '' })
        return
      }
      const wsMsg = buildPayload('input', {
        nodeId: inputNodeIdRef.current,
        msg,
        category: 'question',
        extra: '',
        source: 0,
        message_id: messageIdRef.current,
        formData: data,
      })
      const sent = sendRef.current(wsMsg)
      if (!sent) {
        setThinking(false)
        setThinkingText('')
        setInputLock({ locked: false, reason: '' })
      }
    }
    document.addEventListener('inputFormEvent', handleSendForm)
    return () => document.removeEventListener('inputFormEvent', handleSendForm)
  }, [buildPayload, createSendMsg, ensureSocketReadyForInput, flow, setInputForm, setInputLock, wsUrl])

  useEffect(() => {
    const handleOutputEvent = async (event: Event) => {
      const detail = (event as CustomEvent<OutputMsgEventDetail>).detail
      if (!detail || !flow || !wsUrl) return
      const { nodeId, data, message: outputMessage } = detail
      const outputPayload =
        typeof outputMessage.message === 'string' ? null : outputMessage.message
      if (!nodeId || !outputPayload) return
      const value = Object.values(data)[0]
      setHasStartedConversation(true)
      setThinking(true)
      const connected = await ensureSocketReadyForInput()
      if (!connected) {
        setThinking(false)
        setThinkingText('')
        return
      }
      const sent = sendRef.current({
        action: 'input',
        flow_id: flow.id,
        // chat_id: resolveChatKey(),
        data: {
          [nodeId]: {
            data,
            message: JSON.stringify({
              ...outputPayload,
              input_msg: value,
              hisValue: value,
            }),
            message_id: outputMessage.message_id,
          },
        },
      })
      if (!sent) {
        setThinking(false)
        setThinkingText('')
      }
    }
    document.addEventListener('outputMsgEvent', handleOutputEvent)
    return () => document.removeEventListener('outputMsgEvent', handleOutputEvent)
  }, [ensureSocketReadyForInput, flow, resolveChatKey, wsUrl])

  useEffect(() => {
    if (!chatId) return
    if (!autoRun) {
      setInitializing(false)
      return
    }
    if (!wsUrl) return
    const initKey = `${chatId}|${wsUrl}`
    if (initializedKeyRef.current === initKey) return
    initializedKeyRef.current = initKey
    changeChatId(chatId)
    currentChatIdRef.current = chatId
    connectRef.current()
      .then(() => {
        needsResyncRef.current = false
        const wsMsg = buildPayload(
          (latestMessagesRef.current.length === 0
            && latestHisMessagesRef.current.length === 0) || chatId.startsWith('test')
            ? 'init_data'
            : 'check_status',
          {}
        )
        const sent = sendRef.current(wsMsg)
        if (!sent) {
          needsResyncRef.current = true
          setInitializing(false)
        }
      })
      .catch(() => {
        setInitializing(false)
      })
  }, [autoRun, buildPayload, changeChatId, chatId, wsUrl])

  useEffect(() => () => {
    clearResyncWait()
    clearSensitiveAuthPolling()
    destory()
    close()
  }, [clearResyncWait, clearSensitiveAuthPolling, close, destory])

  const sendMessage = useCallback(async (text: string, files: string[] = [], fileNames: string[] = []) => {
    if (!flow) return
    if (errorMessage) setErrorMessage('')
    hasFlowErrorRef.current = false
    const rawValue = text ?? ''
    if (rawValue.trim() === '' && files.length === 0) return
    setHasStartedConversation(true)
    const value = fileNames.length > 0 ? `${fileNames.join('\n')}\n${rawValue}` : rawValue
    const wsMsg = buildPayload('input', {
      nodeId: inputNodeIdRef.current,
      msg: value,
      files,
      category: 'question',
      extra: '',
      message_id: messageIdRef.current,
      source: 0,
    })
    createSendMsg(value)
    setThinking(true)
    setInputLock({ locked: true, reason: '' })
    const connected = await ensureSocketReadyForInput()
    if (!connected) {
      setThinking(false)
      setThinkingText('')
      setInputLock({ locked: false, reason: '' })
      return
    }
    const sent = send(wsMsg)
    if (!sent) {
      setThinking(false)
      setThinkingText('')
      setInputLock({ locked: false, reason: '' })
    }
  }, [buildPayload, createSendMsg, ensureSocketReadyForInput, errorMessage, flow, send])

  const stopRun = useCallback(() => {
    if (stop.disable) return
    setThinking(false)
    setThinkingText('')
    send({ action: 'stop' })
  }, [send, stop.disable])

  const runRestartFlow = useCallback(() => {
    clearRestartFallbackTimer()
    connectRef.current()
      .then(() => {
        const data = buildPayload('refresh_flow', {})
        sendRef.current(data)
      })
      .catch((err) => {
        console.error('重启工作流失败', err)
      })
      .finally(() => {
        setRestarted(false)
      })
  }, [buildPayload, clearRestartFallbackTimer])

  const handleRestart = useCallback(() => {
    if (restarted || !wsUrl) return
    cancelSensitiveAuth()
    const currentChatKey = resolveChatKey()
    setSensitiveAuthAuthorized(Boolean(currentChatKey && sensitiveAuthorizedChatKeysRef.current.has(currentChatKey)))
    hasFlowErrorRef.current = false
    setErrorMessage('')
    setInputForm(null)
    setInputReady(false)
    setRestarted(true)
    setThinking(false)
    setThinkingText('')
    setHasStartedConversation(false)
    setGuideQuestions([])
    const wsReady = readyState === WebSocket.OPEN
    if (!stop.show || !wsReady) {
      runRestartFlow()
      return
    }
    const currentChatId = currentChatIdRef.current ?? ''
    const restartChatId = currentChatId.startsWith('test') ? '' : currentChatId
    restartCallBackRef.current[restartChatId] = runRestartFlow
    restartCallBackRef.current[''] = runRestartFlow
    clearRestartFallbackTimer()
    restartFallbackTimerRef.current = window.setTimeout(() => {
      const pendingCallback = restartCallBackRef.current[restartChatId] ?? restartCallBackRef.current['']
      if (!pendingCallback) return
      restartCallBackRef.current[restartChatId] = null
      restartCallBackRef.current[''] = null
      runRestartFlow()
    }, 2500)
    sendRef.current({ action: 'stop' })
    reRunStateRef.current = true
  }, [cancelSensitiveAuth, clearRestartFallbackTimer, readyState, resolveChatKey, restarted, runRestartFlow, setInputForm, stop.show, wsUrl])

  const placeholder = useMemo(
    () => (inputLock.locked ? inputLock.reason || ' ' : t('chat.inputPlaceholder')),
    [inputLock.locked, inputLock.reason, t]
  )

  return {
    messages,
    hisMessages,
    guideQuestions,
    inputLock,
    stop,
    restarted,
    accepts,
    inputForm,
    inputReady,
    thinking,
    thinkingText,
    errorMessage,
    initializing,
    guideVisible: !hasStartedConversation,
    placeholder,
    sendMessage,
    stopRun,
    handleRestart,
    sensitiveAuthConfirmOpen,
    sensitiveAuthQrOpen,
    sensitiveAuthQrCode,
    sensitiveAuthRequesting,
    sensitiveAuthPolling,
    sensitiveAuthAuthorized,
    openConfirmIfNeeded: openSensitiveAuthConfirmIfNeeded,
    confirmSensitiveAuth,
    cancelSensitiveAuth,
    dismissSensitiveAuthConfirm,
    cleanupSensitiveAuthPolling: clearSensitiveAuthPolling,
  }
}
