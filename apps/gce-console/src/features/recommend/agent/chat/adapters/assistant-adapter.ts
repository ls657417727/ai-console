import i18next from 'i18next'
import { extractChartFromEvent } from '@/components/chat-chart'
import { formatToolRunLogDetail } from '@/lib/tool-run-log-detail'
import type { AttachmentRef, MessageMetaOrderItem, StandardMessage } from '../types'
import type { ChatMessageType, ChatSearchResultItem } from '@/features/space/build/flow/FlowChat/chat-type'

export const getAssistantMessageText = (item: ChatMessageType): string => {
  if (typeof item.message === 'string') return item.message
  const payload = item.message as Record<string, unknown>
  if (item.chatKey && typeof payload[item.chatKey] === 'string') {
    return payload[item.chatKey] as string
  }
  if (typeof payload.msg === 'string') return payload.msg
  if (typeof payload.content === 'string') return payload.content
  if (typeof payload.output === 'string') return payload.output
  if (Array.isArray(payload.content)) {
    return payload.content
      .map((contentItem) => {
        if (!contentItem || typeof contentItem !== 'object') return ''
        const data = contentItem as Record<string, unknown>
        if (typeof data.text === 'string') return data.text
        if (typeof data.content === 'string') return data.content
        if (typeof data.msg === 'string') return data.msg
        if (typeof data.output === 'string') return data.output
        return ''
      })
      .join('')
  }
  return ''
}

const normalizeSearchResults = (item: ChatMessageType): ChatSearchResultItem[] => {
  if (Array.isArray(item.search_results)) return item.search_results
  if (!item.message || typeof item.message !== 'object') return []
  const payload = item.message as { content?: unknown[] }
  if (!Array.isArray(payload.content)) return []
  for (let i = payload.content.length - 1; i >= 0; i -= 1) {
    const contentItem = payload.content[i]
    if (!contentItem || typeof contentItem !== 'object') continue
    const data = contentItem as { type?: unknown; search_result?: unknown[] }
    if (data.type === 'search_result' && Array.isArray(data.search_result)) {
      return data.search_result as ChatSearchResultItem[]
    }
  }
  return []
}

const pickString = (value: unknown): string => (
  typeof value === 'number' && Number.isFinite(value)
    ? String(value)
    : (typeof value === 'string' ? value.trim() : '')
)

const normalizeFiles = (files: ChatMessageType['files']): AttachmentRef[] => {
  if (!files) return []
  if (Array.isArray(files)) {
    return files.map((file) => {
      const filePath = file.path || (file as { filepath?: string }).filepath
      const name = (
        file.name
        || file.file_name
        || (file as { filename?: string }).filename
        || filePath
        || i18next.t('chat.attachment', { ns: 'flow' })
      )
      return {
        name,
        path: filePath,
        url: (file as { file_url?: string }).file_url,
        type: file.type || file.data_type,
        id: pickString(file.id) || undefined,
        file_id: (
          pickString(file.file_id)
          || pickString((file as { fileId?: unknown }).fileId)
        ) || undefined,
        raw: file,
      }
    })
  }
  return []
}

const buildAttachmentFromPath = (path: string): AttachmentRef | null => {
  const normalizedPath = path.trim()
  if (!normalizedPath) return null
  const segments = normalizedPath.split(/[\\/]/)
  const name = segments[segments.length - 1] || normalizedPath
  return {
    name,
    path: normalizedPath,
  }
}

const normalizeFilesFromInputPayload = (message: ChatMessageType['message']): AttachmentRef[] => {
  if (!message || typeof message !== 'object') return []
  const payload = message as {
    files?: unknown
    data?: { files?: unknown }
  }
  const rawFiles: unknown[] = []
  if (Array.isArray(payload.files)) {
    rawFiles.push(...payload.files)
  }
  if (payload.data && typeof payload.data === 'object' && Array.isArray(payload.data.files)) {
    rawFiles.push(...payload.data.files)
  }

  const attachments: AttachmentRef[] = []
  rawFiles.forEach((file) => {
    if (typeof file === 'string') {
      const attachment = buildAttachmentFromPath(file)
      if (attachment) attachments.push(attachment)
      return
    }
    if (!file || typeof file !== 'object') return
    const data = file as Record<string, unknown>
    const rawPath =
      (typeof data.filepath === 'string' && data.filepath) ||
      (typeof data.path === 'string' && data.path) ||
      (typeof data.filePath === 'string' && data.filePath) ||
      (typeof data.file_path === 'string' && data.file_path) ||
      (typeof data.url === 'string' && data.url) ||
      ''
    const rawName =
      (typeof data.filename === 'string' && data.filename) ||
      (typeof data.name === 'string' && data.name) ||
      (typeof data.file_name === 'string' && data.file_name) ||
      ''
    const fromPath = rawPath ? buildAttachmentFromPath(rawPath) : null
    if (!fromPath && !rawName) return
    attachments.push({
      name: rawName || fromPath?.name || i18next.t('chat.attachment', { ns: 'flow' }),
      path: fromPath?.path,
      url: typeof data.url === 'string' ? data.url : undefined,
      type:
        (typeof data.type === 'string' && data.type) ||
        (typeof data.data_type === 'string' && data.data_type) ||
        undefined,
      id: pickString(data.id) || undefined,
      file_id: (
        pickString(data.file_id)
        || pickString(data.fileId)
      ) || undefined,
    })
  })
  return attachments
}

const buildId = (item: ChatMessageType, index: number): string => {
  if (item.id !== undefined) return String(item.id)
  if (item.message_id !== undefined && item.message_id !== null) {
    return String(item.message_id)
  }
  return `msg_${index}`
}

const searchSignature = (results?: ChatSearchResultItem[]): string => JSON.stringify(results || [])
const metaOrderSignature = (metaOrder?: MessageMetaOrderItem[]): string => JSON.stringify(metaOrder || [])
const chartSignature = (chart?: StandardMessage['chart'] | null): string =>
  JSON.stringify(chart || null)

const normalizeMetaOrder = (
  metaOrder: MessageMetaOrderItem[] | undefined,
  message: Pick<StandardMessage, 'reasoning' | 'searchResults'>
): MessageMetaOrderItem[] => {
  const hasReasoning = Boolean(message.reasoning?.trim())
  const hasSearchResults = (message.searchResults?.length ?? 0) > 0
  const normalized: MessageMetaOrderItem[] = []
  const seen = new Set<MessageMetaOrderItem>()
  for (const item of metaOrder || []) {
    if (item === 'reasoning' && !hasReasoning) continue
    if (item === 'searchResults' && !hasSearchResults) continue
    if (seen.has(item)) continue
    seen.add(item)
    normalized.push(item)
  }
  if (hasReasoning && !seen.has('reasoning')) {
    normalized.push('reasoning')
  }
  if (hasSearchResults && !seen.has('searchResults')) {
    normalized.push('searchResults')
  }
  return normalized
}

const resolveMetaOrderFromPayloadContent = (item: ChatMessageType): MessageMetaOrderItem[] => {
  if (!item.message || typeof item.message !== 'object') return []
  const payload = item.message as { content?: unknown[] }
  if (!Array.isArray(payload.content)) return []
  const order: MessageMetaOrderItem[] = []
  const seen = new Set<MessageMetaOrderItem>()
  for (const contentItem of payload.content) {
    if (!contentItem || typeof contentItem !== 'object') continue
    const data = contentItem as { type?: unknown; think?: unknown; search_result?: unknown[] }
    if (data.type === 'think' && typeof data.think === 'string' && !seen.has('reasoning')) {
      seen.add('reasoning')
      order.push('reasoning')
    }
    if (
      data.type === 'search_result' &&
      Array.isArray(data.search_result) &&
      data.search_result.length > 0 &&
      !seen.has('searchResults')
    ) {
      seen.add('searchResults')
      order.push('searchResults')
    }
  }
  return order
}

const resolveMetaOrder = (
  item: ChatMessageType,
  reasoning?: string,
  searchResults: ChatSearchResultItem[] = []
): MessageMetaOrderItem[] => {
  const payloadOrder = resolveMetaOrderFromPayloadContent(item)
  if (payloadOrder.length > 0) {
    return normalizeMetaOrder(payloadOrder, { reasoning, searchResults })
  }
  return normalizeMetaOrder([], { reasoning, searchResults })
}

const mergeMetaOrder = (
  prev: MessageMetaOrderItem[] = [],
  curr: MessageMetaOrderItem[] = []
): MessageMetaOrderItem[] => {
  if (!prev.length) return curr
  if (!curr.length) return prev
  const merged: MessageMetaOrderItem[] = []
  const seen = new Set<MessageMetaOrderItem>()
  for (const item of [...prev, ...curr]) {
    if (seen.has(item)) continue
    seen.add(item)
    merged.push(item)
  }
  return merged
}

const isDuplicateAssistantMessage = (
  prev: StandardMessage,
  curr: StandardMessage
): boolean => {
  if (prev.role !== 'assistant' || curr.role !== 'assistant') return false
  return (
    prev.text === curr.text &&
    (prev.reasoning || '') === (curr.reasoning || '') &&
    searchSignature(prev.searchResults) === searchSignature(curr.searchResults) &&
    metaOrderSignature(prev.metaOrder) === metaOrderSignature(curr.metaOrder) &&
    chartSignature(prev.chart) === chartSignature(curr.chart) &&
    JSON.stringify(prev.files) === JSON.stringify(curr.files) &&
    prev.category === curr.category
  )
}

const META_MERGE_SKIP_CATEGORIES = new Set(['tool', 'flow', 'knowledge', 'divider', 'separator', 'guide'])

const hasReasoningContent = (message: StandardMessage): boolean => Boolean(message.reasoning?.trim())

const hasSearchResultsContent = (message: StandardMessage): boolean =>
  (message.searchResults?.length ?? 0) > 0

const hasMetaContent = (message: StandardMessage): boolean =>
  hasReasoningContent(message) || hasSearchResultsContent(message)

const hasChartContent = (message: StandardMessage): boolean =>
  Boolean(message.chart)

const mergeReasoning = (prev?: string, curr?: string): string | undefined => {
  const prevText = prev?.trim() || ''
  const currText = curr?.trim() || ''
  if (!prevText) return currText || undefined
  if (!currText) return prevText
  if (prevText === currText) return prevText
  if (prevText.includes(currText)) return prevText
  if (currText.includes(prevText)) return currText
  return `${prevText}\n${currText}`
}

const mergeSearchResults = (
  prev: ChatSearchResultItem[] = [],
  curr: ChatSearchResultItem[] = []
): ChatSearchResultItem[] => {
  if (!prev.length) return curr
  if (!curr.length) return prev
  if (searchSignature(prev) === searchSignature(curr)) return prev

  const merged: ChatSearchResultItem[] = []
  const seen = new Set<string>()
  for (const item of [...prev, ...curr]) {
    const signature = JSON.stringify(item)
    if (seen.has(signature)) continue
    seen.add(signature)
    merged.push(item)
  }
  return merged
}

const mergeFiles = (prev: AttachmentRef[] = [], curr: AttachmentRef[] = []): AttachmentRef[] => {
  if (!prev.length) return curr
  if (!curr.length) return prev

  const merged: AttachmentRef[] = []
  const seen = new Map<string, number>()
  for (const file of [...prev, ...curr]) {
    const signature = JSON.stringify([file.name || '', file.path || '', file.url || '', file.type || ''])
    const existingIndex = seen.get(signature)
    if (typeof existingIndex === 'number') {
      const existing = merged[existingIndex]
      if (!existing.id && file.id) {
        existing.id = file.id
      }
      if (!existing.file_id && file.file_id) {
        existing.file_id = file.file_id
      }
      if (!existing.raw && file.raw) {
        existing.raw = file.raw
      }
      continue
    }
    seen.set(signature, merged.length)
    merged.push({ ...file })
  }
  return merged
}

const canMergeAssistantMeta = (prev: StandardMessage, curr: StandardMessage): boolean => {
  if (prev.role !== 'assistant' || curr.role !== 'assistant') return false
  if (META_MERGE_SKIP_CATEGORIES.has(prev.category) || META_MERGE_SKIP_CATEGORIES.has(curr.category)) {
    return false
  }

  const prevText = prev.text.trim()
  const currText = curr.text.trim()

  if (prevText && currText) return prevText === currText

  const prevMetaOnly = !prevText && prev.files.length === 0 && !hasChartContent(prev) && hasMetaContent(prev)
  const currMetaOnly = !currText && curr.files.length === 0 && !hasChartContent(curr) && hasMetaContent(curr)

  if (prevMetaOnly && currMetaOnly) return true
  if (prevMetaOnly && (Boolean(currText) || hasMetaContent(curr)) && !hasChartContent(curr)) return true
  if (currMetaOnly && (Boolean(prevText) || hasMetaContent(prev)) && !hasChartContent(prev)) return true
  return false
}

const mergeAssistantMetaMessage = (
  prev: StandardMessage,
  curr: StandardMessage
): StandardMessage => {
  const prevText = prev.text.trim()
  const currText = curr.text.trim()
  const mergedReasoning = mergeReasoning(prev.reasoning, curr.reasoning)
  const mergedSearchResults = mergeSearchResults(prev.searchResults, curr.searchResults)
  const mergedMetaOrder = normalizeMetaOrder(
    mergeMetaOrder(prev.metaOrder, curr.metaOrder),
    {
      reasoning: mergedReasoning,
      searchResults: mergedSearchResults,
    }
  )

  let mergedText = curr.text
  if (!currText && prevText) {
    mergedText = prev.text
  } else if (currText && prevText && currText !== prevText) {
    mergedText = currText.length >= prevText.length ? curr.text : prev.text
  }

  return {
    ...curr,
    text: mergedText,
    files: mergeFiles(prev.files, curr.files),
    chart: curr.chart ?? prev.chart ?? null,
    reasoning: mergedReasoning,
    searchResults: mergedSearchResults,
    metaOrder: mergedMetaOrder,
    thought: curr.thought || prev.thought,
    createdAt: curr.createdAt || prev.createdAt,
    isEnd: typeof curr.isEnd === 'boolean' ? curr.isEnd : prev.isEnd,
  }
}

export const buildAssistantMessages = (
  messages: ChatMessageType[],
  hisMessages: ChatMessageType[] = [],
  guideWord?: string
): StandardMessage[] => {
  const list = [...hisMessages, ...messages]
  const mapped: StandardMessage[] = list.map((item, index) => {
    const role = item.isSend ? 'user' : (
      ['divider', 'separator', 'guide'].includes(item.category) ? 'system' : 'assistant'
    )
    const searchResults = normalizeSearchResults(item)
    const reasoning = item.reasoning_log
    const thought =
      item.category === 'tool'
        ? formatToolRunLogDetail({
          category: item.category,
          thought: item.thought,
          message: item.message,
          queryLabel: i18next.t('runLogQueryLabel', {
            ns: 'flow',
            defaultValue: 'Query: ',
          }),
        }).detailLines.join('\n')
        : item.thought
    const files = mergeFiles(
      normalizeFiles(item.files),
      normalizeFilesFromInputPayload(item.message)
    )
    return {
      id: buildId(item, index),
      role,
      text: getAssistantMessageText(item),
      category: item.category || '',
      files,
      chart: extractChartFromEvent(item),
      thought,
      reasoning,
      searchResults,
      metaOrder: resolveMetaOrder(item, reasoning, searchResults),
      createdAt: item.create_time,
      isEnd: item.end,
      raw: item,
    }
  })

  if (guideWord) {
    mapped.unshift({
      id: 'guide-word',
      role: 'system',
      text: guideWord,
      category: 'guide',
      files: [],
      raw: {
        message: guideWord,
        category: 'guide',
        end: true,
      } as ChatMessageType,
    })
  }

  const filtered = mapped.filter((item) => (
    item.text ||
    item.files.length ||
    Boolean(item.chart) ||
    Boolean(item.reasoning?.trim()) ||
    (Array.isArray(item.searchResults) && item.searchResults.length > 0)
  ))

  const collapsed: StandardMessage[] = []
  filtered.forEach((item) => {
    const prev = collapsed[collapsed.length - 1]
    if (!prev) {
      collapsed.push(item)
      return
    }

    if (isDuplicateAssistantMessage(prev, item)) {
      return
    }

    if (canMergeAssistantMeta(prev, item)) {
      collapsed[collapsed.length - 1] = mergeAssistantMetaMessage(prev, item)
      return
    }

    if (prev.role === 'assistant' && item.role === 'assistant') {
      const prevSearchSig = searchSignature(prev.searchResults)
      const currSearchSig = searchSignature(item.searchResults)
      const prevReasoning = prev.reasoning?.trim() || ''
      const currReasoning = item.reasoning?.trim() || ''
      const nextSearchResults =
        prevSearchSig && currSearchSig && prevSearchSig === currSearchSig
          ? []
          : item.searchResults
      const nextReasoning =
        prevReasoning && currReasoning && prevReasoning === currReasoning
          ? ''
          : item.reasoning

      const nextItem: StandardMessage = {
        ...item,
        searchResults: nextSearchResults,
        reasoning: nextReasoning,
        metaOrder: normalizeMetaOrder(item.metaOrder, {
          reasoning: nextReasoning,
          searchResults: nextSearchResults,
        }),
      }

      const hasContent = Boolean(
        nextItem.text ||
        nextItem.files.length ||
        nextItem.chart ||
        nextItem.reasoning?.trim() ||
        (Array.isArray(nextItem.searchResults) && nextItem.searchResults.length > 0)
      )
      if (!hasContent) return
      collapsed.push(nextItem)
      return
    }

    collapsed.push(item)
  })

  return collapsed
}
