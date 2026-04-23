import { chatHistoryGet } from '@/servers'
import i18next from 'i18next'
import cloneDeep from 'lodash-es/cloneDeep'
import { create } from 'zustand'
import { generateUUID } from '@/lib/flowCompatible'
import { formatDate } from '@/lib/utils'
import {
  extractChartFromEvent,
  type ChatChartPayload,
} from '@/components/chat-chart'
import {
  type ChatMessageFile,
  type ChatMessagePayload,
  type ChatMessageReceiver,
  type ChatMessageType,
  type InputFormSchema,
} from './chat-type'

/**
 * 会话消息管理
 */

type State = {
  running: boolean
  /**
   * 会话 ID
   * 变更会触发 ws建立，解锁滚动
   */
  chatId: string
  /** 没有更多历史纪录 */
  historyEnd: boolean
  /** 当前历史分页 */
  historyPage: number
  messages: ChatMessageType[]
  /** 历史回话独立存储 */
  hisMessages: ChatMessageType[]
  /** 推荐引导问题 */
  guideQuestions: string[]
  /**
   * 控制引导问题的显示状态
   */
  showGuideQuestion: boolean
  inputForm: InputFormSchema | null
}

type Actions = {
  loadHistoryMsg: (
    flowid: string,
    chatId: string,
    data: { appendHistory: boolean; lastMsg: string }
  ) => Promise<ChatMessageType[]>
  loadMoreHistoryMsg: (flowid: string, appendHistory: boolean) => Promise<void>
  destory: () => void
  createSendMsg: (msg: string) => void
  createWsMsg: (data: WsMessage) => void
  streamWsMsg: (data: WsMessage) => void
  updateCurrentMessage: (data: WsMessage) => void
  overWsMsg: (data: WsMessage) => void
  finishPendingMessagesOnClose: () => void
  insetNodeRun: (data: WsMessage) => void
  changeChatId: (chatId: string) => void
  startNewRound: (str: string) => void
  insetSeparator: (text: string) => void
  insetSystemMsg: (text: string) => void
  insetBsMsg: (text: string) => void
  setGuideQuestions: (questions: string[]) => void
  setShowGuideQuestion: (text: boolean) => void
  clearMsgs: () => void
  setInputForm: (inputForm: InputFormSchema | null) => void
}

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

type HistoryMessageRaw = {
  id?: string | number
  message_id?: string | number | null
  category?: string
  message?: string
  files?: string
  is_bot?: boolean
  intermediate_steps?: string
  reasoning_log?: string
  flow_id?: string
  chat_id?: string | null
  receiver?: ChatMessageReceiver
  sender?: string
  source?: number
  user_id?: number
  update_time?: string
  create_time?: string
  extra?: string
  chart?: unknown
  [key: string]: unknown
}

const normalizeChatHistory = (payload: unknown): HistoryMessageRaw[] => {
  if (Array.isArray(payload)) return payload as HistoryMessageRaw[]
  if (payload && typeof payload === 'object') {
    const data = payload as {
      list?: unknown
      data?: unknown
      records?: unknown
      content?: unknown
    }
    if (Array.isArray(data.content)) return data.content as HistoryMessageRaw[]
    if (Array.isArray(data.list)) return data.list as HistoryMessageRaw[]
    if (Array.isArray(data.data)) return data.data as HistoryMessageRaw[]
    if (Array.isArray(data.records)) return data.records as HistoryMessageRaw[]
    if (data.data && typeof data.data === 'object') {
      const inner = data.data as {
        content?: unknown
        list?: unknown
        records?: unknown
      }
      if (Array.isArray(inner.content))
        return inner.content as HistoryMessageRaw[]
      if (Array.isArray(inner.list)) return inner.list as HistoryMessageRaw[]
      if (Array.isArray(inner.records))
        return inner.records as HistoryMessageRaw[]
    }
  }
  return []
}

const fetchChatHistory = async (
  flowId: string,
  chatId: string,
  messageId: number | undefined,
  pageSize: number
): Promise<HistoryMessageRaw[]> => {
  const { data, error } = await chatHistoryGet({
    flow_id: Number(flowId),
    chat_id: String(chatId),
    message_id: messageId,
    page_size: pageSize,
  })
  if (error) return []
  return normalizeChatHistory(data)
}

export const handleHistoryMsg = (
  data: HistoryMessageRaw[]
): ChatMessageType[] => {
  const parseMessage = (raw?: string): string | ChatMessagePayload => {
    if (!raw) return ''
    try {
      return raw[0] === '{' ? (JSON.parse(raw) as ChatMessagePayload) : raw
    } catch (error) {
      console.error('消息 to JSON error :>> ', error)
      return raw
    }
  }

  const parseFiles = (raw?: string): ChatMessageFile[] => {
    if (!raw) return []
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? (parsed as ChatMessageFile[]) : []
    } catch {
      return []
    }
  }

  return data
    .filter((item) => {
      const category = item.category ?? ''
      return (
        [
          'question',
          'output_with_input_msg',
          'output_with_choose_msg',
          'stream_msg',
          'output_msg',
          'guide_question',
          'guide_word',
          'node_run',
          'answer',
        ].includes(category) &&
        (item.message ||
          item.reasoning_log ||
          item.chart ||
          extractChartFromEvent(item))
      )
    })
    .map((item) => {
      const {
        message: rawMessage,
        files,
        is_bot,
        intermediate_steps,
        category,
        ...other
      } = item
      const message = parseMessage(rawMessage)

      let chatKey: string | undefined
      if (typeof message !== 'string') {
        if ('input' in message) {
          chatKey = 'input'
        } else {
          const keys = Object.keys(message)
          chatKey = keys.length ? keys[0] : undefined
        }
      }

      const reasoningLog =
        typeof message !== 'string' &&
        typeof message.reasoning_content === 'string'
          ? message.reasoning_content
          : ''

      return {
        ...other,
        category: category ?? '',
        chatKey,
        end: true,
        files: parseFiles(files),
        isSend: !is_bot,
        message,
        thought: intermediate_steps,
        reasoning_log: reasoningLog,
        chart: extractChartFromEvent(item),
        noAccess: true,
      }
    })
}

let currentChatId = ''
const HISTORY_PAGE_SIZE = 30

type BaseMessage = Omit<ChatMessageType, 'category' | 'message'>

export const useMessageStore = create<State & Actions>((set, get) => ({
  chatId: '',
  messages: [],
  inputForm: null,
  running: false,
  hisMessages: [],
  guideQuestions: [],
  historyEnd: false,
  historyPage: 0,
  showGuideQuestion: false,
  changeChatId(chatId) {
    set({ chatId, showGuideQuestion: false })
  },
  // start
  createWsMsg(data) {
    console.log('change createWsMsg')
    set((state) => {
      let newChat = cloneDeep(state.messages)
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
      // 删除与历史消息中message_id相同的消息,则删除
      const messageId =
        message_id || (category === 'guide_word' ? generateUUID(4) : '') // 后端没给,临时生成一个
      newChat = newChat.filter(
        (item) => !(item.message_id === message_id && item.his)
      )
      newChat.push({
        category,
        flow_id,
        chat_id,
        message_id: messageId,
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
  // stream
  streamWsMsg(data) {
    const messages = cloneDeep(get().messages)
    if (typeof data.message === 'string') return
    const { unique_id, output_key, reasoning_content } = data.message
    if (!unique_id || !output_key) return
    const currentMessageIndex = messages.findIndex(
      (msg) => msg.message_id === `${unique_id}${output_key}`
    )
    const currentMsg = messages[currentMessageIndex]
    if (!currentMsg)
      return get().createWsMsg({
        ...data,
        message: data.message.msg ?? '',
        reasoning_log: reasoning_content || '',
        message_id: `${unique_id}${output_key}`,
      })

    const currentMessageContent =
      typeof currentMsg.message === 'string' ? currentMsg.message : ''
    const currentReasoning = currentMsg.reasoning_log ?? ''
    // append
    const newCurrentMessage = {
      ...currentMsg,
      message_id: data.type === 'end' ? data.message_id : currentMsg.message_id,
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
    }

    messages[currentMessageIndex] = newCurrentMessage
    set((state) => ({ messages }))
  },
  createSendMsg(msg) {
    set((state) => ({
      messages: [
        ...state.messages,
        {
          ...bsMsgItem,
          category: 'question',
          message_id: generateUUID(8),
          message: msg,
          create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
        },
      ],
    }))
  },
  insetSeparator(text) {
    const messages = get().messages
    // 避免重复提示会话结束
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
        // extra,
      })
      return { messages: newChat }
    })
  },
  async loadHistoryMsg(flowid, chatId, { lastMsg }) {
    const res = await fetchChatHistory(
      flowid,
      chatId,
      undefined,
      HISTORY_PAGE_SIZE
    )
    const msgs = handleHistoryMsg(res)
    const hisMessages: ChatMessageType[] = msgs
      .map((el) => ({ ...el, his: true }))
      .reverse()
    currentChatId = chatId
    if (msgs.length && lastMsg) {
      hisMessages.push({
        ...bsMsgItem,
        category: 'separator',
        message_id: generateUUID(8),
        message: i18next.t('chat.chatEndMessage', { ns: 'flow' }),
        create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
      })
    }
    set({
      historyEnd: res.length < HISTORY_PAGE_SIZE,
      historyPage: res.length ? 1 : 0,
      messages: hisMessages,
      hisMessages,
    })
    return msgs
  },
  async loadMoreHistoryMsg(flowid, appendHistory) {
    if (get().running) return // 会话进行中禁止加载more历史
    if (get().historyEnd) return // 没有更多历史纪录
    const chatId = get().chatId
    const prevMsgs = get().messages
    if (!prevMsgs.length) return
    const nextPage = get().historyPage + 1
    const oldestMessage = prevMsgs.find((msg) => msg.his)
    const oldestMessageId = Number(
      oldestMessage?.message_id ?? oldestMessage?.id ?? 0
    )
    const res = await fetchChatHistory(
      flowid,
      chatId,
      Number.isFinite(oldestMessageId) && oldestMessageId > 0
        ? oldestMessageId
        : undefined,
      HISTORY_PAGE_SIZE
    )
    // 过滤非同一会话消息
    if (res[0]?.chat_id !== currentChatId) {
      return console.warn('loadMoreHistoryMsg chatId not match, ignore')
    }
    const msgs = handleHistoryMsg(res)
    if (msgs.length) {
      set({
        [appendHistory ? 'messages' : 'hisMessages']: [
          ...msgs.reverse(),
          ...prevMsgs,
        ],
        historyPage: nextPage,
        historyEnd: res.length < HISTORY_PAGE_SIZE,
      })
    } else {
      set({ historyEnd: true })
    }
  },
  overWsMsg(data) {
    // 删除所有未结束消息
    if (data.type === 'end_cover' && data.message) {
      console.log('触发安全审计,删除所有未结束消息 :>> ')
      data.category = 'stream_msg'
      data.type = 'over'
      data.message_id = generateUUID(8)
      get().createWsMsg(data)
      setTimeout(() => {
        set((state) => ({ messages: state.messages.filter((msg) => msg.end) }))
      }, 0)
    }
  },
  finishPendingMessagesOnClose() {
    set((state) => ({
      messages: state.messages.map((msg) =>
        msg.is_bot && !msg.end
          ? {
              ...msg,
              end: true,
              create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
            }
          : msg
      ),
    }))
  },
  // stream end old
  updateCurrentMessage(data) {
    const messages = get().messages

    console.log('change updateCurrentMessage')
    const currentMessageIndex = messages.findIndex(
      (msg) => msg.message_id === data.message_id
    )
    const currentMessage = messages[currentMessageIndex]
    if (!currentMessage) return

    const newCurrentMessage = {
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

    messages[currentMessageIndex] = newCurrentMessage
    set((state) => ({ messages: [...messages] }))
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
        historyEnd: true,
        historyPage: 0,
        showGuideQuestion: false,
      })
    }, 0)
  },
  destory() {
    set({
      chatId: '',
      messages: [],
      inputForm: null,
      historyPage: 0,
      guideQuestions: [],
      showGuideQuestion: false,
    })
  },
  setInputForm(form) {
    set({ inputForm: form })
  },

  // // stream end
  // updateCurrentMessage(wsdata, cover = false) {
  //     // console.log( wsdata.chat_id, get().chatId);
  //     // if (wsdata.end) {
  //     //     debugger
  //     // }
  //     console.log('change updateCurrentMessage');
  //     const messages = get().messages
  //     const isRunLog = runLogsTypes.includes(wsdata.category);
  //     // run log类型存在嵌套情况，使用 extra 匹配 currentMessage; 否则取最近
  //     let currentMessageIndex = 0
  //     for (let i = messages.length - 1; i >= 0; i--) {
  //         if (isRunLog && messages[i].extra === wsdata.extra) {
  //             currentMessageIndex = i;
  //             break;
  //         } else if (!isRunLog && !runLogsTypes.includes(messages[i].category)) {
  //             currentMessageIndex = i;
  //             break;
  //         }
  //     }
  //     const currentMessage = messages[currentMessageIndex]

  //     const newCurrentMessage = {
  //         ...currentMessage,
  //         ...wsdata,
  //         id: isRunLog ? wsdata.extra : wsdata.messageId, // 每条消息必唯一
  //         message: isRunLog ? JSON.parse(wsdata.message) : currentMessage.message + wsdata.message,
  //         thought: currentMessage.thought + (wsdata.thought ? `${wsdata.thought}\n` : ''),
  //         files: wsdata.files || [],
  //         category: wsdata.category || '',
  //         source: wsdata.source
  //     }
  //     // 无id补上（如文件解析完成消息，后端无返回messageid）
  //     if (!newCurrentMessage.id) {
  //         newCurrentMessage.id = Math.random() * 1000000
  //         // console.log('msg:', newCurrentMessage);
  //     }

  //     messages[currentMessageIndex] = newCurrentMessage
  //     // 会话特殊处理，兼容后端的缺陷
  //     if (!isRunLog) {
  //         // start - end 之间没有内容删除load
  //         if (newCurrentMessage.end && !(newCurrentMessage.files.length || newCurrentMessage.thought || newCurrentMessage.message)) {
  //             messages.pop()
  //         }
  //         // 无 messageid 删除
  //         // if (newCurrentMessage.end && !newCurrentMessage.id) {
  //         //     messages.pop()
  //         // }
  //         // 删除重复消息
  //         const prevMessage = messages[currentMessageIndex - 1];
  //         if ((prevMessage
  //             && prevMessage.message === newCurrentMessage.message
  //             && prevMessage.thought === newCurrentMessage.thought)
  //             || cover) {
  //             const removedMsg = messages.pop()
  //             // 使用最后一条的信息作为准确信息
  //             Object.keys(prevMessage).forEach((key) => {
  //                 prevMessage[key] = removedMsg[key]
  //             })
  //         }
  //     }
  //     set((state) => ({ messages: [...messages] }))
  // },
  startNewRound(str) {
    get().insetSeparator(str)
    set((state) => ({ showGuideQuestion: true }))
  },
  insetSystemMsg(text) {
    set((state) => ({
      messages: [
        ...state.messages,
        {
          ...bsMsgItem,
          id: Math.random() * 1000000,
          category: 'guide',
          thought: text,
          message: '',
        },
      ],
    }))
  },
  insetBsMsg(text) {
    set((state) => ({
      messages: [
        ...state.messages,
        {
          ...bsMsgItem,
          id: 0,
          category: 'guide',
          thought: '',
          message: text,
        },
      ],
    }))
  },
}))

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
