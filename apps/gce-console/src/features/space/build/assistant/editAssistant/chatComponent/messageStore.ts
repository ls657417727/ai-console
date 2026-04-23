import cloneDeep from 'lodash-es/cloneDeep'
import { create } from 'zustand'
import { extractChartFromEvent, type ChatChartPayload } from '@/components/chat-chart'
import { formatDate } from '@/lib/utils'
import {
  type ChatSearchResultItem,
  type ChatMessagePayload,
  type ChatMessageType,
} from '@/features/space/build/flow/FlowChat/chat-type'

const runLogsTypes = ['tool', 'flow', 'knowledge']
const systemMessageTypes = ['divider', 'separator', 'guide']

type State = {
  running: boolean
  chatId: string
  historyEnd: boolean
  awaitingReply: boolean
  messages: ChatMessageType[]
  hisMessages: ChatMessageType[]
  showGuideQuestion: boolean
}

type Actions = {
  destory: () => void
  createSendMsg: (
    inputs: Record<string, unknown>,
    inputKey?: string,
    files?: ChatMessageType['files']
  ) => void
  createWsMsg: (data: Record<string, unknown>) => void
  updateCurrentMessage: (data: Record<string, unknown>, cover?: boolean) => void
  changeChatId: (chatId: string) => void
  startNewRound: (str: string) => void
  insetSeparator: (text: string) => void
  insetSystemMsg: (text: string) => void
  insetBsMsg: (text: string) => void
  setShowGuideQuestion: (text: boolean) => void
  finishPendingMessagesOnClose: () => void
  clearMsgs: () => void
}

type ParsedMessageChunk = {
  text: string
  reasoning: string
  searchResults: ChatSearchResultItem[]
}

const parseStructuredStringMessage = (
  message: string
): ParsedMessageChunk => {
  let text = message
  let reasoning = ''
  let searchResults: ChatSearchResultItem[] = []
  let hasStructuredBlock = false
  let parseFailed = false

  text = text.replace(/:::thinking\s*([\s\S]*?)\s*:::/gi, (_, block: string) => {
    hasStructuredBlock = true
    reasoning = `${reasoning}${block}`
    return ''
  })

  text = text.replace(/:::web\s*([\s\S]*?)\s*:::/gi, (_, block: string) => {
    hasStructuredBlock = true
    const trimmed = block.trim()
    if (!trimmed) return ''
    try {
      const parsed = JSON.parse(trimmed) as unknown
      if (Array.isArray(parsed)) {
        searchResults = parsed as ChatSearchResultItem[]
      } else {
        parseFailed = true
      }
    } catch {
      parseFailed = true
    }
    return ''
  })

  if (parseFailed || !hasStructuredBlock) {
    return { text: message, reasoning: '', searchResults: [] }
  }

  return {
    text: text.trim(),
    reasoning,
    searchResults,
  }
}

const parseMessageChunk = (
  message: unknown
): ParsedMessageChunk => {
  if (typeof message === 'string') {
    return parseStructuredStringMessage(message)
  }
  if (message && typeof message === 'object') {
    const payload = message as {
      msg?: string
      content?: string | unknown[]
      output?: string
      reasoning_content?: string
    }
    let text =
      (typeof payload.content === 'string' && payload.content) ||
      (typeof payload.msg === 'string' && payload.msg) ||
      (typeof payload.output === 'string' && payload.output) ||
      ''
    let reasoning =
      typeof payload.reasoning_content === 'string'
        ? payload.reasoning_content
        : ''
    let searchResults: ChatSearchResultItem[] = []

    if (Array.isArray(payload.content)) {
      payload.content.forEach((item) => {
        if (!item || typeof item !== 'object') return
        const contentItem = item as {
          type?: unknown
          think?: unknown
          search_result?: unknown
          text?: unknown
          content?: unknown
          msg?: unknown
          output?: unknown
        }
        if (contentItem.type === 'think' && typeof contentItem.think === 'string') {
          reasoning = `${reasoning}${contentItem.think}`
        }
        if (
          contentItem.type === 'search_result' &&
          Array.isArray(contentItem.search_result)
        ) {
          searchResults = contentItem.search_result as ChatSearchResultItem[]
        }
        const candidate =
          (typeof contentItem.text === 'string' && contentItem.text) ||
          (typeof contentItem.content === 'string' && contentItem.content) ||
          (typeof contentItem.msg === 'string' && contentItem.msg) ||
          (typeof contentItem.output === 'string' && contentItem.output) ||
          ''
        if (candidate) {
          text = `${text}${candidate}`
        }
      })
    }

    return { text, reasoning, searchResults }
  }
  return { text: '', reasoning: '', searchResults: [] }
}

const normalizeMessage = (message: unknown): ChatMessageType['message'] => {
  if (typeof message === 'string') return message
  if (message && typeof message === 'object') {
    return message as ChatMessagePayload
  }
  return ''
}

const normalizeRunLogMessage = (message: unknown): ChatMessageType['message'] => {
  if (typeof message === 'string') {
    const trimmed = message.trim()
    if (!trimmed) return ''
    try {
      return JSON.parse(trimmed) as ChatMessagePayload
    } catch {
      return message
    }
  }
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

const normalizeChart = (value: unknown): ChatChartPayload | null => {
  if (!value) return null
  if (typeof value === 'string') {
    const normalized = value.trim()
    if (!normalized) return null
    try {
      const parsed = JSON.parse(normalized) as unknown
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as ChatChartPayload)
        : null
    } catch {
      return null
    }
  }
  return typeof value === 'object' && !Array.isArray(value)
    ? (value as ChatChartPayload)
    : null
}

type IncomingMessageMeta = {
  category?: ChatMessageType['category']
  type?: string
}

const extractRunLogKey = (value: unknown): string => {
  if (!value) return ''
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'object') {
    const payload = value as { run_id?: unknown; runId?: unknown }
    if (typeof payload.run_id === 'string') return payload.run_id.trim()
    if (typeof payload.runId === 'string') return payload.runId.trim()
  }
  return ''
}

const hasVisibleMessageText = (message: ChatMessageType['message']): boolean => {
  if (typeof message === 'string') return message.trim().length > 0
  if (!message || typeof message !== 'object') return false

  const payload = message as Record<string, unknown>
  const directTextCandidates = [payload.msg, payload.content, payload.output]
  if (directTextCandidates.some((item) => typeof item === 'string' && item.trim())) {
    return true
  }

  if (Array.isArray(payload.content)) {
    return payload.content.some((contentItem) => {
      if (!contentItem || typeof contentItem !== 'object') return false
      const data = contentItem as Record<string, unknown>
      return [data.text, data.content, data.msg, data.output].some(
        (item) => typeof item === 'string' && item.trim()
      )
    })
  }

  return false
}

const hasVisibleFiles = (files: ChatMessageType['files']): boolean => {
  if (Array.isArray(files)) return files.length > 0
  if (typeof files === 'string') return files.trim().length > 0
  return false
}

const hasVisibleAssistantContent = (message: ChatMessageType): boolean => {
  if (message.category === 'processing') return false
  if (!message.isSend && message.end === false) return true
  if (runLogsTypes.includes(message.category || '')) return true
  if (systemMessageTypes.includes(message.category || '')) return true
  if (hasVisibleMessageText(message.message)) return true
  if (hasVisibleFiles(message.files)) return true
  if (Boolean(message.chart)) return true
  if ((message.reasoning_log || '').trim()) return true
  if ((message.search_results?.length ?? 0) > 0) return true
  return false
}

const hasVisiblePendingAssistantMessage = (messages: ChatMessageType[]): boolean =>
  messages.some(
    (item) =>
      !item.isSend &&
      item.end === false &&
      item.category !== 'processing' &&
      !systemMessageTypes.includes(item.category || '')
  )

export const shouldPreserveAnswerCategory = (
  currentMessage: Pick<ChatMessageType, 'category'>,
  incomingMessage: IncomingMessageMeta
): boolean =>
  ['answer', 'reasoning_answer'].includes(currentMessage.category || '') &&
  incomingMessage.type === 'close' &&
  (() => {
    const normalizedCategory = (incomingMessage.category || '').trim().toLowerCase()
    return !normalizedCategory || normalizedCategory === 'processing'
  })()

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

export const useMessageStore = create<State & Actions>((set, get) => ({
  running: false,
  chatId: '',
  messages: [],
  hisMessages: [],
  historyEnd: false,
  awaitingReply: false,
  showGuideQuestion: false,
  setShowGuideQuestion(bln) {
    set({ showGuideQuestion: bln })
  },
  clearMsgs() {
    setTimeout(() => {
      set({ hisMessages: [], messages: [], historyEnd: true, awaitingReply: false })
    }, 0)
  },
  destory() {
    set({ chatId: '', messages: [], hisMessages: [], awaitingReply: false })
  },
  createSendMsg(inputs, inputKey, files) {
    set((state) => ({
      awaitingReply: true,
      messages: [
        ...state.messages,
        createBaseMessage({
          isSend: true,
          message: inputs,
          chatKey: inputKey,
          thought: '',
          category: '',
          files: normalizeFiles(files),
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
        extra?: string | Record<string, unknown>
        message_id?: string | number | null
      }
      let message: ChatMessageType['message'] = ''
      if (runLogsTypes.includes(payload.category || '')) {
        message = normalizeRunLogMessage(payload.message ?? '')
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
          chart: extractChartFromEvent(payload) ?? normalizeChart((payload as { chart?: unknown }).chart),
          end: false,
          user_name: '',
          extra: payload.extra,
          message_id: payload.message_id,
          reasoning_log: '',
          search_results: [],
        }),
      })
      const hasPendingVisibleMessage = hasVisiblePendingAssistantMessage(newChat)
      const nextAwaitingReply = hasPendingVisibleMessage
        ? false
        : payload.category === 'processing'
          ? true
          : state.awaitingReply

      return {
        messages: newChat,
        awaitingReply: nextAwaitingReply,
      }
    })
  },
  updateCurrentMessage(wsdata, cover = false) {
    const messages = get().messages
    const data = wsdata as {
      category?: string
      type?: string
      message?: unknown
      thought?: string
      files?: unknown
      chart?: unknown
      extra?: string | Record<string, unknown>
      messageId?: string | number
      message_id?: string | number | null
      source?: number
    }

    const isRunLog = runLogsTypes.includes(data.category || '')
    let currentMessageIndex = -1
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].isSend) break
      if (isRunLog) {
        const msg = messages[i]
        const dataRunLogKey = extractRunLogKey(data.extra)
        const msgRunLogKey = extractRunLogKey(msg.extra)
        const hasRunLogKey = Boolean(dataRunLogKey)
        const hasMessageId =
          data.message_id !== undefined && data.message_id !== null && String(data.message_id).trim() !== ''

        if (hasRunLogKey && msgRunLogKey === dataRunLogKey) {
          currentMessageIndex = i
          break
        }
        if (hasMessageId && String(msg.message_id ?? '') === String(data.message_id)) {
          currentMessageIndex = i
          break
        }
        if (!hasRunLogKey && !hasMessageId && !msg.end && runLogsTypes.includes(msg.category || '')) {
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
            search_results: [],
          }),
        })
        currentMessageIndex = messages.length - 1
      } else {
        return
      }
    }

    const currentMessage = messages[currentMessageIndex]
    const runLogKey = extractRunLogKey(data.extra)
    let message: ChatMessageType['message'] = ''
    let reasoning_log = currentMessage.reasoning_log || ''
    let search_results = currentMessage.search_results || []

    if (isRunLog) {
      message = normalizeRunLogMessage(data.message)
    } else {
      const chunk = parseMessageChunk(data.message)
      const currentText =
        typeof currentMessage.message === 'string' ? currentMessage.message : ''
      message = `${currentText}${chunk.text}`
      reasoning_log = `${reasoning_log}${chunk.reasoning}`
      search_results = chunk.searchResults.length > 0
        ? chunk.searchResults
        : (currentMessage.search_results || [])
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
      id: currentMessage.id || (isRunLog ? runLogKey || data.message_id || data.messageId : data.messageId),
      message_id: data.message_id ?? currentMessage.message_id,
      message,
      reasoning_log,
      search_results,
      thought: `${currentMessage.thought || ''}${data.thought ? `${data.thought}\n` : ''}`,
      files: normalizeFiles(data.files),
      chart: extractChartFromEvent(data) ?? normalizeChart(data.chart) ?? currentMessage.chart ?? null,
      category: shouldPreserveAnswerCategory(currentMessage, data)
        ? currentMessage.category
        : (data.category || ''),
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
      const prevMessage = messages[currentMessageIndex - 1]
      const canMergePrev = Boolean(
        prevMessage &&
        !prevMessage.isSend &&
        !runLogsTypes.includes(prevMessage.category || '')
      )
      const isEndCover = data.type === 'end_cover'
      const prevMessageText = prevMessage
        ? parseMessageChunk(prevMessage.message).text.trim()
        : ''
      const prevHasFiles = prevMessage
        ? Array.isArray(prevMessage.files)
          ? prevMessage.files.length > 0
          : Boolean(prevMessage.files)
        : false
      const prevHasReasoning = prevMessage
        ? Boolean((prevMessage.reasoning_log || '').trim())
        : false
      const prevHasSearchResults = prevMessage
        ? Array.isArray(prevMessage.search_results)
          ? prevMessage.search_results.length > 0
          : false
        : false
      const prevHasVisibleContent = Boolean(
        prevMessageText ||
          prevHasFiles ||
          prevHasReasoning ||
          prevHasSearchResults ||
          prevMessage?.chart
      )

      if (isEndCover && canMergePrev && prevMessage && !prevHasVisibleContent) {
        const prevMsgText =
          typeof prevMessage.message === 'string' ? prevMessage.message : ''
        const currMsgText =
          typeof newCurrentMessage.message === 'string'
            ? newCurrentMessage.message
            : ''
        if (!prevMsgText && currMsgText) {
          prevMessage.message = currMsgText
        }

        if (!prevMessage.reasoning_log && newCurrentMessage.reasoning_log) {
          prevMessage.reasoning_log = newCurrentMessage.reasoning_log
        }

        const prevSearchResultsExists = Array.isArray(prevMessage.search_results)
          && prevMessage.search_results.length > 0
        const currHasSearchResults = Array.isArray(newCurrentMessage.search_results)
          && newCurrentMessage.search_results.length > 0
        if (!prevSearchResultsExists && currHasSearchResults) {
          prevMessage.search_results = newCurrentMessage.search_results
        }

        if (!prevMessage.thought && newCurrentMessage.thought) {
          prevMessage.thought = newCurrentMessage.thought
        }

        const prevFiles = normalizeFiles(prevMessage.files)
        const currFiles = normalizeFiles(newCurrentMessage.files)
        const prevHasFiles = Array.isArray(prevFiles) ? prevFiles.length > 0 : Boolean(prevFiles)
        const currHasFiles = Array.isArray(currFiles) ? currFiles.length > 0 : Boolean(currFiles)
        if (!prevHasFiles && currHasFiles) {
          prevMessage.files = currFiles
        }
        if (!prevMessage.chart && newCurrentMessage.chart) {
          prevMessage.chart = newCurrentMessage.chart
        }

        prevMessage.end = true
        if (!prevMessage.message_id && newCurrentMessage.message_id) {
          prevMessage.message_id = newCurrentMessage.message_id
        }
        if (!prevMessage.id && newCurrentMessage.id) {
          prevMessage.id = newCurrentMessage.id
        }
        if (
          typeof prevMessage.source === 'undefined'
          && typeof newCurrentMessage.source !== 'undefined'
        ) {
          prevMessage.source = newCurrentMessage.source
        }
        if (!prevMessage.category && newCurrentMessage.category) {
          prevMessage.category = newCurrentMessage.category
        }

        messages.pop()
      } else {
        const hasFiles = Array.isArray(newCurrentMessage.files)
          ? newCurrentMessage.files.length > 0
          : Boolean(newCurrentMessage.files)
        // Don't pop messages - let the buildPreviewMessages handle filtering empty messages
        // This prevents processing messages from being incorrectly removed during streaming

        const latestPrevMessage = messages[currentMessageIndex - 1]
        const canDedupePrev = Boolean(
          latestPrevMessage &&
          !latestPrevMessage.isSend &&
          !runLogsTypes.includes(latestPrevMessage.category || '')
        )
        if (canDedupePrev && latestPrevMessage) {
          const prevMsgText =
            typeof latestPrevMessage.message === 'string' ? latestPrevMessage.message : ''
          const currMsgText =
            typeof newCurrentMessage.message === 'string'
              ? newCurrentMessage.message
              : ''
          const prevReasoning = latestPrevMessage.reasoning_log || ''
          const currReasoning = newCurrentMessage.reasoning_log || ''
          const prevSearchResults = JSON.stringify(latestPrevMessage.search_results || [])
          const currSearchResults = JSON.stringify(newCurrentMessage.search_results || [])
          const prevChart = JSON.stringify(latestPrevMessage.chart || null)
          const currChart = JSON.stringify(newCurrentMessage.chart || null)
          if (
            prevMsgText === currMsgText &&
            latestPrevMessage.thought === newCurrentMessage.thought &&
            prevReasoning === currReasoning &&
            prevSearchResults === currSearchResults &&
            prevChart === currChart
          ) {
            const removed = messages.pop()
            if (removed) {
              Object.keys(latestPrevMessage).forEach((key) => {
                // @ts-expect-error dynamic copy
                latestPrevMessage[key] = removed[key]
              })
            }
          }
        }
      }
    }

    const nextAwaitingReply =
      hasVisiblePendingAssistantMessage(messages)
        ? false
        : !hasVisibleAssistantContent(newCurrentMessage)

    set({ messages: [...messages], awaitingReply: nextAwaitingReply })
  },
  finishPendingMessagesOnClose() {
    set((state) => ({
      awaitingReply: false,
      messages: state.messages.map((msg) => (
        msg.isSend || msg.end
          ? msg
          : {
            ...msg,
            end: true,
            create_time: msg.create_time || formatDate(new Date(), 'yyyy-MM-ddTHH:mm:ss'),
          }
      )),
    }))
  },
  changeChatId(chatId) {
    set({ chatId, awaitingReply: false })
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
