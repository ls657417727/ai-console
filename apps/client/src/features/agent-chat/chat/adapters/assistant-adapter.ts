import i18next from 'i18next'
import type { ChatMessageType } from '../chat-message-types'
import type { AttachmentRef, StandardMessage } from '../types'

const pickString = (
  value: Record<string, unknown>,
  keys: string[]
): string | undefined => {
  for (const key of keys) {
    const target = value[key]
    if (typeof target === 'string' && target.trim()) {
      return target.trim()
    }
  }
  return undefined
}

export const getAssistantMessageText = (item: ChatMessageType): string => {
  if (typeof item.message === 'string') return item.message
  const payload = item.message as Record<string, unknown>
  if (item.chatKey && typeof payload[item.chatKey] === 'string') {
    return payload[item.chatKey] as string
  }
  if (typeof payload.msg === 'string') return payload.msg
  if (typeof payload.content === 'string') return payload.content
  if (typeof payload.output === 'string') return payload.output
  return ''
}

export const normalizeFiles = (files: ChatMessageType['files']): AttachmentRef[] => {
  if (!files) return []
  if (Array.isArray(files)) {
    return files.map((file) => {
      const fileRecord = file as Record<string, unknown>
      const path = pickString(fileRecord, [
        'path',
        'filepath',
        'file_path',
        'filePath',
      ])
      const url = pickString(fileRecord, ['file_url', 'url', 'fileUrl']) || path
      const name =
        pickString(fileRecord, ['name', 'filename', 'fileName', 'file_name']) ||
        path ||
        url ||
        i18next.t('page.workspace.attachments.defaultName')
      return {
        name,
        path,
        url,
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
  return `msg_${index}`
}

export const buildAssistantMessages = (
  messages: ChatMessageType[],
  hisMessages: ChatMessageType[] = [],
  guideWord?: string
): StandardMessage[] => {
  const list = [...hisMessages, ...messages]
  const mapped = list.map((item, index) => {
    const role = item.isSend
      ? 'user'
      : ['divider', 'separator', 'guide'].includes(item.category)
        ? 'system'
        : 'assistant'
    return {
      id: buildId(item, index),
      role,
      text: getAssistantMessageText(item),
      category: item.category || '',
      files: normalizeFiles(item.files),
      thought: item.thought,
      reasoning: item.reasoning_log,
      createdAt: item.create_time,
      isEnd: item.end,
      raw: item,
    } satisfies StandardMessage
  })

  if (guideWord) {
    mapped.unshift({
      id: 'guide-word',
      role: 'system',
      text: guideWord,
      category: 'guide',
      files: [],
      thought: undefined,
      reasoning: undefined,
      createdAt: undefined,
      isEnd: true,
      raw: {
        message: guideWord,
        category: 'guide',
        end: true,
      } as ChatMessageType,
    })
  }

  return mapped.filter((item) => item.text || item.files.length)
}
