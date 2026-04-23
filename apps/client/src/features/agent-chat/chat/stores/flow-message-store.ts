import cloneDeep from 'lodash-es/cloneDeep'
import { create } from 'zustand'
import { formatDate } from '@/lib/utils'
import {
  extractChartFromEvent,
  type ChatChartPayload,
} from '@/components/chat-chart'
import type {
  ChatMessageFile,
  ChatMessagePayload,
  ChatMessageReceiver,
  ChatMessageType,
  InputFormSchema,
} from '../chat-message-types'
import { generateUUID } from '../constants'
import { resolveFlowMessageId } from '../utils/message-id'

type WsMessage = {
  category: string
  type?: string
  flow_id?: string
  chat_id?: string | null
  message_id?: string | number | null
  files?: ChatMessageFile[] | string
  is_bot?: boolean
  extra?: string | Record<string, unknown>
  liked?: boolean | number
  message: string | ChatMessagePayload
  receiver?: ChatMessageReceiver
  source?: number
  user_id?: number
  reasoning_log?: string
  chart?: ChatChartPayload | null
}

type State = {
  running: boolean
  chatId: string
  messages: ChatMessageType[]
  hisMessages: ChatMessageType[]
  guideQuestions: string[]
  showGuideQuestion: boolean
  inputForm: InputFormSchema | null
}

type Actions = {
  destory: () => void
  createSendMsg: (msg: string,files?:any[]) => void
  createWsMsg: (data: WsMessage) => void
  streamWsMsg: (data: WsMessage) => void
  updateCurrentMessage: (data: WsMessage) => void
  overWsMsg: (data: WsMessage) => void
  insetNodeRun: (data: WsMessage) => void
  changeChatId: (chatId: string) => void
  insetSeparator: (text: string) => void
  setGuideQuestions: (questions: string[]) => void
  setShowGuideQuestion: (text: boolean) => void
  clearMsgs: () => void
  setInputForm: (inputForm: InputFormSchema | null) => void
}

type BaseMessage = Omit<ChatMessageType, 'category' | 'message'>

const initialState: State = {
  running: false,
  chatId: '',
  messages: [],
  hisMessages: [],
  guideQuestions: [],
  showGuideQuestion: false,
  inputForm: null,
}

const bsMsgItem: BaseMessage = {
  flow_id: '',
  chat_id: '',
  files: [],
  is_bot: false,
  receiver: null,
  source: 0,
  user_id: 0,
  end: true,
  sender: '',
}

export const useFlowMessageStore = create<State & Actions>((set, get) => ({
  ...initialState,
  changeChatId(chatId) {
    set({ chatId, showGuideQuestion: false })
  },
  createWsMsg(data) {
    set((state) => {
      const newChat = cloneDeep(state.messages)
      const {
        category,
        flow_id,
        chat_id,
        message_id,
        files,
        is_bot,
        extra,
        liked,
        message,
        receiver,
        type,
        source,
        user_id,
        reasoning_log,
      } = data
      const payload = typeof message === 'string' ? undefined : message
      const normalizedFiles = Array.isArray(files) ? files : []
      const resolvedMessageId =
        category === 'stream_msg' && !['end', 'over'].includes(type ?? '')
          ? message_id
          : resolveFlowMessageId(data)
      const nextMessageId =
        resolvedMessageId || (category === 'guide_word' ? generateUUID(4) : '')
      newChat.push({
        category,
        flow_id,
        chat_id,
        message_id: nextMessageId,
        files: normalizedFiles,
        is_bot,
        message,
        receiver,
        source,
        user_id,
        liked: !!liked,
        end: type === 'over',
        sender: '',
        node_id: typeof payload?.node_id === 'string' ? payload.node_id : '',
        create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
        extra,
        reasoning_log,
        chart: extractChartFromEvent(data),
      })
      return { messages: newChat }
    })
  },
  streamWsMsg(data) {
    const messages = cloneDeep(get().messages)
    if (typeof data.message === 'string') return
    const { unique_id, output_key, reasoning_content } = data.message
    if (!unique_id || !output_key) return
    const currentMessageIndex = messages.findIndex(
      (msg) => msg.message_id === `${unique_id}${output_key}`
    )
    const currentMsg = messages[currentMessageIndex]
    if (!currentMsg) {
      get().createWsMsg({
        ...data,
        message: data.message.msg ?? '',
        reasoning_log: reasoning_content || '',
        message_id: `${unique_id}${output_key}`,
      })
      return
    }

    const currentMessageContent =
      typeof currentMsg.message === 'string' ? currentMsg.message : ''
    const currentReasoning = currentMsg.reasoning_log ?? ''
    const resolvedMessageId = resolveFlowMessageId(data)

    messages[currentMessageIndex] = {
      ...currentMsg,
      message_id:
        data.type === 'end'
          ? resolvedMessageId ?? currentMsg.message_id
          : currentMsg.message_id,
      message:
        data.type === 'end'
          ? (data.message.msg ?? '')
          : `${currentMessageContent}${data.message.msg ?? ''}`,
      reasoning_log:
        data.type === 'end'
          ? currentMsg.reasoning_log
          : `${currentReasoning}${reasoning_content || ''}`,
      create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
      source: data.source,
      end: data.type === 'end',
      chart: extractChartFromEvent(data) ?? currentMsg.chart ?? null,
    }

    set({ messages })
  },
  createSendMsg(msg,files:any[] = []) {
    set((state) => ({
      messages: [
        ...state.messages,
        {
          ...bsMsgItem,
          category: 'question',
          message_id: generateUUID(8),
          message: msg,
          files: files,
          create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
        },
      ],
    }))
  },
  insetSeparator(text) {
    const messages = get().messages
    if (messages[messages.length - 1]?.category === 'separator') return
    set((state) => ({
      messages: [
        ...state.messages,
        {
          ...bsMsgItem,
          category: 'separator',
          message_id: generateUUID(8),
          message: text,
          create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
        },
      ],
    }))
  },
  insetNodeRun(data) {
    if (typeof data.message === 'string') return
    const nodeId =
      typeof data.message.node_id === 'string' ? data.message.node_id : ''
    if (nodeId && ['output', 'condition'].includes(nodeId.split('_')[0])) return
    set((state) => {
      const newChat = cloneDeep(state.messages)
      const {
        category,
        flow_id,
        chat_id,
        files,
        is_bot,
        liked,
        message,
        receiver,
        type,
        source,
        user_id,
      } = data
      if (type === 'end') {
        return {
          messages: newChat.filter(
            (msg) =>
              typeof message !== 'string' &&
              msg.message_id !== message.unique_id
          ),
        }
      }
      const normalizedFiles = Array.isArray(files) ? files : []
      newChat.push({
        category,
        flow_id,
        chat_id,
        message_id:
          typeof message !== 'string' && message.unique_id
            ? message.unique_id
            : generateUUID(8),
        files: normalizedFiles,
        is_bot,
        message,
        receiver,
        source,
        user_id,
        liked: !!liked,
        end: false,
        sender: '',
        node_id: typeof message !== 'string' ? message.node_id || '' : '',
        create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
        chart: extractChartFromEvent(data),
      })
      return { messages: newChat }
    })
  },
  overWsMsg(data) {
    if (data.type === 'end_cover' && data.message) {
      data.category = 'stream_msg'
      data.type = 'over'
      data.message_id = generateUUID(8)
      get().createWsMsg(data)
      setTimeout(() => {
        set((state) => ({ messages: state.messages.filter((msg) => msg.end) }))
      }, 0)
    }
  },
  updateCurrentMessage(data) {
    const messages = get().messages
    const resolvedMessageId = resolveFlowMessageId(data)
    const currentMessageIndex = messages.findIndex(
      (msg) => msg.message_id === resolvedMessageId
    )
    const currentMessage = messages[currentMessageIndex]
    if (!currentMessage) return

    messages[currentMessageIndex] = {
      ...currentMessage,
      ...data,
      message:
        typeof currentMessage.message === 'string' &&
        typeof data.message === 'string'
          ? currentMessage.message + data.message
          : data.message,
      chart: extractChartFromEvent(data) ?? currentMessage.chart ?? null,
      end: ['end', 'over'].includes(data.type ?? ''),
      create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
    }
    set({ messages: [...messages] })
  },
  setShowGuideQuestion(bln: boolean) {
    set({ showGuideQuestion: bln })
  },
  setGuideQuestions(questions: string[]) {
    set({
      guideQuestions: questions,
      showGuideQuestion: questions.length > 0,
    })
  },
  clearMsgs() {
    setTimeout(() => {
      set({
        hisMessages: [],
        messages: [],
        showGuideQuestion: false,
      })
    }, 0)
  },
  destory() {
    set(initialState)
  },
  setInputForm(form) {
    set({ inputForm: form })
  },
}))
