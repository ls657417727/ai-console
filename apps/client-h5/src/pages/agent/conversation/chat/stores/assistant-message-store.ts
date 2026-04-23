import cloneDeep from 'lodash-es/cloneDeep'
import { create } from 'zustand'
import { formatDate } from '@/lib/utils'
import type { ChatMessagePayload, ChatMessageType } from '../chat-message-types'

const runLogsTypes = ['tool', 'flow', 'knowledge']

type State = {
  running: boolean
  chatId: string
  historyEnd: boolean
  messages: ChatMessageType[]
  hisMessages: ChatMessageType[]
  showGuideQuestion: boolean
}

type Actions = {
  destory: () => void
  createSendMsg: (inputs: Record<string, unknown>, inputKey?: string,files?:any[]) => void
  createWsMsg: (data: Record<string, unknown>) => void
  updateCurrentMessage: (data: Record<string, unknown>, cover?: boolean) => void
  updateCurrentMessageId: (messageId: string | number) => void
  changeChatId: (chatId: string) => void
  startNewRound: (str: string) => void
  insetSeparator: (text: string) => void
  insetSystemMsg: (text: string) => void
  insetBsMsg: (text: string) => void
  setShowGuideQuestion: (text: boolean) => void
  clearMsgs: () => void
}

const parseMessageChunk = (
  message: unknown
): { text: string; reasoning: string } => {
  if (typeof message === 'string') return { text: message, reasoning: '' }
  if (message && typeof message === 'object') {
    const payload = message as {
      msg?: string
      content?: string
      output?: string
      reasoning_content?: string
    }
    const text =
      (typeof payload.content === 'string' && payload.content) ||
      (typeof payload.msg === 'string' && payload.msg) ||
      (typeof payload.output === 'string' && payload.output) ||
      ''
    const reasoning =
      typeof payload.reasoning_content === 'string'
        ? payload.reasoning_content
        : ''
    return { text, reasoning }
  }
  return { text: '', reasoning: '' }
}

const normalizeMessage = (message: unknown): ChatMessageType['message'] => {
  if (typeof message === 'string') return message
  if (message && typeof message === 'object') {
    return message as ChatMessagePayload
  }
  return ''
}

const normalizeFiles = (value: unknown): ChatMessageType['files'] => {
  if (Array.isArray(value)) return value
  if (typeof value === 'string') return value
  return []
}

const mergeStreamText = (prev: string, next: string): string => {
  const previous = prev || ''
  const incoming = next || ''
  if (!incoming) return previous
  if (!previous) return incoming
  if (incoming.startsWith(previous)) return incoming
  if (previous.endsWith(incoming)) return previous
  return `${previous}${incoming}`
}

const mergeStreamSnapshot = (prev: string, next: string): string => {
  const previous = prev || ''
  const incoming = next || ''
  if (!incoming) return previous
  if (!previous) return incoming
  if (incoming === previous) return previous
  if (incoming.startsWith(previous) || incoming.includes(previous)) return incoming
  if (previous.startsWith(incoming) || previous.includes(incoming)) {
    return previous
  }
  return incoming
}

const createBaseMessage = (
  overrides: Partial<ChatMessageType> & {
    message?: ChatMessageType['message']
  } = {}
): ChatMessageType => ({
  id: Math.random() * 1000000,
  isSend: false,
  message: '',
  chatKey: '',
  thought: '',
  category: '',
  files: [],
  user_name: '',
  ...overrides,
  end: typeof overrides.end === 'boolean' ? overrides.end : true,
})

export const useAssistantMessageStore = create<State & Actions>((set, get) => ({
  running: false,
  chatId: '',
  messages: [],
  hisMessages: [],
  historyEnd: false,
  showGuideQuestion: false,
  setShowGuideQuestion(bln) {
    set({ showGuideQuestion: bln })
  },
  clearMsgs() {
    setTimeout(() => {
      set({ hisMessages: [], messages: [], historyEnd: true })
    }, 0)
  },
  destory() {
    set({ chatId: '', messages: [], hisMessages: [] })
  },
  createSendMsg(inputs, inputKey,files = []) {
    set((state) => ({
      messages: [
        ...state.messages,
        createBaseMessage({
          isSend: true,
          message: inputs,
          chatKey: inputKey,
          thought: '',
          category: '',
          files: files,
          end: false,
          user_name: '',
          create_time: formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
        }),
      ],
    }))
  },
  createWsMsg(data) {
    set((state) => {
      const newChat = cloneDeep(state.messages)
      const payload = data as {
        category?: string
        message?: unknown
        intermediate_steps?: string
        extra?: string
      }
      let message: ChatMessageType['message'] = ''
      if (runLogsTypes.includes(payload.category || '')) {
        if (typeof payload.message === 'string') {
          try {
            message = normalizeMessage(JSON.parse(payload.message))
          } catch {
            message = String(payload.message ?? '')
          }
        } else {
          message = normalizeMessage(payload.message ?? '')
        }
      } else {
        message = normalizeMessage(payload.message ?? '')
      }

      newChat.push({
        ...createBaseMessage({
          isSend: false,
          message,
          chatKey: '',
          thought: payload.intermediate_steps || '',
          category: payload.category || '',
          files: [],
          end: false,
          user_name: '',
          extra: payload.extra,
          reasoning_log: '',
        }),
      })
      return { messages: newChat }
    })
  },
  updateCurrentMessageId() {
    // const messages = get().messages
    // let currentMessageIndex = -1

    // for (let i = messages.length - 1; i >= 0; i -= 1) {
    //   if (messages[i].isSend) break
    //   if (!runLogsTypes.includes(messages[i].category || '')) {
    //     currentMessageIndex = i
    //     break
    //   }
    // }

    // if (currentMessageIndex === -1) return

    // const currentMessage = messages[currentMessageIndex]
    // messages[currentMessageIndex] = {
    //   ...currentMessage,
    //   message_id: messageId,
    // }

    // // set({ messages: [...messages] })
  },
  updateCurrentMessage(wsdata, cover = false) {
    const messages = get().messages
    const data = wsdata as {
      category?: string
      type?: string
      message?: unknown
      thought?: string
      files?: unknown
      extra?: string
      messageId?: string | number
      message_id?: string | number | null
      source?: number
    }

    const isRunLog = runLogsTypes.includes(data.category || '')
    let currentMessageIndex = -1


    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].isSend) break
      if (isRunLog) {
        if (messages[i].extra === data.extra) {
          currentMessageIndex = i
          break
        }
      } else if (!runLogsTypes.includes(messages[i].category || '')) {
        currentMessageIndex = i
        break
      }
    }
    if (currentMessageIndex === -1) {
      if (!isRunLog) {
        messages.push({
          ...createBaseMessage({
            isSend: false,
            message: '',
            chatKey: '',
            thought: '',
            category: data.category || '',
            files: [],
            end: false,
            user_name: '',
            extra: data.extra,
            reasoning_log: '',
          }),
        })
        currentMessageIndex = messages.length - 1
      } else {
        return
      }
    }

    const currentMessage = messages[currentMessageIndex]
    let message: ChatMessageType['message'] = ''
    let reasoning_log = currentMessage.reasoning_log || ''

    if (isRunLog) {
      message = normalizeMessage(data.message)
    } else {
      const chunk = parseMessageChunk(data.message)
      const currentText =
        typeof currentMessage.message === 'string' ? currentMessage.message : ''
      message = mergeStreamText(currentText, chunk.text)
      reasoning_log = mergeStreamText(reasoning_log, chunk.reasoning)
    }

    if (data.type === 'end_cover' && currentMessage.category === 'tool') {
      messages.forEach((msg) => {
        msg.end = true
      })
      cover = false
    }
    const newCurrentMessage: ChatMessageType = {
      ...currentMessage,
      ...data,
      id: currentMessage.id || (isRunLog ? data.extra : data.messageId),
      message,
      reasoning_log,
      thought: mergeStreamSnapshot(currentMessage.thought || '', data.thought || ''),
      // thought: currentMessage.thought+(data.thought || ''),
      files: normalizeFiles(data.files),
      category: data.category || '',
      source: data.source,
      end:
        typeof (data as { end?: unknown }).end === 'boolean'
          ? (data as { end: boolean }).end
          : currentMessage.end,
    }

    if (!newCurrentMessage.id) {
      newCurrentMessage.id = Math.random() * 1000000
    }

    messages[currentMessageIndex] = newCurrentMessage

    if (!isRunLog) {
      const hasFiles = Array.isArray(newCurrentMessage.files)
        ? newCurrentMessage.files.length > 0
        : Boolean(newCurrentMessage.files)
      if (
        newCurrentMessage.end &&
        !(hasFiles || newCurrentMessage.thought || newCurrentMessage.message)
      ) {
        messages.pop()
      }
      const prevMessage = messages[currentMessageIndex - 1]
      const canMergePrev = Boolean(prevMessage && !prevMessage.isSend)
      if (data.type === 'end_cover' && canMergePrev) {
        cover = true
      }
      if (canMergePrev && prevMessage) {
        const prevMsgText =
          typeof prevMessage.message === 'string' ? prevMessage.message : ''
        const currMsgText =
          typeof newCurrentMessage.message === 'string'
            ? newCurrentMessage.message
            : ''
        if (
          (prevMsgText === currMsgText &&
            prevMessage.thought === newCurrentMessage.thought) ||
          cover
        ) {
          const removed = messages.pop()
          if (removed) {
            Object.keys(prevMessage).forEach((key) => {
              // @ts-expect-error dynamic key copy
              prevMessage[key] = removed[key]
            })
          }
        }
      }
    }

    set({ messages: [...messages] })
  },
  changeChatId(chatId) {
    set({ chatId })
  },
  startNewRound(str) {
    get().insetSeparator(str)
    set({ showGuideQuestion: true })
  },
  insetSeparator(text) {
    set((state) => ({
      messages: [
        ...state.messages,
        createBaseMessage({
          id: Math.random() * 1000000,
          category: 'divider',
          message: text,
        }),
      ],
    }))
  },
  insetSystemMsg(text) {
    set((state) => ({
      messages: [
        ...state.messages,
        createBaseMessage({
          id: Math.random() * 1000000,
          category: 'guide',
          thought: text,
        }),
      ],
    }))
  },
  insetBsMsg(text) {
    set((state) => ({
      messages: [
        ...state.messages,
        createBaseMessage({
          id: 0,
          category: 'guide',
          thought: '',
          message: text,
        }),
      ],
    }))
  },
}))
