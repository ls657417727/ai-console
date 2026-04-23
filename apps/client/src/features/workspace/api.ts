import { fetchEventSource } from '@microsoft/fetch-event-source'
import appConfig from '@/config/app'
import { getApiBaseURL } from '@/lib/base-ur'
import { getToken } from '@/lib/token'
import {
  agentSquareCollectPost,
  agentSquareDetailGet,
  portalChatConversationDeletePost,
  portalChatConversationRenamePost,
  portalChatAgentHistoryGet,
  portalChatInfoGet,
  portalChatHistoryGet,
  portalHomepageAsrPost,
  portalHomepageFilesPost,
  portalHomepageGenTitlePost,
  portalHomepageGetAssistantModelsGet,
  portalUserCenterCollectChatsGet,
  portalUserCenterCollectPost,
} from '@/servers'
import type {
  WorkspaceAttachmentPreview,
  WorkspaceAssistantModel,
  WorkspaceConversation,
  WorkspaceUploadedFile,
  WorkspaceMessage,
  WorkspaceMessageRole,
  WorkspaceStreamMessage,
  WorkspaceStreamResult,
} from './types'
import i18next from 'i18next'
import type { APIChatCompletion } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

export const HISTORY_PAGE_SIZE = 60
const CHAT_COMPLETION_PATH =
  '/atai-agent-platform/api/portal/v1/homepage/chat/completions'

// isRecord: 判断 is Record 条件是否成立。
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

// pickString: 解析并规范化 pick String 数据。
const pickString = (value: unknown, keys: string[]): string | undefined => {
  if (!isRecord(value)) return undefined
  for (const key of keys) {
    const target = value[key]
    if (typeof target === 'string' && target.trim()) {
      return target.trim()
    }
  }
  return undefined
}

// pickNumber: 解析并规范化 pick Number 数据。
const pickNumber = (value: unknown, keys: string[]): number | undefined => {
  if (!isRecord(value)) return undefined
  for (const key of keys) {
    const target = value[key]
    if (typeof target === 'number' && Number.isFinite(target)) return target
    if (typeof target === 'string' && target.trim()) {
      const parsed = Number(target)
      if (Number.isFinite(parsed)) return parsed
    }
  }
  return undefined
}

// pickBoolean: 解析并规范化 pick Boolean 数据。
const pickBoolean = (value: unknown, keys: string[]): boolean | undefined => {
  if (!isRecord(value)) return undefined
  for (const key of keys) {
    const target = value[key]
    if (typeof target === 'boolean') return target
  }
  return undefined
}

// pickArray: 解析并规范化 pick Array 数据。
const pickArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value
  if (!isRecord(value)) return []

  const candidates = [
    value.list,
    value.items,
    value.records,
    value.rows,
    value.content,
    value.data,
  ]

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate
  }

  return []
}

// tryParseJson: 处理 try Parse Json 相关业务逻辑。
const tryParseJson = (value: string): unknown => {
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

// normalizeToArray: 解析并规范化 normalize To Array 数据。
const normalizeToArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = tryParseJson(value)
    return Array.isArray(parsed) ? parsed : []
  }
  return []
}

type WorkspaceWebSearchItem = {
  title: string
  url: string
  snippet?: string
  thumbnail?: string
  site_name?: string
}

const SEARCH_RESULT_KEYS = [
  'search_result',
  'searchResult',
  'search_results',
  'searchResults',
] as const

// normalizeWebSearchItem: 解析并规范化 normalize Web Search Item 数据。
const normalizeWebSearchItem = (
  value: unknown
): WorkspaceWebSearchItem | null => {
  if (!isRecord(value)) return null

  const title = pickString(value, ['title', 'name'])
  const url = pickString(value, ['url', 'link'])
  if (!title && !url) return null

  const snippet = pickString(value, ['snippet', 'summary', 'content', 'desc'])
  const thumbnail = pickString(value, ['thumbnail', 'thumb', 'image'])
  const siteName = pickString(value, ['site_name', 'siteName', 'source'])

  return {
    title: title || url || '',
    url: url || '',
    ...(snippet ? { snippet } : {}),
    ...(thumbnail ? { thumbnail } : {}),
    ...(siteName ? { site_name: siteName } : {}),
  }
}

// dedupeWebSearchItems: 处理 dedupe Web Search Items 相关业务逻辑。
const dedupeWebSearchItems = (
  list: WorkspaceWebSearchItem[]
): WorkspaceWebSearchItem[] => {
  if (!list.length) return []
  const seen = new Set<string>()
  const result: WorkspaceWebSearchItem[] = []
  for (const item of list) {
    const key = `${item.url}::${item.title}`
    if (seen.has(key)) continue
    seen.add(key)
    result.push(item)
  }
  return result
}

// parseWebSearchItems: 解析并规范化 parse Web Search Items 数据。
const parseWebSearchItems = (value: unknown): WorkspaceWebSearchItem[] =>
  dedupeWebSearchItems(
    normalizeToArray(value)
      .map(normalizeWebSearchItem)
      .filter((item): item is WorkspaceWebSearchItem => Boolean(item))
  )

// mergeWebSearchItems: 处理 merge Web Search Items 相关业务逻辑。
const mergeWebSearchItems = (
  ...lists: WorkspaceWebSearchItem[][]
): WorkspaceWebSearchItem[] => dedupeWebSearchItems(lists.flat())

// extractWebSearchItems: 解析并规范化 extract Web Search Items 数据。
const extractWebSearchItems = (value: unknown): WorkspaceWebSearchItem[] => {
  if (!isRecord(value)) return []
  const result: WorkspaceWebSearchItem[] = []
  for (const key of SEARCH_RESULT_KEYS) {
    result.push(...parseWebSearchItems(value[key]))
  }
  return dedupeWebSearchItems(result)
}

// appendWebSearchMarkdownContent: 处理 append Web Search Markdown Content 相关业务逻辑。
const appendWebSearchMarkdownContent = (
  content: string,
  webSearchItems: WorkspaceWebSearchItem[]
): string => {
  const normalizedItems = dedupeWebSearchItems(webSearchItems)
  if (!normalizedItems.length) return content
  if ((content || '').includes(':::web')) return content

  const webBlock = `:::web\n${JSON.stringify(normalizedItems)}\n:::`
  const base = content.trim()
  return base ? `${base}\n\n${webBlock}` : webBlock
}

// parseAttachmentList: 解析并规范化 parse Attachment List 数据。
const parseAttachmentList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = tryParseJson(value)
    return Array.isArray(parsed) ? parsed : []
  }
  return []
}

// parseAttachmentItem: 解析并规范化 parse Attachment Item 数据。
const parseAttachmentItem = (
  value: unknown,
  fallbackName?: string
): WorkspaceAttachmentPreview | null => {
  if (typeof value === 'string' && value.trim()) {
    return {
      id: value,
      name: fallbackName || value,
      path: value,
    }
  }

  if (!isRecord(value)) return null

  const name = pickString(value, [
    'name',
    'file_name',
    'filename',
    'title',
    'fileName',
  ])
  const path = pickString(value, [
    'path',
    'filepath',
    'file_path',
    'filePath',
    'file_url',
    'fileUrl',
    'url',
  ])
  const id = pickString(value, ['id', 'file_id', 'fileId']) || path || name
  if (!id) return null

  return {
    id,
    name: name || fallbackName || path || id,
    size: pickNumber(value, ['size', 'file_size']),
    type: pickString(value, ['type', 'mime_type', 'mimeType']),
    path,
    url: pickString(value, ['url', 'file_url', 'fileUrl']) || path,
  }
}

// parseMessageAttachments: 解析并规范化 parse Message Attachments 数据。
const parseMessageAttachments = (value: unknown): WorkspaceAttachmentPreview[] => {
  if (!isRecord(value)) return []

  const files = parseAttachmentList(value.files)
  if (files.length) {
    return files
      .map((item, index) => parseAttachmentItem(item, `file-${index + 1}`))
      .filter((item): item is WorkspaceAttachmentPreview => Boolean(item))
  }

  const messageObj = isRecord(value.message) ? value.message : null
  const messageFiles = parseAttachmentList(messageObj?.files)
  if (messageFiles.length) {
    return messageFiles
      .map((item, index) => parseAttachmentItem(item, `file-${index + 1}`))
      .filter((item): item is WorkspaceAttachmentPreview => Boolean(item))
  }

  const directPath = pickString(value, [
    'path',
    'filepath',
    'file_path',
    'filePath',
    'file_url',
    'fileUrl',
    'url',
  ])
  if (directPath) {
    const attachment =
      parseAttachmentItem(value, directPath.split('/').pop()) || {
        id: directPath,
        name: directPath.split('/').pop() || directPath,
        path: directPath,
        url: directPath,
      }
    return [attachment]
  }

  if (messageObj) {
    const messagePath = pickString(messageObj, [
      'path',
      'filepath',
      'file_path',
      'filePath',
      'file_url',
      'fileUrl',
      'url',
    ])
    if (messagePath) {
      const attachment =
        parseAttachmentItem(messageObj, messagePath.split('/').pop()) || {
          id: messagePath,
          name: messagePath.split('/').pop() || messagePath,
          path: messagePath,
          url: messagePath,
        }
      return [attachment]
    }
  }

  return []
}

// parseWorkspaceError: 解析并规范化 parse Workspace Error 数据。
const parseWorkspaceError = (error: unknown, fallback: string): Error => {

  if (error instanceof Error) return error
  if (typeof error === 'string' && error.trim()) return new Error(error)
  if (isRecord(error)) {
    const message = pickString(error, [
      'message',
      'status_message',
      'detail',
      'msg',
    ])
    if (message) return new Error(message)
  }
  return new Error(fallback)
}

// parseModelItem: 解析并规范化 parse Model Item 数据。
const parseModelItem = (value: unknown): WorkspaceAssistantModel | null => {
  const modelId = pickNumber(value, ['modelId', 'model_id', 'id'])
  const modelName = pickString(value, ['modelName', 'model_name', 'name'])
  if (!modelId || !modelName) return null
  const defaultModel =
    pickBoolean(value, ['default', 'isDefault', 'is_default']) ?? false
  return { modelId, modelName, default: defaultModel }
}

// parseConversationItem: 解析并规范化 parse Conversation Item 数据。
const parseConversationItem = (value: unknown): WorkspaceConversation | null => {
  const conversationId = pickString(value, [
    'conversationId',
    'conversation_id',
    'chatId',
    'chat_id',
  ])
  if (!conversationId) return null

  const title =
    pickString(value, ['title', 'flowName', 'flow_name', 'name']) ||
    conversationId

  return {
    conversationId,
    title,
    flowId: pickNumber(value, ['flowId', 'flow_id']) ?? 0,
    flowLogo: pickString(value, ['flowLogo', 'flow_logo']),
    flowType: pickNumber(value, ['flowType', 'flow_type']),
    createTime: pickString(value, ['createTime', 'create_time', 'created_time']),
    updateTime: pickString(value, ['updateTime', 'update_time', 'updated_time']),
    isCollect: pickBoolean(value, ['isCollect', 'is_collect']) ?? false,
  }
}

// parseMessageRole: 解析并规范化 parse Message Role 数据。
const parseMessageRole = (value: unknown): WorkspaceMessageRole => {
  const isBot = pickBoolean(value, ['isBot', 'is_bot'])
  if (isBot === true) return 'assistant'
  if (isBot === false) return 'user'

  const sender = pickString(value, ['sender'])?.toLowerCase()
  if (sender === 'user') return 'user'
  if (sender === 'system') return 'system'
  return 'assistant'
}

// buildThinkingMarkdownContent: 构建 build Thinking Markdown Content 所需的数据结构。
const buildThinkingMarkdownContent = (answer: string, reasoning: string) => {
  if (!reasoning.trim()) return answer
  return answer
    ? `:::thinking\n${reasoning}\n:::\n${answer}`
    : `:::thinking\n${reasoning}\n:::`
}

type ParsedStructuredMessageContent = {
  answerText: string
  reasoningText: string
  webSearchItems: WorkspaceWebSearchItem[]
}

// parseStructuredMessageContent: 解析并规范化 parse Structured Message Content 数据。
const parseStructuredMessageContent = (
  value: unknown
): ParsedStructuredMessageContent => {
  const list = normalizeToArray(value)
  if (!list.length) {
    return {
      answerText: '',
      reasoningText: '',
      webSearchItems: [],
    }
  }

  const reasoningChunks: string[] = []
  const answerChunks: string[] = []
  const webSearchItems: WorkspaceWebSearchItem[] = []

  for (const item of list) {
    if (!isRecord(item)) continue

    const itemType = pickString(item, ['type', 'category'])?.toLowerCase()
    const itemWebSearchItems = extractWebSearchItems(item)
    if (itemWebSearchItems.length) {
      webSearchItems.push(...itemWebSearchItems)
    }

    if (itemType === 'search_result') {
      if (!itemWebSearchItems.length) {
        const directItem = normalizeWebSearchItem(item)
        if (directItem) {
          webSearchItems.push(directItem)
        }
      }
      continue
    }

    const thinkText = pickString(item, ['think'])
    const text = pickString(item, ['text', 'message', 'content'])
    const chunk = thinkText || text
    if (!chunk) continue

    if (itemType === 'think' || thinkText) {
      reasoningChunks.push(chunk)
      continue
    }

    answerChunks.push(chunk)
  }

  return {
    answerText: answerChunks.join(''),
    reasoningText: reasoningChunks.join(''),
    webSearchItems: dedupeWebSearchItems(webSearchItems),
  }
}

// parseMessageContent: 解析并规范化 parse Message Content 数据。
const parseMessageContent = (value: unknown): string => {
  if (!isRecord(value)) return ''
  const rootWebSearchItems = extractWebSearchItems(value)
  const direct = pickString(value, ['text', 'content', 'message', 'msg', 'output', 'answer'])
  if (direct) {
    return appendWebSearchMarkdownContent(direct, rootWebSearchItems)
  }

  const message = value.message
  if (typeof message === 'string') {
    return appendWebSearchMarkdownContent(message, rootWebSearchItems)
  }
  if (isRecord(message)) {
    const messageWebSearchItems = mergeWebSearchItems(
      rootWebSearchItems,
      extractWebSearchItems(message)
    )
    const structured = parseStructuredMessageContent(message.content)
    if (
      structured.answerText ||
      structured.reasoningText ||
      structured.webSearchItems.length
    ) {
      const mergedWebSearchItems = mergeWebSearchItems(
        structured.webSearchItems,
        messageWebSearchItems
      )
      return appendWebSearchMarkdownContent(
        buildThinkingMarkdownContent(
          structured.answerText,
          structured.reasoningText
        ),
        mergedWebSearchItems
      )
    }
    const messageText =
      pickString(message, ['text', 'content', 'msg', 'output', 'answer']) || ''
    if (messageText || messageWebSearchItems.length) {
      return appendWebSearchMarkdownContent(messageText, messageWebSearchItems)
    }
  }

  const structured = parseStructuredMessageContent(value.content)
  if (
    structured.answerText ||
    structured.reasoningText ||
    structured.webSearchItems.length ||
    rootWebSearchItems.length
  ) {
    return appendWebSearchMarkdownContent(
      buildThinkingMarkdownContent(structured.answerText, structured.reasoningText),
      mergeWebSearchItems(structured.webSearchItems, rootWebSearchItems)
    )
  }
  if (rootWebSearchItems.length) {
    return appendWebSearchMarkdownContent('', rootWebSearchItems)
  }
  return ''
}

// parseWorkspaceMessage: 解析并规范化 parse Workspace Message 数据。
export const parseWorkspaceMessage = (value: unknown): WorkspaceMessage | null => {
  if (!isRecord(value)) return null

  const rawId =
    pickNumber(value, ['id', 'messageId', 'message_id']) ??
    pickString(value, ['id', 'messageId', 'message_id']) ??
    null
  const content = parseMessageContent(value)
  const messageObj = isRecord(value.message) ? value.message : null
  const category =
    pickString(value, ['category', 'type']) ||
    pickString(messageObj, ['category', 'type']) ||
    (content.includes(':::thinking') ? 'think' : undefined)
  const role = parseMessageRole(value)
  const attachments = parseMessageAttachments(value)
  if (!content && !category && !attachments.length) return null

  const messageId =
    rawId === null ? `local-${Math.random().toString(36).slice(2)}` : String(rawId)

  return {
    id: messageId,
    rawId,
    role,
    content,
    category,
    conversationId: pickString(value, [
      'conversationId',
      'conversation_id',
      'chatId',
      'chat_id',
    ]),
    sender: pickString(value, ['sender']),
    source: pickNumber(value, ['source']),
    extra: pickString(value, ['extra']),
    liked:
      pickNumber(value, ['liked']) ??
      pickBoolean(value, ['liked']) ??
      undefined,
    createdAt: pickString(value, ['createTime', 'create_time', 'createdAt']),
    attachments,
  }
}

// getDeltaContentItems: 读取并返回 get Delta Content Items 结果。
const getDeltaContentItems = (value: unknown): unknown[] => {
  if (!isRecord(value)) return []

  const dataObj = isRecord(value.data) ? value.data : null
  const nestedDelta = dataObj && isRecord(dataObj.delta) ? dataObj.delta : null
  const directDelta = isRecord(value.delta) ? value.delta : null

  const candidates: unknown[] = [
    nestedDelta?.content,
    dataObj?.content,
    directDelta?.content,
  ]

  for (const candidate of candidates) {
    const normalized = normalizeToArray(candidate)
    if (normalized.length) return normalized
  }

  return []
}

// pickChunkFromUnknown: 解析并规范化 pick Chunk From Unknown 数据。
const pickChunkFromUnknown = (
  value: unknown,
  preferredKeys: readonly string[]
): string => {
  if (typeof value === 'string' && value) return value
  if (!isRecord(value)) return ''
  return pickString(value, [...preferredKeys, 'text', 'think', 'message', 'content']) || ''
}

// parseStreamMessage: 解析并规范化 parse Stream Message 数据。
const parseStreamMessage = (value: unknown): WorkspaceStreamMessage | undefined => {
  if (!isRecord(value)) return undefined
  const messageObj = isRecord(value.message) ? value.message : null
  const text = parseMessageContent(value)

  const files = Array.isArray(value.files)
    ? value.files
      .map((item, index) => parseAttachmentItem(item, `file-${index + 1}`))
      .filter((item): item is WorkspaceAttachmentPreview => Boolean(item))
    : undefined

  return {
    messageId: pickString(value, ['messageId', 'message_id', 'id']),
    conversationId: pickString(value, [
      'conversationId',
      'conversation_id',
      'chatId',
      'chat_id',
    ]),
    sender: pickString(value, ['sender']),
    text: text || undefined,
    type: pickString(value, ['type']) || pickString(messageObj, ['type']),
    category:
      pickString(value, ['category', 'type']) ||
      pickString(messageObj, ['category', 'type']),
    error: pickBoolean(value, ['error']),
    createdAt: pickString(value, ['createdAt', 'createTime']),
    files,
  }
}

// extractDeltaText: 解析并规范化 extract Delta Text 数据。
const extractDeltaText = (value: unknown, key: 'text' | 'think'): string => {
  const content = getDeltaContentItems(value)
  if (!content.length) return ''

  const chunks: string[] = []
  for (const item of content) {
    if (!isRecord(item)) continue

    const itemType = pickString(item, ['type', 'category'])?.toLowerCase()
    if (key === 'text' && itemType === 'think') continue
    if (key === 'think' && itemType && itemType !== 'think') continue

    const candidateKeys =
      key === 'think'
        ? (['think', 'text', 'message', 'content'] as const)
        : (['text', 'message', 'content'] as const)

    for (const candidateKey of candidateKeys) {
      const chunk = pickChunkFromUnknown(item[candidateKey], candidateKeys)
      if (chunk) {
        chunks.push(chunk)
        break
      }
    }
  }

  if (chunks.length) return chunks.join('')

  if (!isRecord(value)) return ''
  const fallback =
    key === 'think'
      ? pickChunkFromUnknown(value, ['think']) ||
      pickChunkFromUnknown(value.data, ['think']) ||
      pickChunkFromUnknown(value.delta, ['think'])
      : pickChunkFromUnknown(value, ['text']) ||
      pickChunkFromUnknown(value.data, ['text']) ||
      pickChunkFromUnknown(value.delta, ['text'])

  return fallback
}

// extractDeltaType: 解析并规范化 extract Delta Type 数据。
const extractDeltaType = (value: unknown): string | undefined => {
  const content = getDeltaContentItems(value)
  if (!content.length) return undefined

  for (const item of content) {
    if (!isRecord(item)) continue
    const type = pickString(item, ['type', 'category'])?.toLowerCase()
    if (type) return type
  }
  return undefined
}

// extractDeltaSearchResults: 解析并规范化 extract Delta Search Results 数据。
const extractDeltaSearchResults = (
  value: unknown
): WorkspaceWebSearchItem[] => {
  const content = getDeltaContentItems(value)
  if (content.length) {
    const webSearchItems: WorkspaceWebSearchItem[] = []

    for (const item of content) {
      if (!isRecord(item)) continue

      const itemType = pickString(item, ['type', 'category'])?.toLowerCase()
      if (itemType && itemType !== 'search_result') continue

      const itemWebSearchItems = extractWebSearchItems(item)
      if (itemWebSearchItems.length) {
        webSearchItems.push(...itemWebSearchItems)
        continue
      }

      if (itemType === 'search_result') {
        const directItem = normalizeWebSearchItem(item)
        if (directItem) webSearchItems.push(directItem)
      }
    }

    if (webSearchItems.length) {
      return dedupeWebSearchItems(webSearchItems)
    }
  }

  if (!isRecord(value)) return []
  return mergeWebSearchItems(
    extractWebSearchItems(value),
    extractWebSearchItems(value.data),
    extractWebSearchItems(value.delta)
  )
}

// buildApiUrl: 构建 build Api Url 所需的数据结构。
const buildApiUrl = (path: string) => {
  const base = (getApiBaseURL() || '').replace(/\/$/, '')
  return `${base}${path}`
}

// extractWorkspaceErrorMessage: 解析并规范化 extract Workspace Error Message 数据。
export const extractWorkspaceErrorMessage = (error: unknown, fallback: string) =>
  parseWorkspaceError(error, fallback).message

// fetchWorkspaceModels: 执行 fetch Workspace Models 相关请求或数据操作。
export const fetchWorkspaceModels = async (): Promise<WorkspaceAssistantModel[]> => {
  const { data, error } = await portalHomepageGetAssistantModelsGet()
  if (error) return []

  return (Array.isArray(data) ? data : [])
    .map(parseModelItem)
    .filter((item): item is WorkspaceAssistantModel => Boolean(item))
}

// sortWorkspaceConversations: 处理 sort Workspace Conversations 相关业务逻辑。
const sortWorkspaceConversations = (list: WorkspaceConversation[]) =>
  list.sort((a, b) => {
    const left = a.updateTime ? new Date(a.updateTime).getTime() : 0
    const right = b.updateTime ? new Date(b.updateTime).getTime() : 0
    return right - left
  })

// parseConversationList: 解析并规范化 parse Conversation List 数据。
const parseConversationList = (data: unknown) =>
  pickArray(data)
    .map(parseConversationItem)
    .filter((item): item is WorkspaceConversation => Boolean(item))

// parseConversationInfo: 解析并规范化 parse Conversation Info 数据。
const parseConversationInfo = (data: unknown): WorkspaceConversation | null => {
  const direct = parseConversationItem(data)
  if (direct) return direct
  if (!isRecord(data)) return null

  const nestedCandidates: unknown[] = [data.data, data.session, data.chat]
  for (const candidate of nestedCandidates) {
    const parsed = parseConversationItem(candidate)
    if (parsed) return parsed
  }

  return null
}

type FetchWorkspaceConversationsOptions = {
  page?: number
  limit?: number
  all?: boolean
  maxPages?: number
  flowId?: number
}

// fetchWorkspaceConversations: 执行 fetch Workspace Conversations 相关请求或数据操作。
export const fetchWorkspaceConversations = async ({
  page = 1,
  limit = 10,
  all = false,
  maxPages = 50,
  flowId,
}: FetchWorkspaceConversationsOptions = {}): Promise<WorkspaceConversation[]> => {
  // buildConversationListParams: 构建 build Conversation List Params 所需的数据结构。
  const buildConversationListParams = (currentPage: number) =>
    ({
      page: currentPage,
      limit,
      ...(flowId === undefined ? {} : { flow_id: flowId }),
    }) as Parameters<typeof portalChatAgentHistoryGet>[0]

  if (!all) {
    const { data, error } = await portalChatAgentHistoryGet(
      buildConversationListParams(page)
    )
    if (error) return []
    return sortWorkspaceConversations(parseConversationList(data))
  }

  const merged: WorkspaceConversation[] = []
  const seen = new Set<string>()
  let currentPage = page

  for (let index = 0; index < maxPages; index += 1) {
    const { data, error } = await portalChatAgentHistoryGet(
      buildConversationListParams(currentPage)
    )
    if (error) break

    const pageList = parseConversationList(data)
    if (!pageList.length) break

    pageList.forEach((item) => {
      if (seen.has(item.conversationId)) return
      seen.add(item.conversationId)
      merged.push(item)
    })

    if (pageList.length < limit) break
    currentPage += 1
  }

  return sortWorkspaceConversations(merged)
}

// fetchWorkspaceConversationInfo: 执行 fetch Workspace Conversation Info 相关请求或数据操作。
export const fetchWorkspaceConversationInfo = async (
  conversationId: string
): Promise<WorkspaceConversation | null> => {
  const { data, error } = await portalChatInfoGet({
    chat_id: conversationId,
  })
  if (error) return null
  return parseConversationInfo(data)
}

export type WorkspaceHistoryPageResult = {
  messages: WorkspaceMessage[]
  total?: number
  pageSize: number
  current: number
  hasMore: boolean
}

type FetchWorkspaceHistoryPageOptions = {
  conversationId: string
  flowId: number
  current?: number
  pageSize?: number
}

// sortWorkspaceMessages: 处理 sort Workspace Messages 相关业务逻辑。
const sortWorkspaceMessages = (list: WorkspaceMessage[]) =>
  list.sort((a, b) => {
    const left = a.createdAt ? new Date(a.createdAt).getTime() : 0
    const right = b.createdAt ? new Date(b.createdAt).getTime() : 0
    if (left && right && left !== right) return left - right
    const leftId = Number(a.rawId ?? a.id)
    const rightId = Number(b.rawId ?? b.id)
    if (Number.isFinite(leftId) && Number.isFinite(rightId)) {
      return leftId - rightId
    }
    return String(a.id).localeCompare(String(b.id), 'en')
  })

// fetchWorkspaceHistoryPage: 执行 fetch Workspace History Page 相关请求或数据操作。
export const fetchWorkspaceHistoryPage = async ({
  conversationId,
  flowId,
  current = 1,
  pageSize = HISTORY_PAGE_SIZE,
}: FetchWorkspaceHistoryPageOptions): Promise<WorkspaceHistoryPageResult> => {
  const { data, error } = await portalChatHistoryGet({
    chat_id: conversationId,
    flow_id: flowId,
    page_size: pageSize,
    current,
  })
  if (error) {
    return {
      messages: [],
      pageSize,
      current,
      hasMore: false,
    }
  }

  const parsed = (Array.isArray(data?.content) ? data.content : [])
    .map(parseWorkspaceMessage)
    .filter((item): item is WorkspaceMessage => Boolean(item))
  const pageInfo =
    data && isRecord(data.page) ? (data.page as Record<string, unknown>) : null
  const total = pageInfo ? pickNumber(pageInfo, ['total']) : undefined
  const normalizedPageSize =
    (pageInfo ? pickNumber(pageInfo, ['size']) : undefined) ?? pageSize
  const hasMore =
    typeof total === 'number'
      ? current * normalizedPageSize < total
      : parsed.length >= normalizedPageSize

  return {
    messages: sortWorkspaceMessages(parsed),
    total,
    pageSize: normalizedPageSize,
    current,
    hasMore,
  }
}

// fetchWorkspaceHistory: 执行 fetch Workspace History 相关请求或数据操作。
export const fetchWorkspaceHistory = async (
  conversationId: string,
  flowId: number
): Promise<WorkspaceMessage[]> => {
  const result = await fetchWorkspaceHistoryPage({
    conversationId,
    flowId,
  })
  return result.messages
}

// normalizeUploadPayload: 解析并规范化 normalize Upload Payload 数据。
const normalizeUploadPayload = (
  value: unknown,
  file: File,
  fallbackFileId: string
): WorkspaceUploadedFile => {
  const payload = isRecord(value)
    ? (isRecord(value.data) ? value.data : value)
    : {}

  const path = pickString(payload, [
    'path',
    'filepath',
    'file_path',
    'filePath',
    'file_url',
  ])
  const name =
    pickString(payload, ['name', 'file_name', 'fileName', 'filename']) ||
    file.name
  const fileId =
    pickString(payload, ['id', 'file_id', 'fileId']) || path || fallbackFileId
  const url = pickString(payload, ['url', 'file_url', 'fileUrl']) || path
  const mergedPayload: Record<string, unknown> = {
    ...payload,
    file_id:
      pickString(payload, ['file_id', 'fileId', 'id']) || fileId || fallbackFileId,
    file_name: pickString(payload, ['file_name', 'fileName']) || name,
  }

  if (!pickString(payload, ['path', 'filepath', 'file_path', 'filePath']) && path) {
    mergedPayload.path = path
  }

  return {
    id: fileId,
    name,
    size: file.size,
    type: file.type || undefined,
    path,
    url,
    payload: mergedPayload,
  }
}

// extractAsrText: 解析并规范化 extract Asr Text 数据。
const extractAsrText = (value: unknown): string => {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (!isRecord(value)) return ''

  const direct = pickString(value, [
    'text',
    'result',
    'content',
    'message',
    'transcript',
    'answer',
  ])
  if (direct) return direct

  const candidates: unknown[] = [value.data, value.result, value.output]
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim()
    }
    if (!isRecord(candidate)) continue
    const nested = pickString(candidate, [
      'text',
      'result',
      'content',
      'message',
      'transcript',
      'answer',
    ])
    if (nested) return nested
  }

  return ''
}

// extractAsrErrorMessage: 解析并规范化 extract Asr Error Message 数据。
const extractAsrErrorMessage = (value: unknown): string => {
  if (typeof value === 'string' && value.trim()) return value.trim()
  if (!isRecord(value)) return ''

  const direct = pickString(value, [
    'message',
    'msg',
    'detail',
    'error',
    'status_message',
  ])
  if (direct) return direct

  const nestedCandidates: unknown[] = [value.data, value.error, value.detail]
  for (const candidate of nestedCandidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim()
    }
    if (!isRecord(candidate)) continue
    const nested = pickString(candidate, [
      'message',
      'msg',
      'detail',
      'error',
      'status_message',
    ])
    if (nested) return nested
  }

  return ''
}

// transcribeWorkspaceAudio: 处理 transcribe Workspace Audio 相关业务逻辑。
export const transcribeWorkspaceAudio = async (
  file: Blob
): Promise<{ text: string | null; error?: string }> => {
  const { error, data } = await portalHomepageAsrPost({ file })
  if (!error) {
    const text = extractAsrText(data)
    return { text: text || null }
  }
  return { text: null, error: error }
}

// uploadWorkspaceFile: 执行 upload Workspace File 相关请求或数据操作。
export const uploadWorkspaceFile = async (
  file: File,
  options?: {
    onProgress?: (progress: number) => void
  }
): Promise<WorkspaceUploadedFile | null> => {
  const uploadId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const { data, error } = await portalHomepageFilesPost(
    {
      file,
      file_id: uploadId,
    },
    {
      onUploadProgress(progressEvent) {
        const total = progressEvent.total
        if (!total || total <= 0) return
        const progress = Math.min(
          95,
          Math.max(0, Math.round((progressEvent.loaded / total) * 100))
        )
        options?.onProgress?.(progress)
      },
    }
  )
  if (error) return null

  return normalizeUploadPayload(data, file, uploadId)
}

// renameWorkspaceConversation: 执行 rename Workspace Conversation 相关请求或数据操作。
export const renameWorkspaceConversation = async (
  conversationId: string,
  title: string
) => {
  const { error } = await portalChatConversationRenamePost({
    chat_id: conversationId,
    name: title.trim(),
  })
  return !error
}

// deleteWorkspaceConversation: 执行 delete Workspace Conversation 相关请求或数据操作。
export const deleteWorkspaceConversation = async (conversationId: string) => {
  const { error } = await portalChatConversationDeletePost({
    chat_id: conversationId,
  })
  return !error
}

// collectWorkspaceConversation: 执行 collect Workspace Conversation 相关请求或数据操作。
export const collectWorkspaceConversation = async (
  conversationId: string,
  action: boolean
) => {
  const payload = {
    chat_id: conversationId,
    action,
  } as unknown as Parameters<typeof portalUserCenterCollectPost>[0]
  const { error } = await portalUserCenterCollectPost(payload)
  return !error
}

// collectWorkspaceAgent: 执行 collect Workspace Agent 相关请求或数据操作。
export const collectWorkspaceAgent = async (
  flowId: number,
  flowType: number
) => {
  const { error } = await agentSquareCollectPost({
    flowId,
    flowType,
  })
  return !error
}

// fetchWorkspaceAgentCollected: 查询当前智能体是否已被收藏，供新对话页复用收藏状态。
export const fetchWorkspaceAgentCollected = async (
  flowId: number,
  flowType: number
): Promise<boolean> => {
  const { data, error } = await agentSquareDetailGet({
    flow_id: flowId,
    flow_type: flowType,
  })
  if (error || !data || !isRecord(data)) return false
  return pickBoolean(data, ['isCollected', 'isCollect', 'is_collect']) ?? false
}

// generateWorkspaceConversationTitle: 构建 generate Workspace Conversation Title 所需的数据结构。
export const generateWorkspaceConversationTitle = async (
  conversationId: string
): Promise<string | undefined> => {
  const { data, error } = await portalHomepageGenTitlePost({ conversationId })
  if (error) return undefined

  if (typeof data === 'string' && data.trim()) return data.trim()
  if (isRecord(data)) {
    return pickString(data, ['title', 'name', 'conversationTitle'])
  }
  return undefined
}

type StreamWorkspaceCompletionParams = {
  conversationId?: string
  activeConversationId?: string
  modelId: number
  text: string
  files?: Record<string, unknown>[]
  overrideParentMessageId?: number
  searchEnabled?: boolean
  knowledgeEnabled?: boolean
  deepThinkingEnabled?: boolean
  signal?: AbortSignal
  onMessageDelta?: (chunk: string) => void
  onReasoningDelta?: (chunk: string) => void
}

// streamWorkspaceCompletion: 处理 stream Workspace Completion 相关业务逻辑。
export const streamWorkspaceCompletion = async ({
  conversationId,
  activeConversationId,
  modelId,
  text,
  files,
  overrideParentMessageId,
  searchEnabled,
  knowledgeEnabled,
  deepThinkingEnabled,
  signal,
  onMessageDelta,
  onReasoningDelta,
}: StreamWorkspaceCompletionParams): Promise<WorkspaceStreamResult> => {
  const requestPayload: APIChatCompletion = {
    clientTimestamp: new Date().toISOString(),
    conversationId,
    model: modelId,
    text,
    files: files?.length ? files : undefined,
    // overrideParentMessageId,
    search_enabled: searchEnabled || undefined,
    knowledge_enabled: knowledgeEnabled || undefined,
    deep_thinking: deepThinkingEnabled,
  }

  const token = getToken()
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
    'app-id': 'app-0001',
  }
  if (token) {
    headers[appConfig.localStorage.tokenKey] = token
  }

  const controller = new AbortController()
  let assistantText = ''
  let reasoningText = ''
  let streamWebSearchItems: WorkspaceWebSearchItem[] = []
  let finalPayload:
    | {
      conversationId?: string
      title?: string
      requestMessage?: WorkspaceStreamMessage
      responseMessage?: WorkspaceStreamMessage
    }
    | undefined
  let streamResponseType: string | undefined
  let streamResponseMessage: WorkspaceStreamMessage | undefined
  let streamError: Error | null = null
  let streamFinished = false
  // onAbort: 处理 on Abort 相关业务逻辑。
  const onAbort = () => {
    controller.abort()
  }

  if (signal) {
    if (signal.aborted) {
      onAbort()
    } else {
      signal.addEventListener('abort', onAbort, { once: true })
    }
  }

  try {
    await fetchEventSource(buildApiUrl(CHAT_COMPLETION_PATH), {
      method: 'POST',
      headers,
      body: JSON.stringify(requestPayload),
      signal: controller.signal,
      openWhenHidden: true,
      // onopen: 处理 onopen 相关业务逻辑。
      async onopen(response) {
        if (!response.ok) {
          // throw new Error(`网络或服务器错误${response.status}`)
          throw new Error(`网络或服务器错误`)
        }
      },
      // onmessage: 处理 onmessage 相关业务逻辑。
      onmessage(event) {
        if (!event.data) return

        let payload: unknown
        try {
          payload = JSON.parse(event.data)
        } catch {
          return
        }

        if (!isRecord(payload)) return

        const deltaType = extractDeltaType(payload)
        if (deltaType) {
          streamResponseType = deltaType
        }
        const deltaWebSearchItems = extractDeltaSearchResults(payload)
        if (deltaWebSearchItems.length) {
          streamWebSearchItems = mergeWebSearchItems(
            streamWebSearchItems,
            deltaWebSearchItems
          )
        }

        const statusCode = pickNumber(payload, ['status_code', 'statusCode'])
        if (typeof statusCode === 'number' && statusCode >= 400) {
          streamError = parseWorkspaceError(payload, i18next.t('page.workspace.chatFaild'))
          streamFinished = true
          controller.abort()
          return
        }

        if (payload.final === true) {
          const conversation = isRecord(payload.conversation)
            ? payload.conversation
            : undefined
          const requestMessage = parseStreamMessage(payload.requestMessage)
          const parsedResponseMessage = parseStreamMessage(payload.responseMessage)
          const responseType =
            parsedResponseMessage?.type ||
            parsedResponseMessage?.category ||
            streamResponseType
          const responseText = appendWebSearchMarkdownContent(
            parsedResponseMessage?.text || '',
            streamWebSearchItems
          )
          streamResponseMessage = parsedResponseMessage
            ? {
              ...parsedResponseMessage,
              text: responseText || parsedResponseMessage.text,
              type: parsedResponseMessage.type || responseType,
              category: parsedResponseMessage.category || responseType,
            }
            : responseType || responseText
              ? {
                ...(responseText ? { text: responseText } : {}),
                ...(responseType
                  ? { type: responseType, category: responseType }
                  : {}),
              }
              : undefined
          finalPayload = {
            conversationId:
              pickString(conversation, ['conversationId', 'conversation_id']) ||
              pickString(payload, ['conversationId', 'conversation_id']),
            title:
              pickString(conversation, ['title']) ||
              pickString(payload, ['title']),
            requestMessage,
            responseMessage: streamResponseMessage,
          }
          streamFinished = true
          controller.abort()
          return
        }

        const eventType = pickString(payload, ['event'])
        if (eventType === 'on_message_delta') {
          const messageChunk = extractDeltaText(payload, 'text')
          if (messageChunk) {
            assistantText += messageChunk
            onMessageDelta?.(messageChunk)
          }

          const reasoningChunk = extractDeltaText(payload, 'think')
          if (reasoningChunk) {
            reasoningText += reasoningChunk
            onReasoningDelta?.(reasoningChunk)
          }
          return
        }

        if (eventType === 'on_reasoning_delta') {
          const chunk = extractDeltaText(payload, 'think')
          if (chunk) {
            reasoningText += chunk
            onReasoningDelta?.(chunk)
          }
        }
      },
      // onclose: 处理 onclose 相关业务逻辑。
      onclose() {
        if (!streamFinished && !controller.signal.aborted) {
          throw new Error(i18next.t('page.workspace.chatCloseError'))
        }
      },
      // onerror: 处理 onerror 相关业务逻辑。
      onerror(error) {
        if (controller.signal.aborted) return
        streamError = parseWorkspaceError(error, i18next.t('page.workspace.chatFaild'))
        throw error
      },
    })
  } catch (error) {
    const abortError =
      isRecord(error) && pickString(error, ['name']) === 'AbortError'

    if (abortError) {
      if (streamFinished) {
        // Stream already reached final event and aborted itself to close the connection.
      } else if (signal?.aborted || controller.signal.aborted) {
        const fallbackResponseMessage =
          streamResponseMessage ||
          (streamResponseType
            ? { type: streamResponseType, category: streamResponseType }
            : undefined)
        const assistantTextWithWebSearch = appendWebSearchMarkdownContent(
          assistantText.trim(),
          streamWebSearchItems
        ).trim()
        return {
          conversationId: finalPayload?.conversationId || conversationId,
          title: finalPayload?.title,
          requestMessage: finalPayload?.requestMessage,
          responseMessage: finalPayload?.responseMessage || fallbackResponseMessage,
          assistantText:
            finalPayload?.responseMessage?.text?.trim() ||
            assistantTextWithWebSearch,
          reasoningText: reasoningText.trim(),
          aborted: true,
        }
      } else {
        throw streamError ?? parseWorkspaceError(error, i18next.t('page.workspace.chatFaild'))
      }
    } else {
      throw streamError ?? parseWorkspaceError(error, i18next.t('page.workspace.chatFaild'))
    }
  } finally {
    if (signal) {
      signal.removeEventListener('abort', onAbort)
    }
  }

  if (streamError) throw streamError

  const fallbackResponseMessage =
    streamResponseMessage ||
    (streamResponseType
      ? { type: streamResponseType, category: streamResponseType }
      : undefined)
  const assistantTextWithWebSearch = appendWebSearchMarkdownContent(
    assistantText.trim(),
    streamWebSearchItems
  ).trim()

  return {
    conversationId: finalPayload?.conversationId || conversationId,
    title: finalPayload?.title,
    requestMessage: finalPayload?.requestMessage,
    responseMessage: finalPayload?.responseMessage || fallbackResponseMessage,
    assistantText:
      finalPayload?.responseMessage?.text?.trim() || assistantTextWithWebSearch,
    reasoningText: reasoningText.trim(),
    aborted: false,
  }
}
