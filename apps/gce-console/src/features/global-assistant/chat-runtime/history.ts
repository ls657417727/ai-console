import { type ChatMessageOut } from '@/servers'
import { extractChartFromEvent } from '@/components/chat-chart'
import { generateUUID } from '@/lib/flowCompatible'
import type { ChatMessageFile } from '@/features/space/build/flow/FlowChat/chat-type'
import { HIDDEN_RUN_LOG_CATEGORIES, RUN_LOG_CATEGORIES } from '../constants'
import { extractHistoryDisplayText, parseMessageChunk } from './message-parser'
import type {
  GlobalAssistantMessage,
  ChatRole,
  HistoryTimeRange,
} from './types'

/**
 * 历史会话相关能力：
 * - 历史 payload 规范化；
 * - 历史消息映射；
 * - 时间范围提取与格式化。
 */

export const HISTORY_PAGE_SIZE = 30

export const createMessageId = (prefix: string) =>
  `${prefix}_${generateUUID(12)}`
export const createChatId = () => generateUUID(32)

const HISTORY_TIME_KEYS = [
  'createTime',
  'create_time',
  'createdAt',
  'created_at',
  'sendTime',
  'send_time',
  'messageTime',
  'message_time',
  'time',
  'timestamp',
] as const

const normalizeTimestamp = (value: number): number | null => {
  if (!Number.isFinite(value) || value <= 0) return null
  if (value < 1e11) return Math.round(value * 1000)
  if (value > 1e14) return Math.round(value / 1000)
  return Math.round(value)
}

const parseTimestamp = (value: unknown): number | null => {
  if (typeof value === 'number') {
    return normalizeTimestamp(value)
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      const numeric = Number(trimmed)
      return normalizeTimestamp(numeric)
    }
    const parsed = Date.parse(trimmed)
    return Number.isNaN(parsed) ? null : parsed
  }
  return null
}

const extractHistoryTimestampFromObject = (
  value: Record<string, unknown>
): number | null => {
  for (const key of HISTORY_TIME_KEYS) {
    const timestamp = parseTimestamp(value[key])
    if (timestamp !== null) return timestamp
  }
  return null
}

const extractHistoryTimestamp = (row: ChatMessageOut): number | null => {
  const record = row as unknown as Record<string, unknown>
  const direct = extractHistoryTimestampFromObject(record)
  if (direct !== null) return direct

  for (const key of ['extra', 'message']) {
    const raw = record[key]
    if (typeof raw !== 'string') continue
    const trimmed = raw.trim()
    if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) continue
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const nested = extractHistoryTimestampFromObject(
          parsed as Record<string, unknown>
        )
        if (nested !== null) return nested
      }
    } catch {
      continue
    }
  }

  return null
}

export const collectHistoryTimeRange = (
  rows: ChatMessageOut[]
): HistoryTimeRange | null => {
  let start: number | null = null
  let end: number | null = null

  for (const row of rows) {
    const timestamp = extractHistoryTimestamp(row)
    if (timestamp === null) continue
    start = start === null ? timestamp : Math.min(start, timestamp)
    end = end === null ? timestamp : Math.max(end, timestamp)
  }

  if (start === null || end === null) return null
  return { start, end }
}

export const mergeHistoryTimeRange = (
  current: HistoryTimeRange | null,
  incomingRows: ChatMessageOut[]
): HistoryTimeRange | null => {
  const incoming = collectHistoryTimeRange(incomingRows)
  if (!incoming) return current
  if (!current) return incoming
  return {
    start: Math.min(current.start, incoming.start),
    end: Math.max(current.end, incoming.end),
  }
}

export const formatHistoryTimestamp = (timestamp: number): string => {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return ''
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  const second = `${date.getSeconds()}`.padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

export const normalizeChatHistory = (payload: unknown): ChatMessageOut[] => {
  if (Array.isArray(payload)) {
    return payload as ChatMessageOut[]
  }

  if (payload && typeof payload === 'object') {
    const data = payload as {
      list?: unknown
      data?: unknown
      records?: unknown
      content?: unknown
    }

    if (Array.isArray(data.content)) {
      return data.content as ChatMessageOut[]
    }
    if (Array.isArray(data.list)) {
      return data.list as ChatMessageOut[]
    }
    if (Array.isArray(data.data)) {
      return data.data as ChatMessageOut[]
    }
    if (Array.isArray(data.records)) {
      return data.records as ChatMessageOut[]
    }

    if (data.data && typeof data.data === 'object') {
      const inner = data.data as {
        content?: unknown
        list?: unknown
        records?: unknown
      }
      if (Array.isArray(inner.content)) {
        return inner.content as ChatMessageOut[]
      }
      if (Array.isArray(inner.list)) {
        return inner.list as ChatMessageOut[]
      }
      if (Array.isArray(inner.records)) {
        return inner.records as ChatMessageOut[]
      }
    }
  }

  return []
}

const parseHistoryFiles = (raw?: string): ChatMessageFile[] => {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ChatMessageFile[]) : []
  } catch {
    return []
  }
}

export const mapHistoryMessages = (
  rows: ChatMessageOut[]
): GlobalAssistantMessage[] => {
  const messages = rows
    .map<GlobalAssistantMessage | null>((item, index) => {
      const rawMessage = item.message || ''
      let parsedPayload: unknown = rawMessage
      if (typeof rawMessage === 'string') {
        const trimmed = rawMessage.trim()
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          try {
            parsedPayload = JSON.parse(trimmed)
          } catch {
            parsedPayload = rawMessage
          }
        }
      }

      const category = item.category || (item.isBot ? 'answer' : 'input')
      if (HIDDEN_RUN_LOG_CATEGORIES.has(category)) return null
      const role: ChatRole = RUN_LOG_CATEGORIES.has(category)
        ? 'system'
        : item.isBot
          ? 'assistant'
          : 'user'
      const { text, reasoning } = parseMessageChunk(parsedPayload)
      const parsedMessageId = Number(item.id)
      const messageId = Number.isFinite(parsedMessageId)
        ? parsedMessageId
        : undefined
      const structuredText = extractHistoryDisplayText(parsedPayload, role)
      const normalizedText =
        text ||
        structuredText ||
        (typeof rawMessage === 'string' ? rawMessage : '')
      const thought = item.intermediateSteps || ''
      const files = parseHistoryFiles(item.files)
      const chart = extractChartFromEvent(item as unknown)

      return {
        id: messageId ? `history_${messageId}` : createMessageId(role),
        role,
        text: normalizedText,
        category,
        thought,
        reasoning,
        files,
        chart,
        end: true,
        createdAt: messageId ?? Date.now() + index,
        messageId,
      }
    })
    .filter((item): item is GlobalAssistantMessage => {
      if (!item) return false
      return (
        Boolean(item.text.trim()) ||
        Boolean(item.reasoning?.trim()) ||
        Boolean(item.thought?.trim()) ||
        Boolean(item.files?.length) ||
        Boolean(item.chart)
      )
    })

  messages.sort((a, b) => {
    if (typeof a.messageId === 'number' && typeof b.messageId === 'number') {
      return a.messageId - b.messageId
    }
    return a.createdAt - b.createdAt
  })

  return messages
}
