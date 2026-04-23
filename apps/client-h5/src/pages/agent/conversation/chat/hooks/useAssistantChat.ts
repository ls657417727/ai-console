import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { PortalAssistantDetailVO } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { useTranslation } from 'react-i18next'
import { generateUUID, getMobileChatId } from '../constants'
import { useAssistantMessageStore } from '../stores/assistant-message-store'
import { useChatWebSocket } from './useChatWebSocket'
import { normalizeWsDataMessage } from '../utils/ws-message-parser'
import type { ChatMessageType } from '../chat-message-types'

type UseAssistantChatParams = {
  wsUrl: string
  flowId: number
  assistantInfo: PortalAssistantDetailVO | null
  guideQuestions: string[]
  guideWord?: string
  initialChatId?: string
  previewMode?: boolean
  onChatEnd?: (...rest: any[]) => void
}

type WsResponse = {
  category?: string
  type?: string
  chat_id?: string | null
  message?: unknown
  message_id?: string | number | null
  receiver?: { is_self?: boolean } | null
  extra?: string
  intermediate_steps?: string
  [key: string]: unknown
}

export type AssistantInteractionConfigPayload = {
  deepThinking?: boolean
  webSearch?: boolean
  fileUpload?: boolean
  multiTurn?: boolean
  voiceInput?: boolean
}

export type AssistantSendOptions = {
  interactionConfig?: AssistantInteractionConfigPayload
}

const ASSISTANT_RUN_LOG_CATEGORIES = new Set(['tool', 'flow', 'knowledge'])
const ASSISTANT_SYSTEM_CATEGORIES = new Set(['divider', 'separator', 'guide'])

const pickErrorMessage = (value: unknown): string => {
  if (!value || typeof value !== 'object') return ''
  const payload = value as {
    status_message?: string
    message?: string
    data?: { exception?: string }
  }
  if (typeof payload.status_message === 'string' && payload.status_message.trim()) {
    return payload.status_message.trim()
  }
  if (typeof payload.message === 'string' && payload.message.trim()) {
    return payload.message.trim()
  }
  if (
    payload.data &&
    typeof payload.data.exception === 'string' &&
    payload.data.exception.trim()
  ) {
    return payload.data.exception.trim()
  }
  return ''
}

// 从多种可能字段中提取“思考中”文本，兼容不同消息结构
const pickThinkingTextFromMessage = (item: ChatMessageType): string => {
  const fromReasoningLog =
    typeof item.reasoning_log === 'string' ? item.reasoning_log.trim() : ''
  if (fromReasoningLog) return fromReasoningLog

  const fromThought = typeof item.thought === 'string' ? item.thought.trim() : ''
  if (fromThought) return fromThought

  if (item.message && typeof item.message === 'object') {
    const payload = item.message as { reasoning_content?: string; think?: string }
    if (typeof payload.reasoning_content === 'string' && payload.reasoning_content.trim()) {
      return payload.reasoning_content.trim()
    }
    if (typeof payload.think === 'string' && payload.think.trim()) {
      return payload.think.trim()
    }
  }

  return ''
}
const hasRenderableAssistantPayload = (data: WsResponse): boolean => {
  if (
    typeof data.intermediate_steps === 'string' &&
    data.intermediate_steps.trim()
  ) {
    return true
  }

  if (typeof data.message === 'string') {
    return Boolean(data.message.trim())
  }

  if (!data.message || typeof data.message !== 'object') return false

  const payload = data.message as Record<string, unknown>
  return [payload.msg, payload.content, payload.output, payload.reasoning_content]
    .some((item) => typeof item === 'string' && item.trim())
}
export const useAssistantChat = ({
  wsUrl,
  flowId,
  assistantInfo,
  guideQuestions,
  initialChatId,
  previewMode = false,
  onChatEnd = undefined,
}: UseAssistantChatParams) => {
  const { t } = useTranslation()
  const {
    messages,
    hisMessages,
    changeChatId,
    clearMsgs,
    createSendMsg,
    createWsMsg,
    updateCurrentMessage,
    destory,
    setShowGuideQuestion,
  } = useAssistantMessageStore()
  const [chatId, setChatId] = useState(
    () => initialChatId || getMobileChatId()
  )
  const [activeChatId, setActiveChatId] = useState(
    () => initialChatId || getMobileChatId()
  )
  const [inputLock, setInputLock] = useState({ locked: false, reason: '' })
  const [stop, setStop] = useState({ show: false, disable: false })
  const [autogenStop, setAutogenStop] = useState(false)
  // 收到本轮结束信号后，下一次发送可能切到 continue 模式
  const continueRef = useRef(false)
  // 保存当前会话 chatId，用于过滤其他会话串入的 websocket 消息
  const currentChatIdRef = useRef<string | null>(null)
  // 标记当前流式消息是否已闭合，避免重复创建
  const msgClosedRef = useRef(true)
  const connectRef = useRef<(nextId?: string) => Promise<void>>(() =>
    Promise.resolve()
  )
  const sendRef = useRef<(payload: Record<string, unknown>) => void>(() => { })

  useEffect(() => {
    setChatId(initialChatId || getMobileChatId())
    setActiveChatId(initialChatId || getMobileChatId())
  }, [flowId, initialChatId])

  const buildPayload = useCallback(
    (action: string, msg: string, options?: AssistantSendOptions, files?: any[]) => {
      const inputKey = 'input'
      // 按后端约定结构组装发送 payload
      const payload: Record<string, unknown> = {
        chatHistory: messages,
        flow_id: flowId,
        chat_id: '',
        name: assistantInfo?.name,
        description: assistantInfo?.description,
        inputs: {},
        files: files || undefined,
      }
      if (msg) {
        payload.inputs = { [inputKey]: msg }
      }

      const optionData: Record<string, unknown> = {}

      if (
        options?.interactionConfig &&
        Object.keys(options.interactionConfig).length > 0
      ) {
        payload.interactionConfig = options.interactionConfig
      }

      if (Object.keys(optionData).length > 0) {
        const inputs = payload.inputs as Record<string, unknown>
        const data =
          inputs.data &&
            typeof inputs.data === 'object' &&
            !Array.isArray(inputs.data)
            ? (inputs.data as Record<string, unknown>)
            : {}
        inputs.data = {
          ...data,
          ...optionData,
        }
      }

      if (action === 'continue') {
        payload.action = action
      }
      return [payload, inputKey] as [Record<string, unknown>, string]
    },
    [assistantInfo?.description, assistantInfo?.name, flowId, messages]
  )

  const handleWsMessage = useCallback(
    (data: WsResponse) => {
      if (Array.isArray(data)) return
      // begin/start/stream/end/close 对应消息不同生命周期阶段
      if (data.type === 'begin') {
        if (!continueRef.current) {
          setStop({ show: true, disable: false })
        }
        return
      }
      if (data.type === 'start') {
        msgClosedRef.current = false
        if (!continueRef.current) {
          setStop({ show: true, disable: false })
        }
        createWsMsg(data)
      } else if (data.type === 'stream') {
        updateCurrentMessage({
          chat_id: data.chat_id,
          message: data.message,
          thought: data.intermediate_steps,
          category: data.category,
        })
      } else if (
        data.type === 'end' ||
        data.type === 'end_cover' ||
        data.type === 'over'
      ) {
        // 有些结束帧可能没有 start，这里做兜底创建消息
        if (
          msgClosedRef.current &&
          !['tool', 'flow', 'knowledge'].includes(data.category || '')/*  &&
          hasRenderableAssistantPayload(data) */
        ) {
          createWsMsg(data)
        }
        //这是修改的，endcover和answer不需要替换消息，但是messageId需要替换
        // if (!(data.type === 'end_cover' && data.category === 'answer')) {
        //   updateCurrentMessage({
        //     ...data,
        //     end: true,
        //     thought: data.intermediate_steps || '',
        //     messageId: data.message_id,
        //     noAccess: false,
        //     liked: 0,
        //   }, data.type === 'end_cover' && data.category === 'answer')
        // } else {
        //   // updateCurrentMessageId(data.message_id as number)
        // }
        // 这是原本的
        updateCurrentMessage({
          ...data,
          end: true,
          thought: data.intermediate_steps || '',
          messageId: data.message_id,
          noAccess: false,
          liked: 0,
        },data.type === 'end_cover' && data.category === 'answer')
        if (!msgClosedRef.current) msgClosedRef.current = true
      } else if (data.type === 'close') {
        updateCurrentMessage({
          end: true,
          message: data.message,
          thought: data.intermediate_steps || '',
          category: data.category,
        })
        msgClosedRef.current = true
        setStop({ show: false, disable: false })
        setInputLock({ locked: false, reason: '' })
      }
    },
    [createWsMsg, updateCurrentMessage]
  )

  const { connect, send, close } = useChatWebSocket({
    wsUrl,
    appendChatId: true,
    onMessage: (raw) => {
      const data = normalizeWsDataMessage(raw as WsResponse)
      const errorMsg = data.category === 'error' ? pickErrorMessage(data.message) : ''

      if (errorMsg) {
        updateCurrentMessage(
          {
            type: 'end_cover',
            category: 'error',
            message: {
              msg: errorMsg,
            },
            thought: '',
            end: true,
          },
          true
        )
        setStop({ show: false, disable: false })
        setInputLock({ locked: false, reason: '' })
        setAutogenStop(false)
        stopRef.current = false
        msgClosedRef.current = true
        return
      }

      if (typeof data.chat_id === 'string' && data.chat_id.trim()) {
        const incomingChatId = data.chat_id.trim()
        const currentChatId = (currentChatIdRef.current || '').trim()
        const canAdoptIncomingChatId =
          previewMode ||
          !currentChatId ||
          currentChatId === incomingChatId ||
          currentChatId.startsWith('view_') ||
          currentChatId.startsWith('test')

        // 体验模式不带 chat_id 建链，收到服务端 chat_id 后再接管当前消息流过滤。
        if (canAdoptIncomingChatId) {
          currentChatIdRef.current = incomingChatId
          setActiveChatId(incomingChatId)
        } else if (currentChatId !== incomingChatId) {
          return
        }
      }
      handleWsMessage(data)

      if (
        ['end', 'end_cover'].includes(data.type || '') &&
        data.receiver?.is_self
      ) {
        // 当前轮结束后解锁输入，并允许下一轮 continue
        setInputLock({ locked: false, reason: '' })
        setStop({ show: false, disable: false })
        setAutogenStop(true)
        continueRef.current = true
        onChatEnd?.(data.chat_id)
      }
      if (data.type === 'close') {
        setAutogenStop(false)
        onChatEnd?.(data.chat_id)
      }
    },
    onError: () => {
      setStop({ show: false, disable: false })
      stopRef.current = false
    },
  })

  useEffect(() => {
    connectRef.current = connect
    sendRef.current = send
  }, [connect, send])

  useEffect(() => {
    if (!wsUrl) return
    changeChatId(chatId)
    // 待审核体验模式用当前 websocket 会话承接消息，不能先用本地 view chatId 过滤。
    currentChatIdRef.current = previewMode ? null : chatId
    setActiveChatId(chatId)
    continueRef.current = false
    setInputLock({ locked: false, reason: '' })
    stopRef.current = false
  }, [changeChatId, chatId, previewMode, wsUrl])

  useEffect(
    () => () => {
      destory()
      close()
    },
    [close, destory]
  )

  const sendMessage = useCallback(
    async (value: string, options?: AssistantSendOptions, files?: any[]) => {
      if (!value.trim() && files?.length === 0) return
      setShowGuideQuestion(false)
      console.log('files', files)
      const action = continueRef.current ? 'continue' : ''
      stopRef.current = false;
      continueRef.current = false
      const [wsMsg, inputKey] = buildPayload(action, value, options, files)
      const wsInputs = (wsMsg as { inputs?: Record<string, unknown> }).inputs
      // 先写入本地消息列表，再通过 websocket 发送
      createSendMsg(wsInputs ?? { input: value }, inputKey, files)
      setInputLock({ locked: true, reason: '' })
      if (!wsUrl) return
      await connectRef.current(previewMode ? undefined : chatId)
      sendRef.current(wsMsg)
    },
    [buildPayload, chatId, createSendMsg, previewMode, setShowGuideQuestion, wsUrl]
  )
  const stopRef = useRef(false)
  const stopRun = useCallback(() => {
    if (stop.disable) return
    setStop({ show: true, disable: true })
    stopRef.current = true; //开关，停止的时候
    send({ action: 'stop' })
  }, [send, stop.disable])
  const resetChatId = () => {
    const nextId = getMobileChatId()
    setChatId(nextId)
    setActiveChatId(nextId)
  }
  const resetChat = useCallback(() => {
    // 清掉“继续对话”标记，避免新会话误走 continue 分支。
    continueRef.current = false
    // 清空当前会话 id 引用，避免旧会话 ws 消息继续串入。
    currentChatIdRef.current = null
    // 重置当前流式消息闭合状态，让新会话重新按 start / end 生命周期接管。
    msgClosedRef.current = true
    // 重置停止状态开关，避免新会话保留上一次 stop 痕迹。
    stopRef.current = false

    // 清空停止按钮状态。
    setStop({ show: false, disable: false })
    // 解锁输入框并清空锁定原因。
    setInputLock({ locked: false, reason: '' })
    // 重置自动继续标记。
    setAutogenStop(false)
    // 清空推荐问题显示状态。
    setShowGuideQuestion(false)

    clearMsgs()
    // 新会话需要使用新的 chatId 重建 ws 连接，不能复用旧连接。
    close()
    // const nextId = getMobileChatId()
    // setChatId(nextId)
  }, [clearMsgs, close, setShowGuideQuestion])

  const disconnectWs = useCallback(() => {
    // 智能体下线后不再允许当前页继续保持会话连接。
    currentChatIdRef.current = null
    continueRef.current = false
    msgClosedRef.current = true
    stopRef.current = false
    setStop({ show: false, disable: false })
    setInputLock({ locked: false, reason: '' })
    setAutogenStop(false)
    close()
  }, [close])

  const placeholder = useMemo(
    () =>
      inputLock.locked
        ? inputLock.reason || '任何想法都可以@AI，陪你一起探索！'
        : '任何想法都可以@AI，陪你一起探索！',
    [inputLock.locked, inputLock.reason, t]
  )

  const thinkingText = useMemo(() => {
    // 从后往前找最新未结束的助手消息，提取“思考中”文本用于展示
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const item = messages[i]
      if (item.isSend) continue
      const category = item.category || ''
      if (
        ASSISTANT_RUN_LOG_CATEGORIES.has(category) ||
        ASSISTANT_SYSTEM_CATEGORIES.has(category)
      ) {
        continue
      }
      if (item.end) return ''
      const text = pickThinkingTextFromMessage(item)
      return text
    }
    return ''
  }, [messages,])

  return {
    chatId,
    activeChatId,
    messages,
    hisMessages,
    guideQuestions,
    inputLock,
    stop,
    autogenStop,
    thinkingText,
    placeholder,
    stopRef,
    sendMessage,
    resetChatId,
    stopRun,
    resetChat,
    disconnectWs,
  }
}
