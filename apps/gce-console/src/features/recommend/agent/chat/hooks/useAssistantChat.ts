import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChatChartPayload } from '@/components/chat-chart'
import type { AssistantInfo } from '@/servers'
import { useTranslation } from 'react-i18next'
import { generateUUID } from '@/lib/flowCompatible'
import { useMessageStore as useAssistantMessageStore } from '@/features/space/build/assistant/editAssistant/chatComponent/messageStore'
import { toAssistantWsInteractionConfig } from '@/features/space/build/assistant/interaction-config'
import {
  toAssistantLocalMessageFiles,
  toAssistantWsFiles,
  type AssistantUploadFileRef,
} from '@/features/space/build/assistant/ws-payload'
import type { ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'
import type { UploadedFileRef } from './useChatFileUpload'
import { useChatWebSocket } from './useChatWebSocket'

type UseAssistantChatParams = {
  wsUrl: string
  flowId: number
  assistantInfo: AssistantInfo | null
  guideQuestions: string[]
  guideWord?: string
  payloadMode?: 'default' | 'app_share'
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
  chart?: ChatChartPayload | null
  [key: string]: unknown
}

const ASSISTANT_RUN_LOG_CATEGORIES = new Set(['tool', 'flow', 'knowledge'])

const getAssistantDisplayText = (
  message: ChatMessageType['message']
): string => {
  if (typeof message === 'string') return message
  if (!message || typeof message !== 'object') return ''
  const payload = message as Record<string, unknown>
  if (typeof payload.msg === 'string') return payload.msg
  if (typeof payload.content === 'string') return payload.content
  if (typeof payload.output === 'string') return payload.output
  if (Array.isArray(payload.content)) {
    return payload.content
      .map((item) => {
        if (!item || typeof item !== 'object') return ''
        const data = item as Record<string, unknown>
        if (typeof data.text === 'string') return data.text
        if (typeof data.content === 'string') return data.content
        if (typeof data.msg === 'string') return data.msg
        if (typeof data.output === 'string') return data.output
        return ''
      })
      .join('')
  }
  return ''
}

const hasVisibleAssistantMessage = (list: ChatMessageType[]): boolean =>
  list.some((item) => {
    if (ASSISTANT_RUN_LOG_CATEGORIES.has(item.category || '')) return false
    const text = getAssistantDisplayText(item.message).trim()
    const hasFiles = Array.isArray(item.files)
      ? item.files.length > 0
      : Boolean(item.files)
    const hasChart = Boolean(item.chart)
    const hasReasoning = Boolean(item.reasoning_log?.trim())
    const hasSearchResults =
      Array.isArray(item.search_results) && item.search_results.length > 0
    return Boolean(text || hasFiles || hasChart || hasReasoning || hasSearchResults)
  })

export const useAssistantChat = ({
  wsUrl,
  flowId,
  assistantInfo,
  guideQuestions,
  guideWord,
  payloadMode = 'default',
}: UseAssistantChatParams) => {
  const { t } = useTranslation('flow')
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
  const [chatId, setChatId] = useState(() => generateUUID(32))
  const [hasStartedConversation, setHasStartedConversation] = useState(false)
  const [inputLock, setInputLock] = useState({ locked: false, reason: '' })
  const [stop, setStop] = useState({ show: false, disable: false })
  const [autogenStop, setAutogenStop] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const continueRef = useRef(false)
  const currentChatIdRef = useRef<string | null>(null)
  const msgClosedRef = useRef(true)
  const latestMessagesRef = useRef(messages)
  const latestHisMessagesRef = useRef(hisMessages)
  const connectRef = useRef<(nextId?: string) => Promise<void>>(() =>
    Promise.resolve()
  )
  const sendRef = useRef<(payload: Record<string, unknown>) => void>(() => {})

  useEffect(() => {
    latestMessagesRef.current = messages
  }, [messages])

  useEffect(() => {
    latestHisMessagesRef.current = hisMessages
  }, [hisMessages])

  const buildInteractionConfigPayload = useCallback(() => {
    const interactionConfig = toAssistantWsInteractionConfig(
      assistantInfo?.interactionConfig
    )
    if (payloadMode === 'app_share') {
      return { interaction_config: interactionConfig }
    }
    return { interactionConfig }
  }, [assistantInfo?.interactionConfig, payloadMode])

  const buildPayload = useCallback(
    (action: string, msg: string, files: AssistantUploadFileRef[] = []) => {
      const inputKey = 'input'
      const wsFiles = toAssistantWsFiles(files)
      const payload: Record<string, unknown> = {
        inputs: {},
        ...buildInteractionConfigPayload(),
      }
      if (payloadMode !== 'app_share') {
        payload.chatHistory = messages
        payload.flow_id = flowId
        payload.chat_id = chatId
        payload.name = assistantInfo?.name
        payload.description = assistantInfo?.description
      }
      if (msg) {
        payload.inputs = { [inputKey]: msg }
      }
      if (wsFiles.length > 0) {
        payload.files = wsFiles
      }
      if (action === 'continue') {
        payload.action = action
      }
      return [payload, inputKey] as [Record<string, unknown>, string]
    },
    [
      assistantInfo?.description,
      assistantInfo?.name,
      buildInteractionConfigPayload,
      chatId,
      flowId,
      messages,
      payloadMode,
    ]
  )

  const handleWsMessage = useCallback(
    (data: WsResponse) => {
      if (Array.isArray(data)) return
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
        msgClosedRef.current = false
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
        if (
          msgClosedRef.current &&
          !['tool', 'flow', 'knowledge'].includes(data.category || '')
        ) {
          createWsMsg(data)
        }
        updateCurrentMessage({
          ...data,
          end: true,
          thought: data.intermediate_steps || '',
          messageId: data.message_id,
          noAccess: false,
          liked: 0,
        })

        if (!msgClosedRef.current) msgClosedRef.current = true
      } else if (data.type === 'close') {
        if (!msgClosedRef.current) {
          updateCurrentMessage({
            ...data,
            end: true,
            thought: data.intermediate_steps || '',
            messageId: data.message_id,
            noAccess: false,
            liked: 0,
          })
          msgClosedRef.current = true
        }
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
      const data = raw as WsResponse
      if (data.category === 'error') {
        const payload = data.message as
          | {
              status_message?: string
              data?: { exception?: string }
            }
          | undefined
        const statusMessage = payload?.status_message || ''
        const exception = payload?.data?.exception || ''
        const nextErrorMessage =
          statusMessage || exception || t('chat.serviceError')
        const hasGuideWord = Boolean(guideWord?.trim())
        const hasVisibleConversation =
          hasGuideWord ||
          hasVisibleAssistantMessage(latestHisMessagesRef.current) ||
          hasVisibleAssistantMessage(latestMessagesRef.current)
        if (hasVisibleConversation) {
          setErrorMessage('')
          createWsMsg({
            category: 'error',
            type: 'end',
            message: nextErrorMessage,
          })
        } else {
          setErrorMessage(nextErrorMessage)
        }
        setStop({ show: false, disable: false })
        setInputLock({ locked: true, reason: '' })
        return
      }

      if (currentChatIdRef.current && currentChatIdRef.current !== data.chat_id)
        return
      handleWsMessage(data)

      if (
        ['end', 'end_cover'].includes(data.type || '') &&
        data.receiver?.is_self
      ) {
        setAutogenStop(true)
        continueRef.current = true
      }
      if (data.type === 'close') {
        setAutogenStop(false)
      }
    },
    onError: () => {
      setStop({ show: false, disable: false })
    },
  })

  useEffect(() => {
    connectRef.current = connect
    sendRef.current = send
  }, [connect, send])

  useEffect(() => {
    if (!wsUrl) return
    changeChatId(chatId)
    currentChatIdRef.current = chatId
    continueRef.current = false
    setHasStartedConversation(false)
    setErrorMessage('')
    setInputLock({ locked: false, reason: '' })
  }, [changeChatId, chatId, wsUrl])

  useEffect(
    () => () => {
      destory()
      close()
    },
    [close, destory]
  )

  const sendMessage = useCallback(
    async (value: string, files: UploadedFileRef[] = []) => {
      if (!value.trim() && files.length === 0) return
      if (errorMessage) setErrorMessage('')
      setHasStartedConversation(true)
      setShowGuideQuestion(false)
      const action = continueRef.current ? 'continue' : ''
      continueRef.current = false
      const [wsMsg, inputKey] = buildPayload(action, value, files)
      const wsInputs = (wsMsg as { inputs?: Record<string, unknown> }).inputs

      const localInputs: Record<string, unknown> = {
        ...(wsInputs ?? {}),
      }
      if (value) {
        localInputs[inputKey] = value
      }
      createSendMsg(localInputs, inputKey, toAssistantLocalMessageFiles(files))
      setInputLock({ locked: true, reason: '' })
      if (!wsUrl) return
      await connectRef.current(chatId)
      sendRef.current(wsMsg)
    },
    [
      buildPayload,
      chatId,
      createSendMsg,
      errorMessage,
      setShowGuideQuestion,
      wsUrl,
    ]
  )

  const stopRun = useCallback(() => {
    if (stop.disable) return
    setStop({ show: true, disable: true })
    send({ action: 'stop' })
  }, [send, stop.disable])

  const resetChat = useCallback(() => {
    clearMsgs()
    setHasStartedConversation(false)
    setErrorMessage('')
    const nextId = generateUUID(32)
    setChatId(nextId)
  }, [clearMsgs])

  const placeholder = useMemo(
    () => (inputLock.locked ? inputLock.reason : t('chat.inputPlaceholder')),
    [inputLock.locked, inputLock.reason, t]
  )

  return {
    chatId,
    messages,
    hisMessages,
    guideQuestions,
    guideVisible: !hasStartedConversation,
    inputLock,
    stop,
    autogenStop,
    errorMessage,
    placeholder,
    sendMessage,
    stopRun,
    resetChat,
  }
}
