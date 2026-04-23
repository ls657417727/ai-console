import i18next from 'i18next'
import { extractChartFromEvent } from '@/components/chat-chart'
import type { AttachmentRef, StandardMessage } from '../types'
import type { ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'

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

const normalizeFiles = (files: ChatMessageType['files']): AttachmentRef[] => {
  if (!files) return []
  if (Array.isArray(files)) {
    return files.map((file) => {
      const name = file.name || file.file_name || file.path || i18next.t('chat.attachment', { ns: 'flow' })
      return {
        name,
        path: file.path,
        url: (file as { file_url?: string }).file_url,
        type: file.type || file.data_type,
        raw: file,
      }
    })
  }
  return []
}

const buildId = (item: ChatMessageType, index: number): string => {
  if (item.id !== undefined) return String(item.id)
  if (item.message_id !== undefined && item.message_id !== null) {
    return String(item.message_id)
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
      const role = item.isSend || item.category === 'question'
        ? 'user'
        : (['separator', 'divider', 'guide', 'guide_word'].includes(item.category) ? 'system' : 'assistant')
      return {
        id: buildId(item, index),
        role,
        text: getMessageText(item),
        category: item.category || '',
        files: normalizeFiles(item.files),
        chart: extractChartFromEvent(item),
        thought: item.thought,
        reasoning: item.reasoning_log,
        createdAt: item.create_time,
        isEnd: item.end,
        raw: item,
      } satisfies StandardMessage
    })
    .filter((item) => item.text || item.files.length || Boolean(item.chart))
}
