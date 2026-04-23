import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import i18next from 'i18next'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/use-toast'
import type { ChatMessageType, InputFormSchema } from '../chat-message-types'
import { useFlowMessageStore } from '../stores/flow-message-store'
import { useChatWebSocket } from './useChatWebSocket'
import { normalizeWsDataMessage } from '../utils/ws-message-parser'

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
  guide_question?: string[]
  message_id?: string | number | null
  source?: number
  extra?: string | Record<string, unknown>
  files?: unknown
  receiver?: { user_name?: string } | null
  flow_id?: string
  user_id?: number
  liked?: boolean | number
  intermediate_steps?: string
}

const parseWsPayload = (
  value: WsResponse['message']
): Record<string, unknown> | undefined => {
  if (!value) return undefined
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return undefined
    }
    return undefined
  }
  if (typeof value === 'object' && !Array.isArray(value)) {
    return value
  }
  return undefined
}

const parseExtraChatId = (extra: unknown): string => {
  if (!extra) return ''
  if (typeof extra === 'object' && !Array.isArray(extra)) {
    const value = (extra as Record<string, unknown>).chat_id
    return typeof value === 'string' && value.trim() ? value.trim() : ''
  }
  if (typeof extra !== 'string' || !extra.trim()) return ''
  try {
    const parsed = JSON.parse(extra) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return ''
    const value = (parsed as Record<string, unknown>).chat_id
    return typeof value === 'string' && value.trim() ? value.trim() : ''
  } catch {
    return ''
  }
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

type PendingOutputInputState = {
  nodeId: string
  key: string
  messageId: string
  messagePayload: Record<string, unknown>
}

type UseFlowChatParams = {
  wsUrl: string
  flow: FlowChatFlow | null
  chatId: string
  autoRun?: boolean
  historyReady?: boolean
  historyMessageCount?: number
  onChatEnd?: (chatId: string) => void
}

export const useFlowChat = ({
  wsUrl,
  flow,
  chatId,
  autoRun = true,
  historyReady = true,
  historyMessageCount = 0,
  onChatEnd,
}: UseFlowChatParams) => {
  const { t } = useTranslation()
  const { message } = useToast()

  const {
    messages,
    hisMessages,
    createSendMsg,
    createWsMsg,
    streamWsMsg,
    overWsMsg,
    insetNodeRun,
    setInputForm,
    inputForm,
    insetSeparator,
    changeChatId,
    destory,
  } = useFlowMessageStore()

  const [guideQuestions, setGuideQuestions] = useState<string[]>([])
  const [inputLock, setInputLock] = useState({ locked: false, reason: '' })
  const [inputReadyHighlightKey, setInputReadyHighlightKey] = useState(0)
  const [accepts, setAccepts] = useState<string>('*')
  const [stop, setStop] = useState<{ show: boolean; disable: boolean }>({
    show: true, //因为一进来初始化时，是开始需要展示停止按钮
    disable: false,
  })
  const [thinking, setThinking] = useState(false)
  const [thinkingText, setThinkingText] = useState('')
  const [errorMessage, setErrorMessage] = useState<string>('')
  const [restarted, setRestarted] = useState(false)
  const [activeChatId, setActiveChatId] = useState(chatId)
  const [showNewChatBtn, setShowNewChatBtn] = useState(false);
  const latestMessagesRef = useRef(messages)
  const latestHisMessagesRef = useRef(hisMessages)
  const initializedKeyRef = useRef<string>('')
  const initRunIdRef = useRef(0)
  const inputNodeIdRef = useRef<string>('')
  const messageIdRef = useRef<string>('')
  const currentChatIdRef = useRef<string | null>(null)
  const restartCallBackRef = useRef<Record<string, (() => void) | null>>({})
  const restartFallbackTimerRef = useRef<number | null>(null)
  const reRunStateRef = useRef<boolean>(false)
  const connectRef = useRef<() => Promise<void>>(() => Promise.resolve())
  const sendRef = useRef<(payload: Record<string, unknown>) => void>(() => { })
  const pendingOutputInputRef = useRef<PendingOutputInputState | null>(null)
  const hasUserSentMessageRef = useRef(false)

  const clearRestartFallbackTimer = useCallback(() => {
    if (restartFallbackTimerRef.current === null) return
    window.clearTimeout(restartFallbackTimerRef.current)
    restartFallbackTimerRef.current = null
  }, [])

  useEffect(() => {
    latestMessagesRef.current = messages
  }, [messages])

  useEffect(() => {
    latestHisMessagesRef.current = hisMessages
  }, [hisMessages])

  useEffect(() => {
    setErrorMessage('')
    setActiveChatId(chatId)
  }, [chatId, wsUrl])

  useEffect(
    () => () => {
      clearRestartFallbackTimer()
    },
    [clearRestartFallbackTimer]
  )

  const buildPayload = useCallback(
    (action: string, payload: ChatInputPayload): Record<string, unknown> => {
      if (!flow) return { action }
      const resolvedChatId = currentChatIdRef.current || chatId || ''
      const {
        nodeId,
        msg,
        category,
        extra,
        files,
        source,
        message_id,
        formData,
      } = payload
      if (action === 'refresh_flow') {
        const { edges, nodes, viewport } = flow
        const other = Object.fromEntries(
          Object.entries(flow).filter(([key]) => key !== 'data')
        )
        return {
          action: 'init_data',
          chat_id: resolvedChatId,
          flow_id: flow.id,
          data: { ...other, edges, nodes, viewport },
        }
      }
      if (action === 'flowInfo') {
        return {
          flow_id: flow.id,
          chat_id: resolvedChatId,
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
            chat_id: resolvedChatId,
            flow_id: flow.id,
          }
        }
        const node = flow.nodes.find((item) => item.id === nodeId)
        if (!node) {
          return {
            action,
            chat_id: resolvedChatId,
            flow_id: flow.id,
          }
        }
        if (formData && Object.keys(formData).length > 0) {
          return {
            action,
            chatHistory: latestMessagesRef.current,
            flow_id: flow.id,
            chat_id: resolvedChatId,
            inputs: {
              input: msg ?? '',
              data: formData,
            },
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
          chatHistory: latestMessagesRef.current,
          flow_id: flow.id,
          chat_id: resolvedChatId,
          inputs: {
            input: msg ?? '',
            data: {
              [variable]: msg,
              dialog_files_content: files,
            },
          },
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
      const { edges, nodes, viewport } = flow
      const other = Object.fromEntries(
        Object.entries(flow).filter(([key]) => key !== 'data')
      )
      return {
        action,
        chat_id: resolvedChatId,
        flow_id: flow.id,
        data: { ...other, edges, nodes, viewport },
      }
    },
    [chatId, flow]
  )

  const sendNodeLogEvent = useCallback((data: WsResponse) => {
    const payload =
      typeof data.message === 'string' || !data.message
        ? undefined
        : data.message
    if (!payload || typeof payload.node_id !== 'string') return
    const isError = !!(payload as { reason?: string }).reason
    const event = new CustomEvent('nodeLogEvent', {
      detail: {
        nodeId: payload.node_id,
        action: isError ? '' : data.type === 'start' ? 'loading' : 'success',
        data: isError
          ? { error: (payload as { reason?: string }).reason }
          : (payload as { log_data?: unknown }).log_data,
      },
    })
    window.dispatchEvent(event)
  }, [])

  const triggerInputReadyHighlight = useCallback(() => {
    setInputReadyHighlightKey((prev) => prev + 1)
  }, [])

  const handleWsMessage = useCallback(
    (data: WsResponse) => {

      const payload = parseWsPayload(data.message)
      console.log(data);

      if (
        data.category &&
        !['node_run', 'guide_question', 'processing'].includes(data.category)
      ) {
        setThinking(false)
      }

      if (data.category === 'error') {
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
        const hasLocalizedError = i18next.exists(errorKey)
        const localized = hasLocalizedError ? t(errorKey, params) : ''
        const fallbackMessage =
          exception || statusMessage || t('requestAPI.serverError')

        setInputLock({
          locked: true,
          reason: hasLocalizedError ? localized : fallbackMessage,
        })
        setGuideQuestions([])
        setStop({ show: false, disable: false })
        setThinking(false)
        setShowNewChatBtn(true)
        const errorMsg =
          Number(statusCode) === 500
            ? statusMessage || fallbackMessage
            : hasLocalizedError
              ? localized
              : fallbackMessage
        setErrorMessage(exception || statusMessage || errorMsg)
        message({
          variant: 'error',
          description: errorMsg,
        })
        return
      } else if (data.category === 'node_run') {
        if (!payload) return
        const nodeId =
          typeof (payload as { node_id?: string }).node_id === 'string'
            ? ((payload as { node_id?: string }).node_id as string)
            : ''
        if (nodeId) {
          inputNodeIdRef.current = nodeId
        }
        if (data.type === 'start') {
          const nodeName =
            typeof (payload as { name?: string }).name === 'string'
              ? ((payload as { name?: string }).name as string)
              : ''
          setThinkingText(nodeName)
          setThinking(true)
        }
        insetNodeRun(data as Parameters<typeof insetNodeRun>[0])
        return sendNodeLogEvent(data)

      } else if (data.category === 'guide_word') {
        if (
          payload &&
          typeof (payload as { guide_word?: string }).guide_word === 'string'
        ) {
          ; (payload as { msg?: string }).msg = (
            payload as { guide_word?: string }
          ).guide_word
        }
      } else if (data.category === 'input') {
        if (!payload) return
        const nodeId =
          typeof (payload as { node_id?: string }).node_id === 'string'
            ? ((payload as { node_id?: string }).node_id as string)
            : ''
        const inputSchema = (payload as { input_schema?: InputFormSchema })
          .input_schema
        // Flow is waiting for user input at this point, so the send button
        // should be visible instead of the stop button.
        setStop({ show: false, disable: false })
        inputNodeIdRef.current = nodeId
        messageIdRef.current = data.message_id ? String(data.message_id) : ''
        if (inputSchema?.tab === 'dialog_input') {
          const schemaItem = inputSchema.value?.find(
            (item) => item.key === 'dialog_file_accept'
          )
          const fileAccept =
            typeof schemaItem?.value === 'string' ? schemaItem.value : ''
          if (fileAccept === 'image') {
            setAccepts('.png,.jpeg,.jpg,.bmp')
          } else if (fileAccept === 'file') {
            setAccepts(
              '.pdf,.txt,.md,.html,.xls,.xlsx,.csv,.doc,.docx,.ppt,.pptx'
            )
          } else {
            setAccepts(
              '.png,.jpeg,.jpg,.bmp,.pdf,.txt,.md,.html,.xls,.xlsx,.csv,.doc,.docx,.ppt,.pptx'
            )
          }
        }
        const nextInputForm =
          inputSchema?.tab === 'form_input' ? inputSchema : null
        console.log(nextInputForm);

        setInputForm(nextInputForm)
        setInputLock({ locked: Boolean(nextInputForm), reason: '' })
        if (!nextInputForm) {
          triggerInputReadyHighlight()
        }
        return
      } else if (data.category === 'guide_question') {
        const candidateQuestions = Array.isArray(
          (payload as { guide_question?: string[] } | undefined)?.guide_question
        )
          ? (payload as { guide_question?: string[] }).guide_question
          : Array.isArray(data.guide_question)
            ? data.guide_question
            : []
        const questions = candidateQuestions?.filter(
          (q): q is string => typeof q === 'string' && Boolean(q)
        )
        setGuideQuestions(questions ?? [])
        setInputLock({ locked: false, reason: '' })
        triggerInputReadyHighlight()
        return
      } else if (data.category === 'output_with_input_msg' && payload) {
        const nodeId =
          typeof payload.node_id === 'string' ? payload.node_id : ''
        const key = typeof payload.key === 'string' ? payload.key : ''
        if (nodeId && key) {
          pendingOutputInputRef.current = {
            nodeId,
            key,
            messageId: data.message_id ? String(data.message_id) : '',
            messagePayload: payload,
          }
          inputNodeIdRef.current = nodeId
          messageIdRef.current = data.message_id ? String(data.message_id) : ''
        }
        // if (data.type === 'over') {
        //   setInputLock({ locked: false, reason: '' })
        //   setInputForm(null)
        //   setStop({ show: false, disable: false })
        // }
      } else if (data.category === 'stream_msg') {
        streamWsMsg(data as Parameters<typeof streamWsMsg>[0])
      } else if (data.category === 'end_cover' && data.type === 'end_cover') {
        // setInputLock({ locked: true, reason: '' })
        sendRef.current({ action: 'stop' })
        return overWsMsg(data as Parameters<typeof overWsMsg>[0])
      } else if (data.category === 'output_with_input_msg') {
        setInputLock({ locked: false, reason: '' })
        triggerInputReadyHighlight()
      }

      if (data.type === 'close' && data.category === 'processing') {
        insetSeparator('已停止生成')
        setGuideQuestions([])
        setInputLock({ locked: true, reason: '' }) //锁住输入框
        setThinking(false)
        setThinkingText('')
        setShowNewChatBtn(true)
        const restartChatId = data.chat_id ?? ''
        const callback =
          restartCallBackRef.current[restartChatId] ??
          restartCallBackRef.current['']
        if (callback) {
          clearRestartFallbackTimer()
          callback()
          restartCallBackRef.current[restartChatId] = null
          restartCallBackRef.current[''] = null
        }
      } else if (data.type === 'over') {
        createWsMsg(data as Parameters<typeof createWsMsg>[0])
      }
    },
    [
      clearRestartFallbackTimer,
      createWsMsg,
      insetNodeRun,
      insetSeparator,
      message,
      overWsMsg,
      sendNodeLogEvent,
      setInputForm,
      streamWsMsg,
      t,
      triggerInputReadyHighlight,
    ]
  )

  const { connect, send, close, readyState } = useChatWebSocket({
    wsUrl,
    onMessage: (raw) => {
      const data = normalizeWsDataMessage(raw as WsResponse)
      console.log('data', data)

      if (data.type === 'begin') {
        setShowNewChatBtn(false) //设置为false
        setStop({ show: true, disable: false })
      } else if (data.type === 'close' && data.category === 'processing') {
        if (!reRunStateRef.current) {
          setStop({ show: false, disable: false })
        }
        reRunStateRef.current = false
        const extraChatId = parseExtraChatId(data.extra)
        const nextChatId =
          typeof data.chat_id === 'string' && data.chat_id.trim()
            ? data.chat_id.trim()
            : extraChatId || (currentChatIdRef.current || chatId || '').trim()
        if (nextChatId) {
          onChatEnd?.(nextChatId)
        }
      } else if (data.type === 'over' && data.category === 'input') {
        const nextChatId =
          typeof data.chat_id === 'string' && data.chat_id.trim()
            ? data.chat_id.trim()
            : (currentChatIdRef.current || chatId || '').trim()
        if (nextChatId && hasUserSentMessageRef.current) {
          onChatEnd?.(nextChatId)
        }
      }
      if (
        typeof data.chat_id === 'string' &&
        data.chat_id.trim()
      ) {
        const incomingChatId = data.chat_id.trim()
        const currentChatId = (currentChatIdRef.current || '').trim()
        const canAdoptIncomingChatId =
          !currentChatId ||
          currentChatId === incomingChatId ||
          currentChatId.startsWith('view') ||
          currentChatId.startsWith('test')

        if (canAdoptIncomingChatId) {
          currentChatIdRef.current = incomingChatId
          setActiveChatId(incomingChatId)
        } else if (currentChatId !== incomingChatId) {
          return
        }
      }
      handleWsMessage(data)
    },
    onError: () => {
      // setInputLock({ locked: true, reason: '' })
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
      createSendMsg(msg)
      setThinking(true)
      setInputLock({ locked: true, reason: '' })
      await connectRef.current()
      const wsMsg = buildPayload('input', {
        nodeId: inputNodeIdRef.current,
        msg,
        category: 'question',
        extra: '',
        source: 0,
        message_id: messageIdRef.current,
        formData: data,
      })
      sendRef.current(wsMsg)
      hasUserSentMessageRef.current = true
    }
    document.addEventListener('inputFormEvent', handleSendForm)
    return () => document.removeEventListener('inputFormEvent', handleSendForm)
  }, [buildPayload, createSendMsg, flow, setInputForm, wsUrl])

  useEffect(() => {
    const handleOutputEvent = async (event: Event) => {
      const detail = (event as CustomEvent<OutputMsgEventDetail>).detail
      if (!detail || !flow || !wsUrl) return
      const { nodeId, data, message: outputMessage } = detail
      const outputPayload =
        typeof outputMessage.message === 'string' ? null : outputMessage.message
      if (!nodeId || !outputPayload) return
      const value = Object.values(data)[0]
      setThinking(true)
      setInputLock({ locked: true, reason: '' })
      await connectRef.current()
      sendRef.current({
        chatHistory: latestMessagesRef.current,
        action: 'input',
        flow_id: flow.id,
        chat_id: currentChatIdRef.current ?? '',
        inputs: {
          input: value,
          data,
        },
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
      hasUserSentMessageRef.current = true
    }
    document.addEventListener('outputMsgEvent', handleOutputEvent)
    return () =>
      document.removeEventListener('outputMsgEvent', handleOutputEvent)
  }, [flow, wsUrl])

  useEffect(() => {
    if (!chatId) return
    if (!autoRun) return
    if (!wsUrl) return
    // 工作流初始化依赖完整的 flow 结构；如果详情还没回来，
    // buildPayload('init_data') 只会发出空 action，后续又会被 initializedKey 拦住。
    if (!flow) return
    if (!flow) return
    if (!historyReady) return
    const initKey = `${chatId}|${wsUrl}`
    if (initializedKeyRef.current === initKey) return
    const initRunId = initRunIdRef.current + 1
    let cancelled = false
    initRunIdRef.current = initRunId
    hasUserSentMessageRef.current = false
    changeChatId(chatId)
    currentChatIdRef.current = chatId
    setActiveChatId(chatId)
    connectRef.current?.()?.then(() => {
      // const hasLocalMessages =
      //   latestMessagesRef.current.length > 0 ||
      //   latestHisMessagesRef.current.length > 0
      if (
        cancelled ||
        initRunIdRef.current !== initRunId
      ) {
        return
      }
      initializedKeyRef.current = initKey
      const hasLocalMessages = historyMessageCount > 0
      const initAction =
        !hasLocalMessages && /* isTemporaryChatId */true ? 'init_data' : 'check_status'
      const wsMsg = buildPayload(
        initAction,
        {}
      )
      sendRef.current({
        ...wsMsg,
        chat_id: chatId,
      })
    })

    return () => {
      cancelled = true
    }
  }, [
    autoRun,
    buildPayload,
    changeChatId,
    chatId,
    flow,
    historyMessageCount,
    historyReady,
    wsUrl,
  ])

  useEffect(
    () => () => {
      destory()
      close()
    },
    [close, destory]
  )

  const resetChat = useCallback(() => {

    // 清掉等待中的重启兜底定时器，避免旧重启逻辑在新会话里继续触发。
    clearRestartFallbackTimer()
    // 清空按 chatId 记录的重启回调，防止旧会话 stop 后继续回调刷新流程。
    restartCallBackRef.current = {}
    // 重置“停止后重新运行”的标记，避免影响下一次 stop / restart 判断。
    reRunStateRef.current = false
    // 清空初始化缓存键，让后续新的 chatId 可以重新触发初始化连接。
    initializedKeyRef.current = ''
    initRunIdRef.current += 1
    hasUserSentMessageRef.current = false
    // 清掉等待用户补输的 output_with_input 状态，避免串到新会话。
    pendingOutputInputRef.current = null
    // 清空当前等待输入的节点 id。
    inputNodeIdRef.current = ''
    // 清空当前待回复使用的 messageId。
    messageIdRef.current = ''
    // 清空当前会话 id 引用，让后续 ws 可以重新接管新会话 id。
    currentChatIdRef.current = null
    setActiveChatId('')
    setShowNewChatBtn(false)

    // 清空推荐问题列表。
    setGuideQuestions([])
    // 解锁输入框并清空锁定原因。
    setInputLock({ locked: false, reason: '' })
    // 恢复默认上传类型限制。
    setAccepts('*')
    // 显示停止按钮并恢复为可点击状态。
    setStop({ show: true, disable: false })
    // 结束“思考中”状态。
    setThinking(false)
    // 清空思考中的节点文本。
    setThinkingText('')
    // 清空错误提示。
    setErrorMessage('')
    // 重置“重新开始中”状态。
    setRestarted(false)
    // 清空表单输入 schema。
    setInputForm(null)
    // 重置 flow 消息 store 的本地消息状态。
    destory()
    // 关闭旧 ws，新的 chatId 会通过初始化 effect 重新连接并发送 init_data。
    close()
    // setTimeout(() => {
    //   // 重置 ws。
    //   handleRestart()
    // }, 100)
  }, [clearRestartFallbackTimer, close, destory, setInputForm])

  const sendMessage = useCallback(
    async (text: string, files: string[] = [], fileNames: string[] = [], filesData: any[] = []) => {
      if (!flow) return
      // console.log('files',files)
      if (errorMessage) setErrorMessage('')
      const rawValue = text ?? ''
      if (rawValue.trim() === '' && files.length === 0) return
      const value =
        fileNames.length > 0 ? `${fileNames.join('\n')}\n${rawValue}` : rawValue

      const pendingOutputInput = pendingOutputInputRef.current
      if (pendingOutputInput && files.length === 0) {
        createSendMsg(value)
        setThinking(true)
        setInputLock({ locked: true, reason: '' })
        await connect()
        send({
          chatHistory: latestMessagesRef.current,
          action: 'input',
          flow_id: flow.id,
          chat_id: currentChatIdRef.current ?? '',
          inputs: {
            input: value,
            data: {
              [pendingOutputInput.key]: value,
            },
          },
          data: {
            [pendingOutputInput.nodeId]: {
              data: {
                [pendingOutputInput.key]: value,
              },
              message: JSON.stringify({
                ...pendingOutputInput.messagePayload,
                input_msg: value,
                hisValue: value,
              }),
              message_id: pendingOutputInput.messageId || messageIdRef.current,
            },
          },
        })
        hasUserSentMessageRef.current = true
        pendingOutputInputRef.current = null
        return
      }
      // console.log('files',files,fileNames,filesData)
      const wsMsg = buildPayload('input', {
        nodeId: inputNodeIdRef.current,
        msg: value,
        files: files,
        category: 'question',
        extra: '',
        message_id: messageIdRef.current,
        source: 0,
      })
      createSendMsg(value, filesData)
      setThinking(true)
      setInputLock({ locked: true, reason: '' })
      await connect()
      send(wsMsg)
      hasUserSentMessageRef.current = true
    },
    [buildPayload, connect, createSendMsg, errorMessage, flow, send]
  )

  const stopRun = useCallback(() => {
    if (stop.disable) return
    setThinking(false)
    setThinkingText('')
    setStop({ show: true, disable: true })
    send({ action: 'stop' })
  }, [send, stop.disable])

  const runRestartFlow = useCallback(() => {
    clearRestartFallbackTimer()
    connectRef
      .current()
      .then(() => {
        const data = buildPayload('refresh_flow', {})
        sendRef.current(data)
      })
      .finally(() => {
        setRestarted(false)
      })
  }, [buildPayload, clearRestartFallbackTimer])

  const handleRestart = useCallback(() => {
    if (restarted || !wsUrl) return
    setErrorMessage('')
    setInputForm(null)
    setRestarted(true)
    setThinking(false)
    setThinkingText('')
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
      const pendingCallback =
        restartCallBackRef.current[restartChatId] ??
        restartCallBackRef.current['']
      if (!pendingCallback) return
      restartCallBackRef.current[restartChatId] = null
      restartCallBackRef.current[''] = null
      runRestartFlow()
    }, 2500)
    sendRef.current({ action: 'stop' })
    reRunStateRef.current = true
  }, [
    clearRestartFallbackTimer,
    readyState,
    restarted,
    runRestartFlow,
    setInputForm,
    stop.show,
    wsUrl,
  ])

  const placeholder = useMemo(
    () =>
      inputLock.locked
        ? inputLock.reason || '请输入您的问题'
        : '请输入您的问题',
    [inputLock.locked, inputLock.reason, t]
  )

  return {
    activeChatId,
    messages,
    hisMessages,
    guideQuestions,
    inputLock,
    stop,
    restarted,
    accepts,
    inputForm,
    thinking,
    thinkingText,
    errorMessage,
    placeholder,
    inputReadyHighlightKey,
    showNewChatBtn,
    sendMessage,
    resetChat,
    stopRun,
    handleRestart,
  }
}
