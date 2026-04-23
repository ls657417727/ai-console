import { extractChartFromEvent } from '@/components/chat-chart'
import type { ChatMessageType } from '../chat-message-types'
import type { AttachmentRef, StandardMessage } from '../types'
import { normalizeFiles } from './assistant-adapter'
import { resolveFlowMessageId } from '../utils/message-id'

const getMessageText = (item: ChatMessageType): string => {
  if (typeof item.message === 'string') return item.message
  const payload = item.message as Record<string, unknown>
  if (item.chatKey && typeof payload[item.chatKey] === 'string') {
    return payload[item.chatKey] as string
  }
  if (typeof payload.msg === 'string') return payload.msg
  if (typeof payload.content === 'string') return payload.content
  if (typeof payload.output === 'string') return payload.output
  if (typeof payload.guide_word === 'string') return payload.guide_word
  return ''
}

const buildId = (item: ChatMessageType, index: number): string => {
  if (item.id !== undefined) return String(item.id)
  const resolvedMessageId = resolveFlowMessageId(item)
  if (resolvedMessageId !== null) {
    return String(resolvedMessageId)
  }
  return `flow_msg_${index}`
}

export const buildFlowMessages = (
  messages: ChatMessageType[],
  hisMessages: ChatMessageType[] = []
): StandardMessage[] => {
  const list = [...hisMessages, ...messages]
  return list
    .filter((item) => !['node_run', 'guide_question'].includes(item.category))
    .map((item, index) => {
      const payload =
        typeof item.message === 'object' && item.message
          ? (item.message as Record<string, unknown>)
          : null
      const hasOptions =
        Array.isArray(payload?.options) && payload.options.length > 0
      const role =
        item.isSend || item.category === 'question'
          ? 'user'
          : ['separator', 'divider', 'guide', 'guide_word'].includes(
                item.category
              )
            ? 'system'
            : 'assistant'
      return {
        id: buildId(item, index),
        role,
        text: getMessageText(item),
        category: item.category || '',
        files: normalizeFiles(item.files),
        thought: item.thought,
        reasoning: item.reasoning_log,
        chart: extractChartFromEvent(item),
        createdAt: item.create_time,
        isEnd: item.end,
        raw: item,
        hasOptions,
      } satisfies StandardMessage
    })
    .filter(
      (item) =>
        item.text ||
        item.files.length ||
        Boolean(item.chart) ||
        Boolean((item as { hasOptions?: boolean }).hasOptions)
    )
}
