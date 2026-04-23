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

type AssistantWebSearchItem = {
  title: string
  url: string
  snippet?: string
  thumbnail?: string
  site_name?: string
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

const normalizeWebSearchItem = (
  value: unknown
): AssistantWebSearchItem | null => {
  if (!value || typeof value !== 'object') return null

  const record = value as Record<string, unknown>
  const title = pickString(record, ['title', 'name'])
  const url = pickString(record, ['url', 'link'])
  if (!title && !url) return null

  const snippet = pickString(record, ['snippet', 'summary', 'content', 'desc'])
  const thumbnail = pickString(record, ['thumbnail', 'thumb', 'image'])
  const siteName = pickString(record, ['site_name', 'siteName', 'source'])

  return {
    title: title || url || '',
    url: url || '',
    ...(snippet ? { snippet } : {}),
    ...(thumbnail ? { thumbnail } : {}),
    ...(siteName ? { site_name: siteName } : {}),
  }
}

const dedupeWebSearchItems = (
  list: AssistantWebSearchItem[]
): AssistantWebSearchItem[] => {
  const seen = new Set<string>()
  return list.filter((item) => {
    const key = `${item.url}::${item.title}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const extractWebSearchItems = (item: ChatMessageType): AssistantWebSearchItem[] => {
  const result: AssistantWebSearchItem[] = []
  const candidates = [
    item.message,
    typeof item.extra === 'string' ? tryParseJson(item.extra) : item.extra,
  ]

  candidates.forEach((value) => {
    if (!value || typeof value !== 'object') return
    const record = value as Record<string, unknown>
    const list = [
      ...normalizeToArray(record.search_result),
      ...normalizeToArray(record.search_results),
      ...normalizeToArray(record.searchResult),
      ...normalizeToArray(record.searchResults),
    ]

    if (!list.length && item.category === 'search_result') {
      const directItem = normalizeWebSearchItem(record)
      if (directItem) {
        result.push(directItem)
      }
    }

    list.forEach((candidate) => {
      const normalized = normalizeWebSearchItem(candidate)
      if (normalized) {
        result.push(normalized)
      }
    })
  })

  return dedupeWebSearchItems(result)
}

const appendWebSearchMarkdown = (
  content: string,
  webSearchItems: AssistantWebSearchItem[]
) => {
  const normalizedItems = dedupeWebSearchItems(webSearchItems)
  if (!normalizedItems.length) return content
  if ((content || '').includes(':::web')) return content

  const webBlock = `:::web\n${JSON.stringify(normalizedItems)}\n:::`
  const base = (content || '').trim()
  return base ? `${base}\n\n${webBlock}` : webBlock
}

export const buildAssistantMessages = (
  messages: ChatMessageType[],
  hisMessages: ChatMessageType[] = [],
  guideWord?: string
): StandardMessage[] => {
  const list = [...hisMessages, ...messages]
  const mapped: StandardMessage[] = []
  let pendingWebSearchItems: AssistantWebSearchItem[] = []

  list.forEach((item, index) => {
    if (item.category === 'search_result') {
      pendingWebSearchItems = dedupeWebSearchItems([
        ...pendingWebSearchItems,
        ...extractWebSearchItems(item),
      ])
      return
    }

    const role = item.isSend
      ? 'user'
      : ['divider', 'separator', 'guide'].includes(item.category)
        ? 'system'
        : 'assistant'

    const text =
      role === 'assistant'
        ? appendWebSearchMarkdown(
          getAssistantMessageText(item),
          pendingWebSearchItems
        )
        : getAssistantMessageText(item)

    if (role === 'assistant') {
      pendingWebSearchItems = []
    }

    mapped.push({
      id: buildId(item, index),
      role,
      text,
      category: item.category || '',
      files: normalizeFiles(item.files),
      thought: item.thought,
      reasoning: item.reasoning_log,
      createdAt: item.create_time,
      isEnd: item.end,
      raw: item,
    } satisfies StandardMessage)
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

  return mapped.filter(
    (item) => item.text || item.files.length
  )
}
