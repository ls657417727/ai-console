import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useNavigate } from '@tanstack/react-router'
import { portalChatHistoryGet } from '@/servers'
import type {
  PortalAssistantDetailVO,
  PortalFlowDetailVO,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { debounce } from 'lodash-es'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { extractChartFromEvent } from '@/components/chat-chart'
import Loading from '@/components/common/loading'
import ScrollToBottomButton from '@/components/common/scroll-to-bottom-button'
import WorkspaceMessageRow from '@/components/conversation/message-row'
import SmartQaHeader, {
  type DashboardViewTab,
} from '@/components/conversation/smart-qa-header'
import { HISTORY_PAGE_SIZE } from '@/features/workspace/api'
import { setWorkspaceActiveConversationId } from '@/features/workspace/shared'
import type { WorkspaceMessage } from '@/features/workspace/types'
import {
  buildAssistantMessages,
  getAssistantMessageText,
} from './adapters/assistant-adapter'
import { buildFlowMessages } from './adapters/flow-adapter'
import type { ChatMessageType } from './chat-message-types'
import AiDataDashboardPanel from './components/AiDataDashboardPanel'
import ChatInput, {
  type ChatInputCapability,
  type ChatInputInteractionConfig,
  type ChatInputSendOptions,
} from './components/ChatInput'
import DashboardEditSqlPannel from './components/dashboard/dashboard-edit-sql-pannel'
import FlowInputForm from './components/FlowInputForm'
import GuideQuestions from './components/GuideQuestions'
import MessageItem from './components/MessageItem'
import AgentChatWelcomeHero from './components/agent-chat-welcome-hero'
import { getAiDataScene } from './components/utils'
import { generateUUID, getChatId } from './constants'
import {
  useAssistantChat,
  type AssistantSendOptions,
} from './hooks/useAssistantChat'
import { useFlowChat, type FlowChatFlow } from './hooks/useFlowChat'
import type { StandardMessage } from './types'
import { getExtraChatMessageId, resolveFlowMessageId } from './utils/message-id'

const ASSISTANT_RUN_LOG_CATEGORIES = new Set(['tool', 'flow', 'knowledge'])
const ASSISTANT_SYSTEM_CATEGORIES = new Set(['divider', 'separator', 'guide'])

const shouldKeepAssistantMessagePending = (
  message: StandardMessage,
  normalizedCategory: string,
  normalizedRawId: number | string | null
) => {
  if (message.role !== 'assistant') return false
  if (ASSISTANT_RUN_LOG_CATEGORIES.has(normalizedCategory)) return false
  if (ASSISTANT_SYSTEM_CATEGORIES.has(normalizedCategory)) return false
  if (normalizedCategory === 'error') return false
  return normalizedRawId === null
}

const toAssistantInputCapabilities = (
  config: PortalAssistantDetailVO['interactionConfig']
): ChatInputCapability[] => {
  if (!config) return []

  const next = new Set<ChatInputCapability>()
  if (config.deepThinking) next.add('deepThinking')
  if (config.webSearch) next.add('webSearch')
  if (config.fileUpload) next.add('fileUpload')
  if (config.multiTurn) next.add('multiTurn')
  if (config.voiceInput) next.add('voice_input')

  return Array.from(next)
}

const normalizeAssistantSendOptions = (
  options?: ChatInputSendOptions
): AssistantSendOptions => {
  const config = options?.interactionConfig
  if (!config) return {}

  return {
    interactionConfig: {
      deepThinking: config.deepThinking,
      webSearch: config.webSearch,
      fileUpload: config.fileUpload,
      multiTurn: config.multiTurn,
      voiceInput: config.voice_input,
    },
  }
}

const normalizeExtra = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value
  if (!value) return undefined
  try {
    return JSON.stringify(value)
  } catch {
    return undefined
  }
}

export const tryExtractHistoryContent = (value: string): string => {
  const raw = typeof value === 'string' ? value : ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (!(trimmed.startsWith('{') || trimmed.startsWith('['))) return raw

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>
    if (typeof parsed.input === 'string') return parsed.input
    if (typeof parsed.msg === 'string') return parsed.msg
    if (typeof parsed.content === 'string') return parsed.content
    if (typeof parsed.output === 'string') return parsed.output
  } catch {
    return raw
  }

  return raw
}

export const toStandardHistoryMessage = (
  message: WorkspaceMessage
): StandardMessage => {
  const files = (message.attachments || []).map((file, index) => ({
    name: file.name || file.path || file.url || `file-${index + 1}`,
    path: file.path,
    url: file.url,
    type: file.type,
  }))
  const text = tryExtractHistoryContent(message.content || '')
  const category =
    message.category || (message.role === 'user' ? 'question' : 'answer')
  return {
    id:
      message.rawId !== null && message.rawId !== undefined
        ? String(message.rawId)
        : message.id,
    role: message.role,
    text,
    category,
    files,
    createdAt: message.createdAt,
    isEnd: true,
    chart: extractChartFromEvent({ extra: message.extra }),
    raw: {
      message: text,
      category,
      source: message.source,
      sender: message.sender,
      extra: message.extra,
      liked: message.liked,
      message_id: message.rawId,
      create_time: message.createdAt,
      files: files.map((file) => ({
        name: file.name,
        path: file.path,
        type: file.type,
      })),
      end: true,
    } as ChatMessageType,
  }
}

const buildMessageMergeKey = (message: StandardMessage): string => {
  const resolvedMessageId = message.raw ? resolveFlowMessageId(message.raw) : null
  const rawMessageId =
    resolvedMessageId !== null ? String(resolvedMessageId) : ''
  return [
    message.id,
    rawMessageId,
    message.role,
    message.category,
    message.createdAt || '',
    message.text,
  ].join('|')
}

const hasThinkingMarkdownBlock = (content: string): boolean =>
  /:::thinking\s*\n?[\s\S]*?\n?:::/m.test(content)

const buildThinkingMarkdownContent = (answer: string, reasoning: string) => {
  const normalizedReasoning = (reasoning || '').trim()
  if (!normalizedReasoning) return answer
  const normalizedAnswer = (answer || '').trim()
  return normalizedAnswer
    ? `:::thinking\n${normalizedReasoning}\n:::\n${normalizedAnswer}`
    : `:::thinking\n${normalizedReasoning}\n:::`
}

const resolveLatestThinkingContent = (
  reasoning: string | undefined,
  thought: string | undefined,
  pending: boolean
) => {
  const reasoningText = (reasoning || '').trim()
  const thoughtText = (thought || '').trim()
  if (!reasoningText) return thoughtText
  if (!thoughtText) return reasoningText

  if (
    thoughtText.startsWith(reasoningText) ||
    thoughtText.includes(reasoningText)
  ) {
    return thoughtText
  }
  if (
    reasoningText.startsWith(thoughtText) ||
    reasoningText.includes(thoughtText)
  ) {
    return reasoningText
  }

  return pending ? thoughtText : reasoningText
}

const pickThinkingTextFromRawMessage = (item: ChatMessageType): string => {
  const fromReasoningLog =
    typeof item.reasoning_log === 'string' ? item.reasoning_log.trim() : ''
  if (fromReasoningLog) return fromReasoningLog

  const fromThought =
    typeof item.thought === 'string' ? item.thought.trim() : ''
  if (fromThought) return fromThought

  if (item.message && typeof item.message === 'object') {
    const payload = item.message as {
      reasoning_content?: string
      think?: string
    }
    if (
      typeof payload.reasoning_content === 'string' &&
      payload.reasoning_content.trim()
    ) {
      return payload.reasoning_content.trim()
    }
    if (typeof payload.think === 'string' && payload.think.trim()) {
      return payload.think.trim()
    }
  }

  return ''
}

const toWorkspaceMessage = (message: StandardMessage): WorkspaceMessage => {
  const rawId = message.raw ? resolveFlowMessageId(message.raw) : null
  const normalizedRawId =
    typeof rawId === 'string' || typeof rawId === 'number' ? rawId : null
  const normalizedCategory =
    message.category === 'thinking' ? 'think' : message.category
  const hasThinkingCategory = normalizedCategory === 'think'

  const pending =
    !message.isEnd ||
    shouldKeepAssistantMessagePending(
      message,
      normalizedCategory,
      normalizedRawId
    )

  const latestThinkingContent = resolveLatestThinkingContent(
    message.reasoning,
    message.thought,
    pending
  )
  const normalizedText =
    hasThinkingCategory && !hasThinkingMarkdownBlock(message.text || '')
      ? buildThinkingMarkdownContent('', message.text || '')
      : message.text
  const content =
    message.role === 'assistant' &&
      latestThinkingContent &&
      !hasThinkingMarkdownBlock(normalizedText || '')
      ? buildThinkingMarkdownContent(
        normalizedText || '',
        latestThinkingContent
      )
      : normalizedText

  return {
    id: message.id,
    role: message.role,
    content,
    rawId: normalizedRawId,
    category: normalizedCategory,
    sender: message.raw?.sender,
    source: message.raw?.source,
    extra: normalizeExtra(message.raw?.extra),
    liked: message.raw?.liked,
    createdAt: message.createdAt,
    pending,
    raw: message.raw,
    attachments: message.files.map((file, index) => ({
      id: `${message.id}-file-${index}`,
      name: file.name,
      path: file.path,
      url: file.url,
      type: file.type,
    })),
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const pickString = (value: unknown, keys: string[]): string | undefined => {
  if (!isRecord(value)) return undefined
  for (const key of keys) {
    const target = value[key]
    if (typeof target === 'string' && target.trim()) return target.trim()
  }
  return undefined
}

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

const pickBoolean = (value: unknown, keys: string[]): boolean | undefined => {
  if (!isRecord(value)) return undefined
  for (const key of keys) {
    const target = value[key]
    if (typeof target === 'boolean') return target
  }
  return undefined
}

const pickExtra = (
  value: Record<string, unknown>
): string | Record<string, unknown> | undefined => {
  const extra = value.extra
  if (typeof extra === 'string') return extra
  if (isRecord(extra)) return extra
  return undefined
}

const parseAttachmentList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value)
      if (Array.isArray(parsed)) return parsed
      if (isRecord(parsed)) return [parsed]
      return []
    } catch {
      // Keep raw string as a single attachment path when JSON parsing fails.
    }
    return [value]
  }
  return []
}

const isJsonLikeAttachmentString = (value: string): boolean => {
  const trimmed = value.trim()
  return trimmed.startsWith('[') || trimmed.startsWith('{')
}

const parseAttachmentItem = (
  value: unknown,
  fallbackName?: string
): NonNullable<WorkspaceMessage['attachments']>[number] | null => {
  if (typeof value === 'string' && value.trim()) {
    const filePath = value.trim()
    if (isJsonLikeAttachmentString(filePath)) return null
    return {
      id: filePath,
      name: fallbackName || filePath.split('/').pop() || filePath,
      path: filePath,
      url: filePath,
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

const parseHistoryAttachments = (
  value: Record<string, unknown>
): NonNullable<WorkspaceMessage['attachments']> => {
  const directFiles = parseAttachmentList(value.files)
  if (directFiles.length) {
    return directFiles
      .map((item, index) => parseAttachmentItem(item, `file-${index + 1}`))
      .filter(
        (item): item is NonNullable<WorkspaceMessage['attachments']>[number] =>
          Boolean(item)
      )
  }

  if (typeof value.files === 'string' && value.files.trim()) {
    const fallbackPath = value.files.trim()
    if (isJsonLikeAttachmentString(fallbackPath)) return []
    return [
      {
        id: fallbackPath,
        name: fallbackPath.split('/').pop() || fallbackPath,
        path: fallbackPath,
        url: fallbackPath,
      },
    ]
  }

  return []
}

const parseHistoryMessageRole = (
  value: Record<string, unknown>
): WorkspaceMessage['role'] => {
  const isBot = pickBoolean(value, ['isBot', 'is_bot'])
  if (isBot && value.type === 'human' && value.category === 'question') {
    return 'user' //工作流的bug修改
  }

  if (isBot === true) return 'assistant'
  if (isBot === false) return 'user'

  const sender = pickString(value, ['sender'])?.toLowerCase()
  if (sender === 'user') return 'user'
  if (sender === 'system') return 'system'
  return 'assistant'
}

const parseWorkspaceHistoryMessage = (
  value: unknown
): WorkspaceMessage | null => {
  if (!isRecord(value)) return null

  const extra = pickExtra(value)
  const rawId =
    getExtraChatMessageId(extra) ??
    pickNumber(value, ['id', 'messageId', 'message_id']) ??
    pickString(value, ['id', 'messageId', 'message_id']) ??
    null
  const content =
    pickString(value, [
      'message',
      'content',
      'text',
      'msg',
      'output',
      'answer',
    ]) || ''
  const category = pickString(value, ['category', 'type'])
  const attachments = parseHistoryAttachments(value)
  if (!content && !category && !attachments.length) return null

  const messageId =
    rawId === null
      ? `local-${Math.random().toString(36).slice(2)}`
      : String(rawId)
  return {
    id: messageId,
    rawId,
    role: parseHistoryMessageRole(value),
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
    extra,
    liked:
      pickNumber(value, ['liked']) ??
      pickBoolean(value, ['liked']) ??
      undefined,
    createdAt: pickString(value, ['createTime', 'create_time', 'createdAt']),
    attachments,
  }
}

type ConversationHistoryPage = {
  messages: WorkspaceMessage[]
  current: number
  hasMore: boolean
}

const fetchConversationHistory = async (
  conversationId: string,
  flowId: number,
  current = 1
): Promise<ConversationHistoryPage> => {
  const { data, error } = await portalChatHistoryGet({
    chat_id: conversationId,
    flow_id: flowId,
    page_size: HISTORY_PAGE_SIZE,
    current,
  })
  if (error) {
    return {
      messages: [],
      current,
      hasMore: false,
    }
  }

  const parsed = (Array.isArray(data?.content) ? data.content : [])
    .map((item) => parseWorkspaceHistoryMessage(item))
    .filter((item): item is WorkspaceMessage => Boolean(item))
  const pageInfo =
    data && isRecord(data.page) ? (data.page as Record<string, unknown>) : null
  const pageSize =
    (pageInfo ? pickNumber(pageInfo, ['size']) : undefined) ?? HISTORY_PAGE_SIZE
  const total = pageInfo ? pickNumber(pageInfo, ['total']) : undefined
  const hasMore =
    typeof total === 'number'
      ? current * pageSize < total
      : parsed.length >= pageSize

  return {
    messages: parsed.sort((a, b) => {
      const left = a.createdAt ? new Date(a.createdAt).getTime() : 0
      const right = b.createdAt ? new Date(b.createdAt).getTime() : 0
      if (left && right && left !== right) return left - right
      const leftId = Number(a.rawId ?? a.id)
      const rightId = Number(b.rawId ?? b.id)
      if (Number.isFinite(leftId) && Number.isFinite(rightId)) {
        return leftId - rightId
      }
      return String(a.id).localeCompare(String(b.id), 'en')
    }),
    current,
    hasMore,
  }
}

type ChatInputOverrideRequest = {
  requestId: number
  value: string
}

const buildAssistantThinkingMessage = (
  messages: ChatMessageType[],
  chatId: string,
  label: string
): StandardMessage | null => {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const item = messages[i]
    if (item.isSend) continue
    const category = item.category || ''
    if (
      ASSISTANT_RUN_LOG_CATEGORIES.has(category) ||
      ASSISTANT_SYSTEM_CATEGORIES.has(category)
    ) {
      continue
    }
    const text = getAssistantMessageText(item).trim()
    const thinkingText = pickThinkingTextFromRawMessage(item)
    const hasFiles = Array.isArray(item.files)
      ? item.files.length > 0
      : Boolean(item.files)

    if (!item.end && !text && !hasFiles) {
      return {
        id: `assistant-thinking-${chatId || i}`,
        role: 'assistant',
        text: label,
        category: 'thinking',
        files: [],
        raw: {
          message: label,
          category: 'thinking',
          end: false,
        } as ChatMessageType,
      }
    }
    return null
  }
  return null
}

type ChatContainerProps = {
  flowType: number
  flowId: number
  assistantInfo: PortalAssistantDetailVO | null
  flowInfo: PortalFlowDetailVO | null
  flowChatData: FlowChatFlow | null
  assistantWsUrl: string
  flowWsUrl: string
  guideQuestions: string[]
  guideWord: string
  initialDialogId?: string
}

export default function ChatContainer({
  flowType,
  flowId,
  assistantInfo,
  flowInfo,
  flowChatData,
  assistantWsUrl,
  flowWsUrl,
  guideQuestions,
  guideWord,
  initialDialogId,
}: ChatContainerProps) {
  const { t } = useTranslation()
  const { message: showToast } = useToast()
  const isAssistant = flowType === 3
  const isFlow = flowType === 2
  const initialDialogIdValue = initialDialogId?.trim() || ''
  const [flowChatId, setFlowChatId] = useState(
    () => initialDialogIdValue || getChatId()
  )
  const activeFlowChatId =
    isFlow && initialDialogIdValue ? initialDialogIdValue : flowChatId
  const prevFlowIdRef = useRef<number | null>(null)
  const prevFlowDialogIdRef = useRef(initialDialogIdValue)
  const prevAssistantDialogIdRef = useRef(initialDialogIdValue)
  const pendingFlowDialogIdRef = useRef('')
  const pendingGuideWordDialogIdRef = useRef('')
  const skipFlowHistoryHydrationRef = useRef(false)
  const skipAssistantHistoryHydrationRef = useRef(false)
  const keepGuideWordRef = useRef(!initialDialogId?.trim())
  const nav = useNavigate()
  const assistantInteractionConfig = assistantInfo?.interactionConfig
  const assistantInputCapabilities = useMemo(
    () =>
      isAssistant
        ? toAssistantInputCapabilities(assistantInteractionConfig)
        : [],
    [assistantInteractionConfig, isAssistant]
  )

  const inputCapabilities = useMemo<ChatInputCapability[]>(() => {
    const next = new Set<ChatInputCapability>()

    if (isAssistant) {
      assistantInputCapabilities.forEach((item) => next.add(item))
    }

    if (isFlow) {
      next.add('fileUpload')
      next.add('voice_input')
    }

    return Array.from(next)
  }, [assistantInputCapabilities, isAssistant, isFlow])

  const defaultAssistantInteractionState = useMemo<ChatInputInteractionConfig>(
    () => ({
      deepThinking: assistantInteractionConfig?.deepThinking ?? false,
      webSearch: assistantInteractionConfig?.webSearch ?? false,
      multiTurn: assistantInteractionConfig?.multiTurn ?? false,
      voice_input: assistantInteractionConfig?.voiceInput ?? false,
      fileUpload: assistantInteractionConfig?.fileUpload ?? false,
    }),
    [assistantInteractionConfig]
  )

  const [assistantInteractionState, setAssistantInteractionState] =
    useState<ChatInputInteractionConfig>(defaultAssistantInteractionState)
  const [historyMessages, setHistoryMessages] = useState<StandardMessage[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyReady, setHistoryReady] = useState(!initialDialogId)
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false)
  const [historyPage, setHistoryPage] = useState(0)
  const [historyHasMore, setHistoryHasMore] = useState(false)
  const [chatInputOverrideRequest, setChatInputOverrideRequest] =
    useState<ChatInputOverrideRequest | null>(null)
  const historyRequestRef = useRef(0)
  const pendingHistoryScrollRestoreRef = useRef<{
    scrollHeight: number
    scrollTop: number
  } | null>(null)
  const resetChatContainerData = () => {

    setAssistantInteractionState(defaultAssistantInteractionState)
    setHistoryMessages([])
    setHistoryLoading(false)
    setHistoryReady(true)
    setHistoryLoadingMore(false)
    setHistoryPage(0)
    setHistoryHasMore(false)
    historyRequestRef.current += 1
    pendingHistoryScrollRestoreRef.current = null
    prevFlowIdRef.current = null
    touchYRef.current = null
    autoScrollToBottomRef.current = true
    prevGeneratingRef.current = false
    lastScrollTopRef.current = 0
    cancelPendingScrollToBottom()
    clearProgrammaticScrollFlag()

    if (isFlow) {
      flowChat.resetChat()
    } else {
      assistantChat.resetChat()
    }
  }
  useEffect(() => {
    const nextDialogId = initialDialogId?.trim() || ''
    const prevAssistantDialogId = prevAssistantDialogIdRef.current
    const prevFlowDialogId = prevFlowDialogIdRef.current
    const isAssistantDialogBackfill =
      isAssistant &&
      !prevAssistantDialogId &&
      !!nextDialogId &&
      pendingGuideWordDialogIdRef.current === nextDialogId
    const isFlowDialogBackfill =
      isFlow &&
      !prevFlowDialogId &&
      !!nextDialogId &&
      pendingFlowDialogIdRef.current === nextDialogId

    skipAssistantHistoryHydrationRef.current = isAssistantDialogBackfill
    skipFlowHistoryHydrationRef.current = isFlowDialogBackfill

    if (nextDialogId && !isAssistantDialogBackfill && !isFlowDialogBackfill) {
      // 清除变量缓存
      resetChatContainerData()
    }
  }, [initialDialogId, isAssistant, isFlow]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isAssistant) return

    const nextDialogId = initialDialogId?.trim() || ''
    const prevDialogId = prevAssistantDialogIdRef.current

    // 新对话页补上当前轮刚创建出来的 dialogId 时，继续保留开场白；其他历史会话仍按原逻辑隐藏。
    if (!prevDialogId && !nextDialogId) {
      keepGuideWordRef.current = true
      pendingGuideWordDialogIdRef.current = ''
    } else if (prevDialogId && !nextDialogId) {
      keepGuideWordRef.current = true
      pendingGuideWordDialogIdRef.current = ''
    } else if (
      !prevDialogId &&
      nextDialogId &&
      pendingGuideWordDialogIdRef.current === nextDialogId
    ) {
      keepGuideWordRef.current = true
      pendingGuideWordDialogIdRef.current = ''
    } else if (prevDialogId !== nextDialogId) {
      keepGuideWordRef.current = false
      pendingGuideWordDialogIdRef.current = ''
    }

    prevAssistantDialogIdRef.current = nextDialogId
  }, [initialDialogId, isAssistant])
  useEffect(() => {
    if (!isFlow) return

    const nextDialogId = initialDialogId?.trim() || ''
    const prevDialogId = prevFlowDialogIdRef.current

    if (!prevDialogId && !nextDialogId) {
      pendingFlowDialogIdRef.current = ''
    } else if (prevDialogId && !nextDialogId) {
      pendingFlowDialogIdRef.current = ''
    } else if (
      !prevDialogId &&
      nextDialogId &&
      pendingFlowDialogIdRef.current === nextDialogId
    ) {
      pendingFlowDialogIdRef.current = ''
    } else if (prevDialogId !== nextDialogId) {
      pendingFlowDialogIdRef.current = ''
    }

    prevFlowDialogIdRef.current = nextDialogId
  }, [initialDialogId, isFlow])
  useEffect(() => {
    if (!isFlow) return
    if (prevFlowIdRef.current === null) {
      prevFlowIdRef.current = flowId
      return
    }
    if (prevFlowIdRef.current === flowId) return
    prevFlowIdRef.current = flowId
    setFlowChatId(initialDialogId || getChatId())
  }, [flowId, initialDialogId, isFlow])

  useEffect(() => {
    if (!initialDialogId) {
      historyRequestRef.current += 1
      pendingHistoryScrollRestoreRef.current = null
      setHistoryMessages([])
      setHistoryLoading(false)
      setHistoryReady(true)
      setHistoryLoadingMore(false)
      setHistoryPage(0)
      setHistoryHasMore(false)
      return
    }

    if (isAssistant && skipAssistantHistoryHydrationRef.current) {
      historyRequestRef.current += 1
      pendingHistoryScrollRestoreRef.current = null
      setHistoryMessages([])
      setHistoryLoadingMore(false)
      setHistoryPage(0)
      setHistoryHasMore(false)
      skipAssistantHistoryHydrationRef.current = false
      setHistoryLoading(false)
      setHistoryReady(true)
      return
    }

    if (isFlow && skipFlowHistoryHydrationRef.current) {
      historyRequestRef.current += 1
      pendingHistoryScrollRestoreRef.current = null
      setHistoryMessages([])
      setHistoryLoadingMore(false)
      setHistoryPage(0)
      setHistoryHasMore(false)
      skipFlowHistoryHydrationRef.current = false
      setHistoryLoading(false)
      setHistoryReady(true)
      return
    }

    const currentRequestId = historyRequestRef.current + 1
    historyRequestRef.current = currentRequestId
    let canceled = false
    pendingHistoryScrollRestoreRef.current = null
    setHistoryMessages([])
    setHistoryReady(false)
    setHistoryLoading(true)
    setHistoryLoadingMore(false)
    setHistoryPage(0)
    setHistoryHasMore(false)
    void (async () => {
      try {
        const result = await fetchConversationHistory(initialDialogId, flowId)
        if (canceled || historyRequestRef.current !== currentRequestId) return
        setHistoryMessages(
          result.messages.map((item) => toStandardHistoryMessage(item))
        )
        setHistoryPage(result.current)
        setHistoryHasMore(result.hasMore)
      } finally {
        if (!canceled && historyRequestRef.current === currentRequestId) {
          setHistoryLoading(false)
          setHistoryReady(true)
        }
      }
    })()

    return () => {
      canceled = true
    }
  }, [flowId, initialDialogId, isAssistant, isFlow])

  const assistantSendOptions = useMemo<AssistantSendOptions>(() => {
    if (!isAssistant) return {}

    const interactionPayload: NonNullable<
      AssistantSendOptions['interactionConfig']
    > = {}

    if (inputCapabilities.includes('deepThinking')) {
      interactionPayload.deepThinking =
        assistantInteractionState.deepThinking ?? false
    }
    if (inputCapabilities.includes('webSearch')) {
      interactionPayload.webSearch =
        assistantInteractionState.webSearch ?? false
    }
    if (inputCapabilities.includes('multiTurn')) {
      interactionPayload.multiTurn =
        assistantInteractionState.multiTurn ?? false
    }
    if (inputCapabilities.includes('voice_input')) {
      interactionPayload.voiceInput =
        assistantInteractionState.voice_input ?? true
    }
    if (inputCapabilities.includes('fileUpload')) {
      interactionPayload.fileUpload = true
    }

    return {
      interactionConfig:
        Object.keys(interactionPayload).length > 0
          ? interactionPayload
          : undefined,
    }
  }, [assistantInteractionState, inputCapabilities, isAssistant])

  /**监听每次助手对话结束,添加防抖 */
  const onAssistantChatEnd = debounce((chatId = '') => {
    if (isFlow) return
    const nextDialogId = chatId.trim()
    const wasStopped = assistantChat.stopRef.current
    wasStopped && (assistantChat.stopRef.current = false)
    const currentDialogId =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('dialogId')?.trim() ||
        ''
        : ''
    // setWorkspaceActiveConversationId(chatId,'workspace','list')
    if (
      Boolean(initialDialogId?.trim()) ||
      wasStopped ||
      !nextDialogId ||
      currentDialogId === nextDialogId
    )
      return //第一次不执行
    pendingGuideWordDialogIdRef.current = nextDialogId
    setWorkspaceActiveConversationId(nextDialogId, 'agent', 'list', true)

    // const url = new URL(window.location.href);
    // url.searchParams.set('dialogId', nextDialogId);
    // url.searchParams.set('agentId', flowId as unknown as string);
    // url.searchParams.set('type', flowType as unknown as string);
    // window.history.replaceState({}, '', url);
    nav({
      to: '/agent-chat',
      search: {
        dialogId: nextDialogId,
        agentId: flowId,
        type: flowType,
      },
      replace: true,
    })
  }, 200)
  const onFlowChatEnd = debounce((chatId = '') => {
    if (!isFlow) return
    const nextDialogId = chatId.trim()
    const currentDialogId =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('dialogId')?.trim() ||
        ''
        : ''
    if (
      Boolean(initialDialogId?.trim()) ||
      !nextDialogId ||
      currentDialogId === nextDialogId
    )
      return
    pendingFlowDialogIdRef.current = nextDialogId
    setWorkspaceActiveConversationId(nextDialogId, 'agent', 'list', true)

    nav({
      to: '/agent-chat',
      search: {
        dialogId: nextDialogId,
        agentId: flowId,
        type: flowType,
      },
      replace: true,
    })
  }, 200)
  const assistantChat = useAssistantChat({
    wsUrl: assistantWsUrl,
    flowId,
    assistantInfo,
    guideQuestions,
    guideWord,
    initialChatId: initialDialogId,

    onChatEnd: (chatId: string) => {
      onAssistantChatEnd(chatId)
    },
  })

  const flowChat = useFlowChat({
    wsUrl: flowWsUrl,
    flow: flowChatData,
    chatId: activeFlowChatId,
    autoRun: true,
    historyReady: !initialDialogId || historyReady,
    historyMessageCount: historyMessages.length,
    onChatEnd: (chatId: string) => {
      onFlowChatEnd(chatId)
    },
  })

  const handleNewChat = () => {
    resetChatContainerData()

    assistantChat.resetChatId()
    if (isFlow) {
      const nextId = getChatId()
      setFlowChatId(nextId)
    }

    nav({
      to: '/agent-chat',
      search: {
        type: flowType,
        agentId: flowId,
      },
    })
  }

  const assistantMessages = useMemo(() => {
    const assistantGuideWord = keepGuideWordRef.current ? guideWord : ''
    const list = buildAssistantMessages(
      assistantChat.messages,
      assistantChat.hisMessages,
      assistantGuideWord
    )
    const hasVisiblePendingAssistantMessage = list.some(
      (item) =>
        item.role === 'assistant' &&
        item.category !== 'thinking' &&
        Boolean(
          item.text?.trim() ||
          item.reasoning?.trim() ||
          item.thought?.trim() ||
          item.files.length
        )
    )
    const thinkingMessage = buildAssistantThinkingMessage(
      assistantChat.messages,
      assistantChat.chatId,
      assistantChat.thinkingText
    )

    if (
      thinkingMessage &&
      ((assistantInteractionState.deepThinking ?? false) ||
        !hasVisiblePendingAssistantMessage)
    ) {
      list.push(thinkingMessage)
    }

    return list
  }, [
    assistantChat.hisMessages,
    assistantChat.messages,
    assistantChat.chatId,
    guideWord,
    assistantChat.thinkingText,
  ])

  const flowMessages = useMemo(() => {
    const list = buildFlowMessages(flowChat.messages, flowChat.hisMessages)
    if (flowChat.thinking) {
      const thinkingText = flowChat.thinkingText?.trim()
      list.push({
        id: `thinking-${activeFlowChatId}`,
        role: 'assistant',
        text: thinkingText,
        category: 'thinking',
        files: [],
        raw: {
          message: thinkingText,
          category: 'thinking',
          end: false,
        } as ChatMessageType,
      })
    }
    return list
  }, [
    flowChat.hisMessages,
    flowChat.messages,
    flowChat.thinking,
    flowChat.thinkingText,
    activeFlowChatId,
  ])

  const chatContainerRef = useRef<HTMLDivElement | null>(null)
  const messageContainerRef = useRef<HTMLDivElement | null>(null)
  const messageContentRef = useRef<HTMLDivElement | null>(null)
  const autoScrollToBottomRef = useRef(true)
  const prevGeneratingRef = useRef(false)
  const lastScrollTopRef = useRef(0)
  const scrollToBottomFrameRef = useRef<number | null>(null)
  const programmaticScrollRef = useRef(false)
  const programmaticScrollResetFrameRef = useRef<number | null>(null)
  const lastEditSqlBlockedToastAtRef = useRef(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showScrollToBottom, setShowScrollToBottom] = useState(false)
  const [dashboardTab, setDashboardTab] = useState<DashboardViewTab>('preview')
  const [dashboardEditSqlRefreshKey, setDashboardEditSqlRefreshKey] = useState(0)

  const flowDescription =
    typeof flowChatData?.description === 'string'
      ? flowChatData.description
      : ''
  const aiDataScene = useMemo(
    () => (isFlow ? getAiDataScene(flowInfo as PortalFlowDetailVO) : undefined),
    [flowInfo, isFlow]
  )
  const isAiDataDashboard = isFlow && aiDataScene === 'dashboard' //仪表盘
  const isFlowExcel = isFlow && aiDataScene === 'excel' //excel
  const isFlowDatabase = isFlow && aiDataScene === 'database' //database
  const isDashboardEditSqlView = isAiDataDashboard && dashboardTab === 'editSql'
  const headerTitle = isAssistant
    ? assistantInfo?.name || t('page.workspace.newChat')
    : flowChatData?.name || t('page.workspace.newChat')
  const headerDesc = isAssistant
    ? assistantInfo?.description || ''
    : flowDescription
  const introText = headerDesc.trim()
  const activeChatKey = isAssistant ? assistantChat.chatId : activeFlowChatId
  const hasDialogId = Boolean(initialDialogIdValue)
  const baseMessages = isAssistant ? assistantMessages : flowMessages
  const mergedMessages = useMemo(() => {
    if (!historyMessages.length) return baseMessages

    const combined = [...historyMessages, ...baseMessages]
    const seen = new Set<string>()
    const merged = combined.filter((item) => {
      const key = buildMessageMergeKey(item)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    // 助手开场白需要固定展示在消息区最上方，不能被历史消息挤到下面。
    if (!isAssistant) return merged

    const guideMessages = merged.filter((item) => item.category === 'guide')
    if (!guideMessages.length) return merged

    return [
      ...guideMessages,
      ...merged.filter((item) => item.category !== 'guide'),
    ]
  }, [baseMessages, historyMessages, isAssistant])
  const displayMessages = useMemo(() => {
    // const visibleMessages = isFlow
    //   ? mergedMessages/* .filter((message) => {
    //       const category = (message.category || '').toLowerCase()

    //       return category !== 'input'
    //     }) */
    //   : mergedMessages
    const visibleMessages =
      isFlow && flowChat.errorMessage
        ? (mergedMessages || []).filter(
            (message) =>
              !['guide', 'guide_word', 'description'].includes(
                message.category
              )
          )
        : mergedMessages || []
    if (visibleMessages.length > 0) return visibleMessages
    if (hasDialogId && historyLoading) return []
    if (hasDialogId) return visibleMessages
    if (!isAssistant || !introText || flowChat.errorMessage)
      return visibleMessages
    return [
      {
        id: `intro-${activeChatKey || flowId}`,
        role: 'assistant',
        text: introText,
        category: 'description',
        files: [],
        raw: {
          message: introText,
          category: 'description',
          end: true,
        } as ChatMessageType,
      } satisfies StandardMessage,
    ]
  }, [
    activeChatKey,
    flowChat.errorMessage,
    flowId,
    historyLoading,
    hasDialogId,
    introText,
    isAssistant,
    isFlow,
    mergedMessages,
  ])
  const isGenerating = isAssistant
    ? assistantChat.stop.show
    : flowChat.stop.show || flowChat.thinking
  const inputDisabled = isAssistant
    ? assistantChat.inputLock.locked
    : flowChat.inputLock.locked
  const hasRenderableConversationMessages = useMemo(
    () =>
      displayMessages.some((item) => {
        if (item.category === 'guide' || item.category === 'description') {
          return false
        }
        return Boolean(
          item.text?.trim() ||
          item.reasoning?.trim() ||
          item.thought?.trim() ||
          item.files.length
        )
      }),
    [displayMessages]
  )
  const isFreshConversationView =
    isAssistant &&
    !hasDialogId &&
    !historyLoading &&
    !flowChat.errorMessage &&
    !hasRenderableConversationMessages

  const workspaceDisplayMessages = useMemo(
    () => displayMessages.map((item) => toWorkspaceMessage(item)),
    [displayMessages]
  )
  const lastFlowGuideWordIndex = useMemo(() => {
    if (!isFlow) return -1
    return displayMessages.reduce(
      (lastIndex, message, index) =>
        message.category === 'guide_word' ? index : lastIndex,
      -1
    )
  }, [displayMessages, isFlow])
  const shouldShowFlowGuideQuestions =
    isFlow && flowChat.guideQuestions.length > 0 && !flowChat.errorMessage

  /**
   * getRegeneratePromptMessage: 根据目标消息向前查找最近一条可用于重答的用户提问。
   */
  const getRegeneratePromptMessage = useCallback(
    (targetMessageId: string) => {
      for (
        let targetIndex = displayMessages.length - 1;
        targetIndex >= 0;
        targetIndex -= 1
      ) {
        if (displayMessages[targetIndex]?.id !== targetMessageId) continue
        for (
          let promptIndex = targetIndex - 1;
          promptIndex >= 0;
          promptIndex -= 1
        ) {
          const candidate = displayMessages[promptIndex]
          if (!candidate || candidate.role !== 'user') continue
          const hasText = Boolean(candidate.text?.trim())
          const hasFiles = candidate.files.length > 0
          if (hasText || hasFiles) return candidate
        }
        break
      }
      return null
    },
    [displayMessages]
  )

  /**
   * handleRegenerate: 基于目标回复重新触发用户上一条提问。
   */
  const handleRegenerate = useCallback(
    (targetMessageId: string) => {
      if (!targetMessageId || isGenerating || inputDisabled) return

      const promptMessage = getRegeneratePromptMessage(targetMessageId)
      if (!promptMessage) {
        showToast({
          variant: 'warning',
          description: t('page.workspace.errors.regenerateNoPrompt'),
        })
        return
      }

      const promptText = (promptMessage.text || '').trim()
      const promptFilePaths = promptMessage.files
        .map((file) => (typeof file.path === 'string' ? file.path.trim() : ''))
        .filter((item): item is string => Boolean(item))
      const promptFileNames = promptMessage.files
        .map((file) => (typeof file.name === 'string' ? file.name.trim() : ''))
        .filter((item): item is string => Boolean(item))
      const promptAssistantFiles = promptMessage.files.map(
        (file) => file.raw ?? file
      )

      if (isAssistant) {
        if (!promptText && promptAssistantFiles.length === 0) {
          showToast({
            variant: 'warning',
            description: t('page.workspace.errors.regenerateNoPrompt'),
          })
          return
        }
        void assistantChat.sendMessage(
          promptText,
          assistantSendOptions,
          promptAssistantFiles
        )
        return
      }

      if (!promptText && promptFilePaths.length === 0) {
        showToast({
          variant: 'warning',
          description: t('page.workspace.errors.regenerateNoPrompt'),
        })
        return
      }

      void flowChat.sendMessage(
        promptText,
        promptFilePaths,
        promptFileNames,
        promptAssistantFiles
      )
    },
    [
      assistantChat,
      assistantSendOptions,
      flowChat,
      getRegeneratePromptMessage,
      inputDisabled,
      isAssistant,
      isGenerating,
      showToast,
      t,
    ]
  )

  /**
   * handleEditUserMessage: 将历史用户消息文本覆盖回当前输入框，便于重新编辑。
   */
  const handleEditUserMessage = useCallback(
    (messageId: string) => {
      if (!isAssistant) return

      const targetMessage = workspaceDisplayMessages.find(
        (item) => item.id === messageId
      )
      if (!targetMessage || targetMessage.role !== 'user') return
      if (!targetMessage.content?.trim()) return

      setChatInputOverrideRequest((prev) => ({
        requestId: (prev?.requestId ?? 0) + 1,
        value: targetMessage.content,
      }))
    },
    [isAssistant, workspaceDisplayMessages]
  )

  const touchYRef = useRef<number | null>(null)

  const flowErrorContent = flowChat.errorMessage ? (
    <div className='border-destructive/25 bg-destructive/5 text-destructive rounded-lg border px-4 py-3 text-sm text-center'>
      {flowChat.errorMessage}
    </div>
  ) : null
  const showFlowErrorBanner = Boolean(
    flowChat.errorMessage && flowMessages.length > 0
  )

  const isNearBottom = (container: HTMLDivElement, threshold = 48) =>
    container.scrollHeight - container.clientHeight - container.scrollTop <=
    threshold

  const pauseAutoScroll = () => {
    autoScrollToBottomRef.current = false
  }

  const resetAutoScroll = () => {
    autoScrollToBottomRef.current = true
  }

  // updateScrollToBottomVisibility: 根据当前滚动位置更新“滚到底部”按钮显示状态。
  const updateScrollToBottomVisibility = useCallback(
    (container?: HTMLDivElement | null) => {
      const target = container ?? messageContainerRef.current
      if (!target) {
        setShowScrollToBottom(false)
        return
      }
      setShowScrollToBottom(
        target.scrollHeight - target.clientHeight - target.scrollTop > 48
      )
    },
    []
  )

  const cancelPendingScrollToBottom = useCallback(() => {
    if (scrollToBottomFrameRef.current === null) return
    cancelAnimationFrame(scrollToBottomFrameRef.current)
    scrollToBottomFrameRef.current = null
  }, [])

  const clearProgrammaticScrollFlag = useCallback(() => {
    if (programmaticScrollResetFrameRef.current !== null) {
      cancelAnimationFrame(programmaticScrollResetFrameRef.current)
      programmaticScrollResetFrameRef.current = null
    }
    programmaticScrollRef.current = false
  }, [])

  const scrollToBottom = useCallback(
    (maxAttempts = 6) => {
      cancelPendingScrollToBottom()

      const run = (attempt: number) => {
        const container = messageContainerRef.current
        if (!container) {
          scrollToBottomFrameRef.current = null
          return
        }

        clearProgrammaticScrollFlag()
        programmaticScrollRef.current = true
        if (typeof container.scrollTo === 'function') {
          container.scrollTo({
            top: container.scrollHeight,
          })
        } else {
          container.scrollTop = container.scrollHeight
        }
        lastScrollTopRef.current = container.scrollTop
        programmaticScrollResetFrameRef.current = requestAnimationFrame(() => {
          programmaticScrollRef.current = false
          programmaticScrollResetFrameRef.current = null
        })
        updateScrollToBottomVisibility(container)

        const distanceToBottom =
          container.scrollHeight - container.clientHeight - container.scrollTop

        if (distanceToBottom <= 1 || attempt >= maxAttempts) {
          scrollToBottomFrameRef.current = null
          return
        }

        scrollToBottomFrameRef.current = requestAnimationFrame(() => {
          run(attempt + 1)
        })
      }

      scrollToBottomFrameRef.current = requestAnimationFrame(() => {
        run(1)
      })
    },
    [
      cancelPendingScrollToBottom,
      clearProgrammaticScrollFlag,
      updateScrollToBottomVisibility,
    ]
  )

  /**
   * scrollToBottomByButton: 用户主动点击按钮时，以平滑滚动回到底部。
   */
  const scrollToBottomByButton = useCallback(() => {
    const container = messageContainerRef.current
    if (!container) return

    resetAutoScroll()
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: 'smooth',
      })
    } else {
      container.scrollTop = container.scrollHeight
    }

    requestAnimationFrame(() => {
      const latestContainer = messageContainerRef.current
      if (!latestContainer) return
      lastScrollTopRef.current = latestContainer.scrollTop
      updateScrollToBottomVisibility(latestContainer)
    })
  }, [updateScrollToBottomVisibility])

  const loadOlderHistory = useCallback(async () => {
    if (
      !initialDialogId ||
      historyLoading ||
      historyLoadingMore ||
      !historyHasMore
    ) {
      return
    }

    const currentRequestId = historyRequestRef.current
    const nextPage = historyPage + 1
    setHistoryLoadingMore(true)

    try {
      const result = await fetchConversationHistory(
        initialDialogId,
        flowId,
        nextPage
      )
      if (historyRequestRef.current !== currentRequestId) return

      const nextHistoryMessages = result.messages.map((item) =>
        toStandardHistoryMessage(item)
      )

      setHistoryMessages((prev) => {
        const seen = new Set<string>()
        return [...nextHistoryMessages, ...prev].filter((item) => {
          const key = buildMessageMergeKey(item)
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })
      })
      setHistoryPage(result.current)
      setHistoryHasMore(result.hasMore)
    } finally {
      if (historyRequestRef.current === currentRequestId) {
        setHistoryLoadingMore(false)
      }
    }
  }, [
    flowId,
    historyHasMore,
    historyLoading,
    historyLoadingMore,
    historyPage,
    initialDialogId,
  ])

  // handleToggleFullscreen: 切换当前聊天主容器的浏览器全屏状态。
  const handleToggleFullscreen = async () => {
    const container = chatContainerRef.current
    if (!container || typeof container.requestFullscreen !== 'function') return

    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }

    await container.requestFullscreen()
  }

  // handleDashboardRefresh: 预留仪表盘刷新入口，后续接入真实刷新逻辑。
  const handleDashboardRefresh = () => { }

  useEffect(
    () => () => {
      cancelPendingScrollToBottom()
      clearProgrammaticScrollFlag()
    },
    [cancelPendingScrollToBottom, clearProgrammaticScrollFlag]
  )

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === chatContainerRef.current)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  useLayoutEffect(() => {
    const container = messageContainerRef.current
    const pending = pendingHistoryScrollRestoreRef.current
    if (!container || !pending || historyLoadingMore) return

    requestAnimationFrame(() => {
      const latestContainer = messageContainerRef.current
      if (!latestContainer || !pendingHistoryScrollRestoreRef.current) return

      // 历史消息插入到顶部后，要补回高度差，避免阅读位置跳动。
      clearProgrammaticScrollFlag()
      programmaticScrollRef.current = true
      latestContainer.scrollTop =
        pending.scrollTop +
        (latestContainer.scrollHeight - pending.scrollHeight)
      lastScrollTopRef.current = latestContainer.scrollTop
      pendingHistoryScrollRestoreRef.current = null
      updateScrollToBottomVisibility(latestContainer)
      programmaticScrollResetFrameRef.current = requestAnimationFrame(() => {
        programmaticScrollRef.current = false
        programmaticScrollResetFrameRef.current = null
      })
    })
  }, [
    clearProgrammaticScrollFlag,
    historyLoadingMore,
    historyMessages.length,
    updateScrollToBottomVisibility,
  ])

  useEffect(() => {
    const container = messageContainerRef.current
    const content = messageContentRef.current
    if (!container || !content || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      const latestContainer = messageContainerRef.current
      if (!latestContainer) return
      if (!autoScrollToBottomRef.current) {
        updateScrollToBottomVisibility(latestContainer)
        return
      }
      scrollToBottom()
    })

    observer.observe(container)
    observer.observe(content)

    return () => {
      observer.disconnect()
    }
  }, [scrollToBottom, updateScrollToBottomVisibility])

  useEffect(() => {
    const container = messageContainerRef.current
    if (!container) return
    if (!autoScrollToBottomRef.current) {
      requestAnimationFrame(() => {
        const latestContainer = messageContainerRef.current
        if (!latestContainer) return
        updateScrollToBottomVisibility(latestContainer)
      })
      return
    }
    scrollToBottom()
  }, [
    displayMessages,
    isGenerating,
    scrollToBottom,
    showFlowErrorBanner,
    updateScrollToBottomVisibility,
  ])

  useEffect(() => {
    const isGeneratingStarted = isGenerating && !prevGeneratingRef.current
    prevGeneratingRef.current = isGenerating
    if (!isGeneratingStarted) return

    const container = messageContainerRef.current
    if (!container) return

    resetAutoScroll()
    scrollToBottom()
  }, [isGenerating, scrollToBottom])

  useEffect(() => {
    resetAutoScroll()
    pendingHistoryScrollRestoreRef.current = null
    const container = messageContainerRef.current
    if (!container) return
    scrollToBottom()
  }, [activeChatKey, scrollToBottom])

  useEffect(() => {
    if (!isAiDataDashboard) {
      setDashboardTab('preview')
      return
    }
    setDashboardTab('preview')
  }, [activeChatKey, flowId, isAiDataDashboard])

  const handleDashboardTabChange = (value: DashboardViewTab) => {
    if (value === 'editSql' && !hasDialogId) {
      const now = Date.now()
      if (now - lastEditSqlBlockedToastAtRef.current > 800) {
        lastEditSqlBlockedToastAtRef.current = now
        showToast({
          variant: 'warning',
          description: t('page.agent.dashboard.editor.noConversationToEditSql', {
            defaultValue: '请先完成一次仪表盘对话后再编辑 SQL',
          }),
        })
      }
      setDashboardTab('preview')
      return
    }

    if (value === 'editSql') {
      setDashboardEditSqlRefreshKey((prev) => prev + 1)
    }
    setDashboardTab(value)
  }

  if (!isAssistant && !isFlow) {
    return (
      <div className='text-muted-foreground flex h-full items-center justify-center text-sm'>
        {t('page.agent.error')}
      </div>
    )
  }

  const renderSmartQaHeader = (boxClassName?: string, className?: string) => (
    <SmartQaHeader
      isFlow={isFlow}
      title={headerTitle}
      conversationId={initialDialogId}
      flowId={flowId}
      flowLogo={isAssistant ? assistantInfo?.logo : flowChatData?.logo}
      messages={workspaceDisplayMessages}
      flowDetail={isAssistant ? (assistantInfo as any) : flowInfo}
      type={flowType}
      description={isAssistant ? assistantInfo?.description : flowInfo?.description}
      boxClassName={boxClassName}
      className={className}
      dashboardTabConfig={
        isAiDataDashboard
          ? {
            value: dashboardTab,
            onChange: handleDashboardTabChange,
          }
          : undefined
      }
      fullscreenConfig={{
        isFullscreen,
        onToggle: handleToggleFullscreen,
      }}
    // refreshConfig={
    //   isAiDataDashboard
    //     ? {
    //       onRefresh: handleDashboardRefresh,
    //     }
    //     : undefined
    // }
    />
  )

  const dashboardHeader = isAiDataDashboard ? (
    <div className='relative z-11 shrink-0 pb-6'>
      {renderSmartQaHeader('mb-0 w-full max-w-full mt-[-24px]', ' rounded-none shadow-none')}
    </div>
  ) : null

  const renderConversationSection = ({
    dashboardLayout = false,
    showHeader = !isFreshConversationView || dashboardLayout,
  }: {
    dashboardLayout?: boolean
    showHeader?: boolean
  } = {}) => (
    <section
      className={cn(
        'relative flex min-h-0 min-w-0 flex-1 flex-col',
        dashboardLayout && 'md:min-h-[500px] lg:min-h-[auto]'
      )}
    >
      {showHeader ? (
        <div className='relative z-11 shrink-0 px-4 pb-3'>
          <div className='mx-auto w-full'>
            {renderSmartQaHeader()}
          </div>
        </div>
      ) : null}
      <div
        ref={messageContainerRef}
        onScroll={(event) => {
          const container = event.currentTarget
          const currentTop = container.scrollTop
          const upwardDelta = lastScrollTopRef.current - currentTop

          if (programmaticScrollRef.current) {
            programmaticScrollRef.current = false
            lastScrollTopRef.current = currentTop
            updateScrollToBottomVisibility(container)
            return
          }

          if (
            currentTop <= 80 &&
            historyHasMore &&
            !historyLoading &&
            !historyLoadingMore
          ) {
            pendingHistoryScrollRestoreRef.current = {
              scrollHeight: container.scrollHeight,
              scrollTop: currentTop,
            }
            void loadOlderHistory()
          }

          if (isNearBottom(container)) {
            resetAutoScroll()
          } else if (upwardDelta > 2) {
            pauseAutoScroll()
          }

          lastScrollTopRef.current = currentTop
          updateScrollToBottomVisibility(container)
        }}
        className={cn(
          'min-h-0 flex-1 overflow-y-auto px-4',
          dashboardLayout || !isFreshConversationView ? 'mb-4' : 'pb-4'
        )}
        style={{ overflowAnchor: 'none' }}
      >
        <div
          ref={messageContentRef}
          className={
            historyLoading
              ? 'relative left-[6px] mx-auto flex h-full w-full max-w-[900px] items-center justify-center'
              : 'relative left-[6px] mx-auto w-full max-w-[900px]'
          }
        >

          {!historyLoading &&
            !isFreshConversationView &&
            displayMessages.length > 0 ? (
            <div
              className='pb-1'
              onWheelCapture={(event) => {
                if (event.deltaY < -2) pauseAutoScroll()
              }}
              onTouchMoveCapture={(event) => {
                const touch = event.touches[0]
                if (!touch) return
                const currentY = touch.clientY
                if (touchYRef.current !== null && currentY > touchYRef.current) {
                  pauseAutoScroll()
                }
                touchYRef.current = currentY
              }}
              onTouchEndCapture={() => {
                touchYRef.current = null
              }}
            >
              {historyLoadingMore ? (
                <div className='text-muted-foreground mb-3 flex items-center justify-center text-xs'>
                  <Loading
                    loading
                    className='!backdrop-blur-0 !static !inset-auto !z-auto !mr-2 !bg-transparent'
                  />
                </div>
              ) : null}
              {shouldShowFlowGuideQuestions && lastFlowGuideWordIndex === -1 ? (
                <GuideQuestions
                  questions={flowChat.guideQuestions}
                  disabled={inputDisabled ?? false}
                  onSelect={(q) => {
                    resetAutoScroll()
                    scrollToBottom()
                    void flowChat.sendMessage(q)
                  }}
                />
              ) : null}
              {isFlow
                ? displayMessages.map((item, index) => (
                  <Fragment key={item.id}>
                    <MessageItem
                      message={item}
                      flowLogo={flowChatData?.logo}
                      hideChart={isAiDataDashboard}
                    />
                    {shouldShowFlowGuideQuestions &&
                      lastFlowGuideWordIndex === index ? (
                      <GuideQuestions
                        questions={flowChat.guideQuestions}
                        disabled={inputDisabled ?? false}
                        onSelect={(q) => {
                          resetAutoScroll()
                          scrollToBottom()
                          void flowChat.sendMessage(q)
                        }}
                      />
                    ) : null}
                  </Fragment>
                ))
                : workspaceDisplayMessages.map((item) => (
                  <WorkspaceMessageRow
                    readonly={item.category === 'guide'}
                    key={item.id}
                    message={item}
                    flowLogo={assistantInfo?.logo}
                    showFixedLogo
                    onRegenerate={handleRegenerate}
                    onEditUserMessage={handleEditUserMessage}
                    isAgent
                  />
                ))}
              <div className='h-px w-full' />
            </div>
          ) : !historyLoading && flowErrorContent ? (
            <div className='flex min-h-52 items-center justify-center'>
              {flowErrorContent}
            </div>
          ) : null}

          {historyLoading ? (
            <div className='text-muted-foreground flex items-center text-sm'>
              <Loading
                loading
                className='!backdrop-blur-0 !static !inset-auto !z-auto !bg-transparent'
              />
            </div>
          ) : showFlowErrorBanner ? (
            <div className='mb-4'>{flowErrorContent}</div>
          ) : null}
        </div>
      </div>

      {!dashboardLayout && !isFreshConversationView ? (
        <div className='mx-auto w-full max-w-[900px] flex-col gap-6'>
          {flowChat.inputForm && <FlowInputForm data={flowChat.inputForm} />}
        </div>
      ) : null}

      <footer
        className={cn(
          'px-4 shadow-none',
          dashboardLayout
            ? 'relative shrink-0 pt-3 pb-0 backdrop-blur pr-0'
            : isFreshConversationView
              ? 'absolute inset-0 z-10 flex items-center justify-center'
              : 'relative shrink-0 pt-3 pb-4 backdrop-blur'
        )}
      >
        <div className='mx-auto flex w-full max-w-[900px] flex-col gap-6'>
          {!dashboardLayout && isFreshConversationView ? (
            <AgentChatWelcomeHero
              title={headerTitle}
              description={
                isAssistant ? assistantInfo?.description : flowInfo?.description
              }
              guideWord={isAssistant ? guideWord : flowInfo?.guideWord}
              logo={isAssistant ? assistantInfo?.logo : flowChatData?.logo}
              type={flowType}
            />
          ) : null}
          {!dashboardLayout &&
            isFreshConversationView &&
            isAssistant &&
            guideQuestions.length > 0 ? (
            <GuideQuestions
              questions={guideQuestions}
              disabled={inputDisabled ?? false}
              onSelect={(q) => {
                resetAutoScroll()
                scrollToBottom()
                void assistantChat.sendMessage(q, assistantSendOptions)
              }}
            />
          ) : null}
          <ChatInput
            disabled={isFlow ? ((Boolean(flowErrorContent) || inputDisabled) ?? false) : false}
            placeholder={
              isAssistant ? assistantChat.placeholder : flowChat.placeholder
            }
            guideQuestions={
              isAssistant ? guideQuestions : flowChat.guideQuestions
            }
            highlightKey={isFlow ? flowChat.inputReadyHighlightKey : undefined}
            onGuideSelect={(q) => {
              resetAutoScroll()
              scrollToBottom()
              if (isAssistant) {
                void assistantChat.sendMessage(q, assistantSendOptions)
                return
              }
              void flowChat.sendMessage(q)
            }}
            allowUpload={
              isFlow ||
              (isAssistant && inputCapabilities.includes('fileUpload'))
            }
            uploadAccepts={isFlow ? flowChat.accepts : '*'}
            interactionState={
              isAssistant
                ? assistantInteractionState
                : {
                  fileUpload: true,
                  voice_input: true,
                }
            }
            onInteractionStateChange={
              isAssistant ? setAssistantInteractionState : undefined
            }
            interactionConfig={inputCapabilities}
            disableCapabilitySwitch={isGenerating}
            onSend={(value, files = [], options) => {
              resetAutoScroll()
              scrollToBottom()
              if (isAssistant) {
                void assistantChat.sendMessage(
                  value,
                  options
                    ? normalizeAssistantSendOptions(options)
                    : assistantSendOptions,
                  files
                )
                return
              }
              void flowChat.sendMessage(
                value,
                files.map((f) => f.filepath),
                files.map((f) => f.filename),
                files
              )
            }}
            showStop={isAssistant ? assistantChat.stop.show : flowChat.stop.show}
            stopDisabled={
              isAssistant ? assistantChat.stop.disable : flowChat.stop.disable
            }
            onStop={isAssistant ? assistantChat.stopRun : flowChat.stopRun}
            flowType={flowType}
            flowId={flowId}
            onNewChat={handleNewChat}
            inputOverrideRequest={isAssistant ? chatInputOverrideRequest : null}
            showQuickActions={!isFreshConversationView}
          />
        </div>

        <ScrollToBottomButton
          visible={showScrollToBottom}
          ariaLabel={t('common.scrollToBottom')}
          onClick={scrollToBottomByButton}
          className='top-2 left-1/2'
        />
      </footer>
    </section>
  )

  const showDashboardPreview = isAiDataDashboard && !isDashboardEditSqlView

  return (
    <div
      ref={chatContainerRef}
      className={cn(
        'relative flex h-full min-h-[560px] overflow-hidden py-6',
        isAiDataDashboard && 'flex-col',
        isDashboardEditSqlView && 'bg-[#EEF2F6] dark:bg-layout',
        isFullscreen && 'bg-background'
      )}
    >
      {dashboardHeader}
      {isAiDataDashboard ? (
        <div
          className={cn(
            'min-h-0 flex-1',
            !isDashboardEditSqlView && 'hidden'
          )}
        >
          <div className='mx-auto h-full w-full max-w-full'>
            <DashboardEditSqlPannel
              flowId={flowId}
              dialogId={activeFlowChatId}
              refreshKey={dashboardEditSqlRefreshKey}
              className='h-full'
            />
          </div>
        </div>
      ) : null}
      {showDashboardPreview ? (
        <div
          className={cn(
            'min-h-0 flex-1 px-8 overflow-auto',
            isDashboardEditSqlView && 'hidden'
          )}
        >
          <div className='mx-auto flex h-full w-full max-w-full min-h-0 flex-col gap-4 lg:flex-row'>
            <div className='min-h-0 shrink-0 lg:h-full w-full lg:w-[68%] 2xl:w-[72%]'>
              <AiDataDashboardPanel
                messages={displayMessages}
                className='h-full overflow-auto'
              />
            </div>
            {renderConversationSection({
              dashboardLayout: true,
              showHeader: false,
            })}
          </div>
        </div>
      ) : null}
      {!isAiDataDashboard ? (
        renderConversationSection()
      ) : (
        null
      )}
    </div>
  )
}
