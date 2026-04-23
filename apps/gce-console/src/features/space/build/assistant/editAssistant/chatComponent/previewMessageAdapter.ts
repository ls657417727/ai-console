import {
  type ChatMessageFile,
  type ChatMessageType,
  type ChatSearchResultItem,
} from '../../../flow/FlowChat/chat-type'

type MessageRole = 'user' | 'assistant' | 'system'
export type PreviewMetaOrderItem = 'reasoning' | 'searchResults'
type PreviewMessage = ChatMessageType & { __metaOrder?: PreviewMetaOrderItem[] }

const RUN_LOG_CATEGORIES = new Set(['tool', 'flow', 'knowledge'])
const SYSTEM_CATEGORIES = new Set(['divider', 'separator', 'guide'])
const META_MERGE_SKIP_CATEGORIES = new Set([
  ...RUN_LOG_CATEGORIES,
  ...SYSTEM_CATEGORIES,
])

const cloneMessage = (item: ChatMessageType): PreviewMessage => {
  let message = item.message
  if (message && typeof message === 'object') {
    const payload = message as Record<string, unknown>
    message = { ...payload }
    if (Array.isArray(payload.content)) {
      ;(message as Record<string, unknown>).content = payload.content.map(
        (contentItem) => {
          if (!contentItem || typeof contentItem !== 'object')
            return contentItem
          return { ...(contentItem as Record<string, unknown>) }
        }
      )
    }
  }

  return {
    ...item,
    message: message as ChatMessageType['message'],
    files: Array.isArray(item.files)
      ? item.files.map((file) => ({ ...file }))
      : item.files,
    chart: item.chart ? { ...item.chart } : item.chart,
    search_results: Array.isArray(item.search_results)
      ? item.search_results.map((result) => ({ ...result }))
      : item.search_results,
    __metaOrder: Array.isArray((item as PreviewMessage).__metaOrder)
      ? [...((item as PreviewMessage).__metaOrder as PreviewMetaOrderItem[])]
      : undefined,
  }
}

export const getPreviewMessageText = (item: ChatMessageType): string => {
  if (typeof item.message === 'string') return item.message
  if (!item.message || typeof item.message !== 'object') return ''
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

const resolveRole = (item: ChatMessageType): MessageRole => {
  if (item.isSend) return 'user'
  if (SYSTEM_CATEGORIES.has(item.category)) return 'system'
  return 'assistant'
}

const normalizeFiles = (files: ChatMessageType['files']): ChatMessageFile[] =>
  Array.isArray(files) ? files : []

const isAnswerMessage = (item: ChatMessageType): boolean =>
  item.category === 'answer'

const normalizeStringValue = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return typeof value === 'string' ? value.trim() : ''
}

const normalizeMessagePayload = (
  message: ChatMessageType['message']
): Record<string, unknown> => {
  if (message && typeof message === 'object') {
    return message as Record<string, unknown>
  }
  if (typeof message === 'string') {
    const trimmed = message.trim()
    if (!trimmed) return {}
    try {
      const parsed = JSON.parse(trimmed) as unknown
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return {}
    }
  }
  return {}
}

const getRunLogIdentifiers = (item: ChatMessageType): string[] => {
  if (!RUN_LOG_CATEGORIES.has(item.category)) return []
  const payload = normalizeMessagePayload(item.message)
  const identifiers = [payload.tool_key, payload.tool_name, payload.name]
    .map((value) => normalizeStringValue(value))
    .filter(Boolean)

  return [...new Set(identifiers)]
}

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const isPureRunLogEcho = (text: string, identifier: string): boolean => {
  const normalizedText = text.replace(/\s+/g, ' ').trim()
  const escapedIdentifier = escapeRegExp(identifier)
  return new RegExp(
    `^(?:[^。！？]*[，,]\\s*)?(?:调用|使用|已使用)\\s*${escapedIdentifier}[。！？]?$`,
    'i'
  ).test(normalizedText)
}

const isToolInvocationNarration = (
  text: string,
  identifier: string
): boolean => {
  const normalizedText = text.replace(/\s+/g, ' ').trim()
  const escapedIdentifier = escapeRegExp(identifier)

  const resultKeywords = [
    '结果',
    '错误',
    '异常',
    '失败',
    '成功',
    '返回',
    '查询到',
    '未查询到',
    '记录',
    '数据如下',
    '测试结果',
    '评估',
    '建议',
    '原因',
    '原因是',
  ]
  if (resultKeywords.some((keyword) => normalizedText.includes(keyword))) {
    return false
  }

  const hasToolIdentifier = new RegExp(escapedIdentifier, 'i').test(
    normalizedText
  )
  if (!hasToolIdentifier) return false

  const hasInvocationVerb = /(调用|使用)/.test(normalizedText)
  if (!hasInvocationVerb) return false

  const hasOperationIntent =
    /(执行|进行).{0,12}(查询|检索|分析|调用|SQL查询)/i.test(normalizedText) ||
    /函数.{0,12}(查询|检索|分析|SQL查询)/i.test(normalizedText) ||
    /(查询|检索).{0,12}(数据|情况|信息)/i.test(normalizedText) ||
    /获取.{0,12}数据/i.test(normalizedText)

  return hasOperationIntent
}

const extractPotentialToolIdentifiers = (text: string): string[] => {
  const matches = text.match(/[a-z][a-z0-9_]{5,}/gi) || []
  return [...new Set(matches.map((item) => item.trim()).filter(Boolean))]
}

const isStandaloneToolInvocationNarration = (
  item: ChatMessageType
): boolean => {
  if (!isAssistantMergeCandidate(item)) return false
  if (isAnswerMessage(item)) return false
  if (hasFilesContent(item)) return false
  if (hasMetaContent(item)) return false
  if (item.thought?.trim()) return false

  const text = getPreviewMessageText(item).trim()
  if (!text) return false

  const identifiers = extractPotentialToolIdentifiers(text)
  if (!identifiers.length) return false

  return identifiers.some((identifier) =>
    isToolInvocationNarration(text, identifier)
  )
}

const hasFilesContent = (item: ChatMessageType): boolean => {
  if (Array.isArray(item.files)) return item.files.length > 0
  if (typeof item.files === 'string') return item.files.trim().length > 0
  return false
}

const hasChartContent = (item: ChatMessageType): boolean =>
  Boolean(item.chart)

const fileSignature = (files: ChatMessageType['files']): string =>
  JSON.stringify(normalizeFiles(files))
const chartSignature = (chart: ChatMessageType['chart']): string =>
  JSON.stringify(chart || null)

const normalizeSearchResults = (
  item: ChatMessageType
): ChatSearchResultItem[] => {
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

const resolveReasoning = (item: ChatMessageType): string => {
  if (typeof item.reasoning_log === 'string' && item.reasoning_log) {
    return item.reasoning_log
  }
  if (!item.message || typeof item.message !== 'object') return ''

  const payload = item.message as {
    reasoning_content?: unknown
    content?: unknown[]
  }
  let reasoning =
    typeof payload.reasoning_content === 'string'
      ? payload.reasoning_content
      : ''

  if (Array.isArray(payload.content)) {
    payload.content.forEach((contentItem) => {
      if (!contentItem || typeof contentItem !== 'object') return
      const data = contentItem as { type?: unknown; think?: unknown }
      if (data.type === 'think' && typeof data.think === 'string') {
        reasoning = `${reasoning}${data.think}`
      }
    })
  }
  return reasoning
}

const hasReasoningContent = (reasoning?: string): boolean =>
  Boolean(reasoning?.trim())
const hasSearchResultsContent = (
  searchResults?: ChatSearchResultItem[]
): boolean => (searchResults?.length ?? 0) > 0

const normalizeMetaOrder = (
  payloadOrder: PreviewMetaOrderItem[] = [],
  message: {
    reasoning?: string
    searchResults?: ChatSearchResultItem[]
  }
): PreviewMetaOrderItem[] => {
  const normalized: PreviewMetaOrderItem[] = []
  const seen = new Set<PreviewMetaOrderItem>()
  const hasReasoning = hasReasoningContent(message.reasoning)
  const hasSearchResults = hasSearchResultsContent(message.searchResults)

  payloadOrder.forEach((item) => {
    if (item === 'reasoning' && !hasReasoning) return
    if (item === 'searchResults' && !hasSearchResults) return
    if (seen.has(item)) return
    seen.add(item)
    normalized.push(item)
  })

  if (hasReasoning && !seen.has('reasoning')) {
    normalized.push('reasoning')
  }
  if (hasSearchResults && !seen.has('searchResults')) {
    normalized.push('searchResults')
  }
  return normalized
}

const resolveMetaOrderFromPayloadContent = (
  item: ChatMessageType,
  reasoning: string,
  searchResults: ChatSearchResultItem[]
): PreviewMetaOrderItem[] => {
  if (!item.message || typeof item.message !== 'object') {
    return normalizeMetaOrder([], { reasoning, searchResults })
  }
  const payload = item.message as { content?: unknown[] }
  if (!Array.isArray(payload.content)) {
    return normalizeMetaOrder([], { reasoning, searchResults })
  }

  const order: PreviewMetaOrderItem[] = []
  const seen = new Set<PreviewMetaOrderItem>()
  payload.content.forEach((contentItem) => {
    if (!contentItem || typeof contentItem !== 'object') return
    const data = contentItem as {
      type?: unknown
      think?: unknown
      search_result?: unknown[]
    }
    if (
      data.type === 'think' &&
      typeof data.think === 'string' &&
      !seen.has('reasoning')
    ) {
      seen.add('reasoning')
      order.push('reasoning')
      return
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
  })

  return normalizeMetaOrder(order, { reasoning, searchResults })
}

const resolveMetaOrder = (
  item: ChatMessageType,
  reasoning: string,
  searchResults: ChatSearchResultItem[]
): PreviewMetaOrderItem[] => {
  const existing = (item as PreviewMessage).__metaOrder
  if (Array.isArray(existing)) {
    return normalizeMetaOrder(existing, { reasoning, searchResults })
  }
  return resolveMetaOrderFromPayloadContent(item, reasoning, searchResults)
}

const mergeMetaOrder = (
  prev: PreviewMetaOrderItem[] = [],
  curr: PreviewMetaOrderItem[] = []
): PreviewMetaOrderItem[] => {
  if (!prev.length) return curr
  if (!curr.length) return prev
  const merged: PreviewMetaOrderItem[] = []
  const seen = new Set<PreviewMetaOrderItem>()
  for (const item of [...prev, ...curr]) {
    if (seen.has(item)) continue
    seen.add(item)
    merged.push(item)
  }
  return merged
}

const searchSignature = (results?: ChatSearchResultItem[]): string =>
  JSON.stringify(results || [])
const metaOrderSignature = (order?: PreviewMetaOrderItem[]): string =>
  JSON.stringify(order || [])

const hasMetaContent = (item: ChatMessageType): boolean => {
  const reasoning = resolveReasoning(item)
  const searchResults = normalizeSearchResults(item)
  return (
    hasReasoningContent(reasoning) || hasSearchResultsContent(searchResults)
  )
}

const isAssistantMergeCandidate = (item: ChatMessageType): boolean =>
  resolveRole(item) === 'assistant' &&
  !META_MERGE_SKIP_CATEGORIES.has(item.category)

const getMetaOrder = (item: ChatMessageType): PreviewMetaOrderItem[] =>
  resolveMetaOrder(item, resolveReasoning(item), normalizeSearchResults(item))

const isDuplicateAssistantMessage = (
  prev: ChatMessageType,
  curr: ChatMessageType
): boolean => {
  if (!isAssistantMergeCandidate(prev) || !isAssistantMergeCandidate(curr))
    return false

  return (
    getPreviewMessageText(prev) === getPreviewMessageText(curr) &&
    resolveReasoning(prev) === resolveReasoning(curr) &&
    searchSignature(normalizeSearchResults(prev)) ===
      searchSignature(normalizeSearchResults(curr)) &&
    metaOrderSignature(getMetaOrder(prev)) ===
      metaOrderSignature(getMetaOrder(curr)) &&
    chartSignature(prev.chart) === chartSignature(curr.chart) &&
    fileSignature(prev.files) === fileSignature(curr.files) &&
    (prev.thought || '') === (curr.thought || '') &&
    prev.category === curr.category
  )
}

const mergeReasoning = (prev?: string, curr?: string): string => {
  const prevText = prev?.trim() || ''
  const currText = curr?.trim() || ''
  if (!prevText) return currText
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

const mergeFiles = (
  prev: ChatMessageType['files'],
  curr: ChatMessageType['files']
): ChatMessageType['files'] => {
  const prevFiles = normalizeFiles(prev)
  const currFiles = normalizeFiles(curr)
  if (!prevFiles.length) return curr
  if (!currFiles.length) return prev

  const merged: ChatMessageFile[] = []
  const seen = new Set<string>()
  for (const file of [...prevFiles, ...currFiles]) {
    const signature = JSON.stringify([
      file.name || '',
      file.path || '',
      file.type || '',
      file.file_name || '',
      file.data_type || '',
    ])
    if (seen.has(signature)) continue
    seen.add(signature)
    merged.push(file)
  }
  return merged
}

const canMergeAssistantMeta = (
  prev: ChatMessageType,
  curr: ChatMessageType
): boolean => {
  if (!isAssistantMergeCandidate(prev) || !isAssistantMergeCandidate(curr))
    return false

  // Don't merge if prev has content (including processing content)
  const prevText = getPreviewMessageText(prev).trim()
  if (prevText) return false

  const currText = getPreviewMessageText(curr).trim()
  const currHasContent =
    Boolean(currText) || hasFilesContent(curr) || hasChartContent(curr) || hasMetaContent(curr)

  // If prev has no content, don't replace it with curr that also has no content
  if (!currHasContent) return false

  if (hasChartContent(prev) || hasChartContent(curr)) return false

  return true
}

const mergeAssistantMetaMessage = (
  prev: PreviewMessage,
  curr: PreviewMessage
): PreviewMessage => {
  const prevText = getPreviewMessageText(prev).trim()
  const currText = getPreviewMessageText(curr).trim()
  const mergedReasoning = mergeReasoning(
    resolveReasoning(prev),
    resolveReasoning(curr)
  )
  const mergedSearchResults = mergeSearchResults(
    normalizeSearchResults(prev),
    normalizeSearchResults(curr)
  )
  const mergedMetaOrder = normalizeMetaOrder(
    mergeMetaOrder(getMetaOrder(prev), getMetaOrder(curr)),
    {
      reasoning: mergedReasoning,
      searchResults: mergedSearchResults,
    }
  )

  let mergedMessage = curr.message
  if (!currText && prevText) {
    mergedMessage = prev.message
  } else if (currText && prevText && currText !== prevText) {
    mergedMessage =
      currText.length >= prevText.length ? curr.message : prev.message
  }

  return {
    ...curr,
    message: mergedMessage,
    files: mergeFiles(prev.files, curr.files),
    chart: curr.chart ?? prev.chart ?? null,
    reasoning_log: mergedReasoning,
    search_results: mergedSearchResults,
    thought: curr.thought || prev.thought,
    create_time: curr.create_time || prev.create_time,
    end: typeof curr.end === 'boolean' ? curr.end : prev.end,
    __metaOrder: mergedMetaOrder,
  }
}

const shouldDropAssistantAfterRunLog = (
  prev: PreviewMessage,
  curr: PreviewMessage
): boolean => {
  if (!RUN_LOG_CATEGORIES.has(prev.category)) return false
  if (!isAssistantMergeCandidate(curr)) return false
  if (isAnswerMessage(curr)) return false

  const currText = getPreviewMessageText(curr).trim()
  if (!currText) return false
  if (hasChartContent(curr)) return false

  const runLogIdentifiers = getRunLogIdentifiers(prev)
  if (!runLogIdentifiers.length) return false

  return runLogIdentifiers.some(
    (identifier) =>
      isPureRunLogEcho(currText, identifier) ||
      isToolInvocationNarration(currText, identifier)
  )
}

const shouldStripAssistantNarrationBeforeRunLog = (
  prev: PreviewMessage,
  curr: PreviewMessage
): boolean => {
  if (!isAssistantMergeCandidate(prev)) return false
  if (isAnswerMessage(prev)) return false
  if (!RUN_LOG_CATEGORIES.has(curr.category)) return false

  const prevText = getPreviewMessageText(prev).trim()
  if (!prevText) return false

  const runLogIdentifiers = getRunLogIdentifiers(curr)
  if (!runLogIdentifiers.length) return false

  return runLogIdentifiers.some((identifier) =>
    isToolInvocationNarration(prevText, identifier)
  )
}

const isEmptyAssistantPlaceholder = (item: ChatMessageType): boolean => {
  if (!isAssistantMergeCandidate(item)) return false

  return !(
    getPreviewMessageText(item).trim() ||
    hasFilesContent(item) ||
    hasChartContent(item) ||
    resolveReasoning(item).trim() ||
    normalizeSearchResults(item).length > 0
  )
}

const stripAssistantPlaceholderBeforeRunLog = (
  collapsed: PreviewMessage[]
): PreviewMessage[] => {
  if (collapsed.length < 2) return collapsed

  const last = collapsed[collapsed.length - 1]
  const prev = collapsed[collapsed.length - 2]
  if (!RUN_LOG_CATEGORIES.has(last.category)) return collapsed
  if (!isEmptyAssistantPlaceholder(prev)) return collapsed

  return [...collapsed.slice(0, -2), last]
}

const normalizeMessageMeta = (item: PreviewMessage): PreviewMessage => {
  const reasoning = resolveReasoning(item)
  const searchResults = normalizeSearchResults(item)
  return {
    ...item,
    reasoning_log: reasoning,
    search_results: searchResults,
    __metaOrder: resolveMetaOrder(item, reasoning, searchResults),
  }
}

const isTransientProcessingAssistant = (item: PreviewMessage): boolean =>
  isAssistantMergeCandidate(item) &&
  item.category === 'processing' &&
  item.end === false

const toProcessingTransitionMessage = (item: PreviewMessage): PreviewMessage => {
  const text = getPreviewMessageText(item).trim()
  const thought = (item.thought || '').trim()
  const mergedThought = [thought, text].filter(Boolean).join('\n').trim()
  return {
    ...item,
    category: 'processing',
    message: '',
    thought: mergedThought,
  }
}

const isRoundBoundary = (item: PreviewMessage): boolean =>
  Boolean(item.isSend) || SYSTEM_CATEGORIES.has(item.category)

const hasFinalAnswerInRound = (list: PreviewMessage[]): boolean =>
  list.some((item) => isAnswerMessage(item) || item.category === 'reasoning_answer')

const mergeAssistantResultsIntoToolRunLogs = (
  list: PreviewMessage[]
): PreviewMessage[] => {
  const result: PreviewMessage[] = []
  let currentRound: PreviewMessage[] = []

  const flushRound = () => {
    if (!currentRound.length) return

    const hasFinalAnswer = hasFinalAnswerInRound(currentRound)
    const hasRunLog = currentRound.some((item) =>
      RUN_LOG_CATEGORIES.has(item.category)
    )
    if (!hasRunLog) {
      const roundMessages = hasFinalAnswer
        ? currentRound.filter((item) => item.category !== 'processing')
        : currentRound.map((item) =>
            item.category === 'processing'
              ? toProcessingTransitionMessage(item)
              : item
          )
      result.push(...roundMessages)
      currentRound = []
      return
    }

    const roundOutput: PreviewMessage[] = []
    let lastRunLogIndex = -1

    currentRound.forEach((item) => {
      if (RUN_LOG_CATEGORIES.has(item.category)) {
        roundOutput.push(item)
        lastRunLogIndex = roundOutput.length - 1
        return
      }

      if (item.category === 'processing') {
        if (hasFinalAnswer) return
        roundOutput.push(toProcessingTransitionMessage(item))
        return
      }

      if (isAssistantMergeCandidate(item) && lastRunLogIndex >= 0) {
        if (isAnswerMessage(item) || item.category === 'reasoning_answer') {
          roundOutput.push(item)
          return
        }
        if (item.category === 'processing') {
          roundOutput.push(toProcessingTransitionMessage(item))
          return
        }
        if (hasChartContent(item) || hasFilesContent(item)) {
          roundOutput.push(item)
          return
        }
        // 工具卡仅展示工具节点自身的输入/输出，assistant/processing 文本不并入工具卡
        return
      }

      if (isAssistantMergeCandidate(item)) {
        if (isStandaloneToolInvocationNarration(item)) return
      }

      roundOutput.push(item)
    })
    result.push(...roundOutput)
    currentRound = []
  }

  list.forEach((item) => {
    if (isRoundBoundary(item)) {
      flushRound()
      result.push(item)
      return
    }
    currentRound.push(item)
  })

  flushRound()
  return result
}

export const buildPreviewMessages = (
  list: ChatMessageType[]
): ChatMessageType[] => {
  const prepared = list.map((item) => normalizeMessageMeta(cloneMessage(item)))
  let collapsed: PreviewMessage[] = []

  prepared.forEach((item) => {
    const prev = collapsed[collapsed.length - 1]
    if (!prev) {
      if (isStandaloneToolInvocationNarration(item)) {
        return
      }
      collapsed.push(item)
      return
    }

    if (shouldStripAssistantNarrationBeforeRunLog(prev, item)) {
      collapsed[collapsed.length - 1] = item
      collapsed = stripAssistantPlaceholderBeforeRunLog(collapsed)
      return
    }

    if (shouldDropAssistantAfterRunLog(prev, item)) {
      return
    }

    if (isStandaloneToolInvocationNarration(item)) {
      return
    }

    if (isDuplicateAssistantMessage(prev, item)) {
      return
    }

    if (canMergeAssistantMeta(prev, item)) {
      collapsed[collapsed.length - 1] = mergeAssistantMetaMessage(prev, item)
      return
    }

    if (isAssistantMergeCandidate(prev) && isAssistantMergeCandidate(item)) {
      const prevSearchSig = searchSignature(normalizeSearchResults(prev))
      const currSearchSig = searchSignature(normalizeSearchResults(item))
      const prevReasoning = resolveReasoning(prev).trim()
      const currReasoning = resolveReasoning(item).trim()
      const nextSearchResults =
        prevSearchSig && currSearchSig && prevSearchSig === currSearchSig
          ? []
          : normalizeSearchResults(item)
      const nextReasoning =
        prevReasoning && currReasoning && prevReasoning === currReasoning
          ? ''
          : resolveReasoning(item)

      const nextItem: PreviewMessage = {
        ...item,
        search_results: nextSearchResults,
        reasoning_log: nextReasoning,
        __metaOrder: normalizeMetaOrder(getMetaOrder(item), {
          reasoning: nextReasoning,
          searchResults: nextSearchResults,
        }),
      }

      const hasContent = Boolean(
        getPreviewMessageText(nextItem).trim() ||
          hasFilesContent(nextItem) ||
          hasChartContent(nextItem) ||
          nextReasoning.trim() ||
          nextSearchResults.length > 0
      )
      if (!hasContent) return
      collapsed.push(nextItem)
      return
    }

    collapsed.push(item)
    collapsed = stripAssistantPlaceholderBeforeRunLog(collapsed)
  })

  return mergeAssistantResultsIntoToolRunLogs(collapsed)
}

export const resolvePreviewMetaOrder = (
  item: ChatMessageType
): PreviewMetaOrderItem[] => {
  const reasoning = resolveReasoning(item)
  const searchResults = normalizeSearchResults(item)
  return resolveMetaOrder(item, reasoning, searchResults)
}
