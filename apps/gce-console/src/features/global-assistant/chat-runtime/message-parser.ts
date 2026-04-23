import type { WsAssistantMessage, ChatRole } from './types'

/**
 * WS 消息解析工具：
 * - 统一提取 text/reasoning；
 * - 兼容历史 message 中常见字段命名差异；
 * - 提供错误文案兜底逻辑。
 */
export const parseMessageChunk = (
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
      typeof payload.reasoning_content === 'string' ? payload.reasoning_content : ''
    return { text, reasoning }
  }
  return { text: '', reasoning: '' }
}

const pickFirstTextValue = (
  payload: Record<string, unknown>,
  keys: string[]
): string => {
  for (const key of keys) {
    const value = payload[key]
    if (typeof value === 'string' && value.trim()) {
      return value
    }
  }
  return ''
}

export const extractHistoryDisplayText = (payload: unknown, role: ChatRole): string => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return ''
  const message = payload as Record<string, unknown>
  const keys =
    role === 'user'
      ? ['input', 'query', 'question', 'prompt', 'content', 'msg', 'output']
      : ['content', 'msg', 'output', 'answer', 'text']
  const directText = pickFirstTextValue(message, keys)
  if (directText) return directText

  for (const nestedKey of ['data', 'inputs', 'message']) {
    const nested = message[nestedKey]
    if (!nested || typeof nested !== 'object' || Array.isArray(nested)) continue
    const nestedText = pickFirstTextValue(nested as Record<string, unknown>, keys)
    if (nestedText) return nestedText
  }

  return ''
}

export const extractErrorMessage = (data: WsAssistantMessage): string => {
  const payload = data.message
  if (typeof payload === 'string' && payload.trim()) return payload.trim()
  if (payload && typeof payload === 'object') {
    const value = payload as { status_message?: string; message?: string; msg?: string }
    if (typeof value.status_message === 'string' && value.status_message.trim()) {
      return value.status_message.trim()
    }
    if (typeof value.message === 'string' && value.message.trim()) {
      return value.message.trim()
    }
    if (typeof value.msg === 'string' && value.msg.trim()) {
      return value.msg.trim()
    }
  }
  return '连接异常，请稍后重试'
}

