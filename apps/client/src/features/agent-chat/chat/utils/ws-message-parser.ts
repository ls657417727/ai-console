import type { ChatMessagePayload } from '../chat-message-types'

type MessageParts = {
  text: string
  reasoning: string
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const pickString = (value: unknown, keys: string[]): string | undefined => {
  if (!isRecord(value)) return undefined
  for (const key of keys) {
    const target = value[key]
    if (typeof target === 'string' && target.trim()) {
      return target
    }
  }
  return undefined
}

const tryParseJson = (value: string): unknown => {
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

const normalizeToArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = tryParseJson(value)
    return Array.isArray(parsed) ? parsed : []
  }
  return []
}

const stripOuterCodeFence = (content: string) => {
  const trimmed = content.trim()
  const match = trimmed.match(/^```[^\n]*\n([\s\S]*?)\n```$/)
  return match ? (match[1] || '').trim() : content
}

const stripWebBlocks = (content: string) =>
  content.replace(/:::web\s*\n?[\s\S]*?\n?:::\s*/g, '').trim()

const parseThinkingBlocks = (content: string): MessageParts => {
  const reasoningChunks: string[] = []
  const answerText = content
    .replace(/:::thinking\s*\n?([\s\S]*?)\n?:::\s*/g, (_, thinking: string) => {
      const normalized = (thinking || '').trim()
      if (normalized) reasoningChunks.push(normalized)
      return ''
    })
    .trim()

  return {
    text: answerText,
    reasoning: reasoningChunks.join('\n').trim(),
  }
}

const parseStructuredContent = (value: unknown): MessageParts => {
  const list = normalizeToArray(value)
  if (!list.length) return { text: '', reasoning: '' }

  const textChunks: string[] = []
  const reasoningChunks: string[] = []

  for (const item of list) {
    if (!isRecord(item)) continue
    const itemType = pickString(item, ['type', 'category'])?.toLowerCase()
    const thinkText = item?.think ? item?.think+'' : ''
    const text = pickString(item, [
      'text',
      'message',
      'content',
      'msg',
      'output',
      'answer',
    ])
    
    const chunk = thinkText || text
    if (!chunk) continue

    if (itemType === 'think' || thinkText) {
      reasoningChunks.push(chunk)
      continue
    }

    if (itemType === 'search_result') continue
    textChunks.push(chunk)
  }

  return {
    text: textChunks.join(''),
    reasoning: reasoningChunks.join(''),
  }
}

const parseStringMessage = (value: string, depth: number): MessageParts => {
  const raw = value || ''
  if (!raw.trim()) return { text: '', reasoning: '' }
  if (depth < 2) {
    const parsed = tryParseJson(raw)
    if (parsed !== raw) {
      return parseMessageParts(parsed, depth + 1)
    }
  }

  const withoutFence = stripOuterCodeFence(raw)
  
  return parseThinkingBlocks(withoutFence)
}

const mergeParts = (parts: MessageParts[]): MessageParts => ({
  text: parts
    .map((item) => item.text)
    .join(''),
  reasoning: parts
    .map((item) => item.reasoning).join('')
})

export const parseMessageParts = (value: unknown, depth = 0): MessageParts => {
  if (typeof value === 'string') {
    return parseStringMessage(value, depth)
  }

  if (Array.isArray(value)) {
    return parseStructuredContent(value)
  }

  if (!isRecord(value)) return { text: '', reasoning: '' }

  const structured = parseStructuredContent(value.content)
  const directText = pickString(value, [
    'msg',
    'text',
    'content',
    'message',
    'output',
    'answer',
  ])
  const directReasoning = pickString(value, [
    'reasoning_content',
    'reasoning',
    'intermediate_steps',
    'think',
  ])

  const nestedParts: MessageParts[] = []
  if (depth < 2) {
    if (value.message && value.message !== value) {
      nestedParts.push(parseMessageParts(value.message, depth + 1))
    }
    if (value.data && value.data !== value) {
      nestedParts.push(parseMessageParts(value.data, depth + 1))
    }
  }

  return mergeParts([
    directText ? parseStringMessage(directText, depth) : { text: '', reasoning: '' },
    directReasoning ? { text: '', reasoning: directReasoning } : { text: '', reasoning: '' },
    structured,
    ...nestedParts,
  ])
}

type BaseWsData = {
  message?: unknown
  intermediate_steps?: string
}

export const normalizeWsDataMessage = <T extends BaseWsData>(data: T): T => {
  const parts = parseMessageParts(data.message)
  if (!parts.text && !parts.reasoning) return data

  const currentMessage = data.message
  if (isRecord(currentMessage)) {
    const payload = currentMessage as ChatMessagePayload
    return {
      ...data,
      message: {
        ...payload,
        ...(parts.text ? { msg: parts.text } : {}),
        ...(parts.reasoning
          ? { reasoning_content: parts.reasoning }
          : {}),
      },
      intermediate_steps:
        (data.intermediate_steps || parts.reasoning || '').trim(),
    }
  }

  return {
    ...data,
    message: parts.text,
    intermediate_steps: (data.intermediate_steps || parts.reasoning || '').trim(),
  }
}
