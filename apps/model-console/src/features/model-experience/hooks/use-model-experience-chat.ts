import {
  createElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type {
  ChatListVO,
  ChatCompleteDTOScene,
  ConversationListVO,
  ConversationUpdateReqDTO,
  ModelExperienceTextParamConfigDTO,
} from '@/servers/api/atai-agent-training/ataiAgentTraining.schemas'
import { Avatar, AvatarFallback, AvatarImage } from '@gce/ui'
import {
  BrainCircuit,
  Copy,
  Maximize2,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { copyText } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import type {
  ChatPlaygroundComposerAction,
  ChatPlaygroundHistoryItem,
  ChatPlaygroundMessage,
  ChatPlaygroundMessageAction,
  ChatPlaygroundMessageFeedbackType,
  ChatPlaygroundMode,
} from '../components/chat'
import {
  buildModelExperienceSubmitPayload,
  createModelExperienceSession,
  deleteModelExperienceSession,
  fetchModelExperienceAvailableModels,
  fetchModelExperienceMessagePage,
  fetchModelExperienceSessionPage,
  renameModelExperienceSession,
  stopModelExperienceStream,
  submitModelExperienceMessageFeedback,
  switchModelExperienceModel,
  updateModelExperienceParams,
  uploadAttachmentFile,
} from '../services/models'
import { streamModelExperience } from '../services/stream'
import { buildComposerActions, buildVisionModes } from '../shared-data'
import type { ModelExperienceAvailableModel } from '../types'

export type ModelExperienceScene = 'text' | 'vision'
export type VisionExperienceMode = 'text-to-image' | 'image-understanding'
export type ModelExperienceParamValues = {
  temperature: number
  topP: number
  maxTokens: number
}

function formatEventTime(date = new Date()) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  const hour = `${date.getHours()}`.padStart(2, '0')
  const minute = `${date.getMinutes()}`.padStart(2, '0')
  const second = `${date.getSeconds()}`.padStart(2, '0')
  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

function buildParamChangeSummary(
  previous: ModelExperienceParamValues,
  next: ModelExperienceParamValues
) {
  const changes: string[] = []
  if (previous.temperature !== next.temperature) {
    changes.push(`temperature ${previous.temperature} → ${next.temperature}`)
  }
  if (previous.topP !== next.topP) {
    changes.push(`top_p ${previous.topP} → ${next.topP}`)
  }
  if (previous.maxTokens !== next.maxTokens) {
    changes.push(`max_tokens ${previous.maxTokens} → ${next.maxTokens}`)
  }
  return changes.join(' | ')
}

const DEFAULT_PARAMS: ModelExperienceParamValues = {
  temperature: 0.5,
  topP: 1,
  maxTokens: 1024,
}

const DEFAULT_MODEL = {
  id: '',
  name: '',
}

const MESSAGE_PAGE_SIZE = 20

function createMessageTitle(label: string): ReactNode {
  return createElement(
    'div',
    {
      className:
        'flex items-center gap-1.5 text-[14px] font-medium text-text-primary',
    },
    createElement(BrainCircuit, {
      className: 'size-3.5 text-text-primary',
      strokeWidth: 2.1,
    }),
    createElement('span', null, label)
  )
}

function createPanelTrailing(): ReactNode {
  return createElement(Maximize2, {
    className: 'size-4 text-text-hint',
    strokeWidth: 2,
  })
}

function createAvatarFallback(displayName?: string) {
  const base = displayName?.trim()
  if (!base) return 'U'
  const parts = base.split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase()
  }
  const word = parts[0]
  if (/[\u4e00-\u9fa5]/.test(word)) return word.slice(0, 2)
  return (word.slice(0, 2) || 'U').toUpperCase()
}

function createUserAvatar(imageUrl?: string, displayName?: string): ReactNode {
  return createElement(
    Avatar,
    { className: 'size-7 shrink-0' },
    createElement(AvatarImage, {
      src: imageUrl || undefined,
      alt: displayName || '',
    }),
    createElement(AvatarFallback, null, createAvatarFallback(displayName))
  )
}

function normalizeParams(
  input?: ModelExperienceTextParamConfigDTO | Record<string, unknown> | null
): ModelExperienceParamValues {
  return {
    temperature:
      typeof input?.temperature === 'number'
        ? input.temperature
        : DEFAULT_PARAMS.temperature,
    topP: typeof input?.topP === 'number' ? input.topP : DEFAULT_PARAMS.topP,
    maxTokens:
      typeof input?.maxTokens === 'number'
        ? input.maxTokens
        : DEFAULT_PARAMS.maxTokens,
  }
}

function getSessionIdFromCreateResponse(data: unknown) {
  if (!data || typeof data !== 'object') return undefined
  // conversationAddPost 返回 SimpleResponseBaseDataTypeString，数据在 data.result 中
  const result = (data as { result?: unknown }).result
  if (typeof result === 'string' && result) return result
  // 直接从 data 取（某些情况下直接返回 id）
  const id = (data as { id?: string }).id
  return typeof id === 'string' ? id : undefined
}

function normalizeModelName(modelName?: string | null) {
  return modelName?.trim() || undefined
}

function resolvePreferredModel(
  models: ModelExperienceAvailableModel[],
  options: {
    routeModelId?: string
    currentModelId?: string
    currentModelName?: string
  }
) {
  const { routeModelId, currentModelId, currentModelName } = options

  return (
    models.find((item) => item.id === routeModelId) ||
    models.find((item) => item.id === currentModelId) ||
    models.find((item) => item.name === currentModelName) ||
    models[0]
  )
}

function resolveSessionState(
  session: ConversationListVO | undefined,
  availableModels: ModelExperienceAvailableModel[],
  fallbackModelId?: string,
  fallbackModelName?: string
) {
  if (!session) {
    return undefined
  }

  const modelId = session.modelId || fallbackModelId || DEFAULT_MODEL.id
  const matchedModel = availableModels.find((item) => item.id === modelId)
  const modelName =
    normalizeModelName(matchedModel?.name) ||
    (modelId === fallbackModelId
      ? normalizeModelName(fallbackModelName)
      : undefined) ||
    modelId ||
    DEFAULT_MODEL.name

  return {
    modelId,
    modelName,
    params: normalizeParams(
      (session.paramConfig as Record<string, unknown> | undefined) || undefined
    ),
  }
}

function mapHistoryItems(
  sessions: ConversationListVO[],
  currentSessionId: string | undefined,
  onSelect: (sessionId: string) => void,
  getText: (key: string) => string
): ChatPlaygroundHistoryItem[] {
  return sessions.map((session, index) => {
    const id = session.id || `session-${index}`
    return {
      id,
      label:
        session.title ||
        getText('page.modelExperience.history.untitledSession'),
      active: id === currentSessionId,
      onClick: () => onSelect(id),
    }
  })
}

function normalizeFeedbackType(
  value: unknown
): ChatPlaygroundMessageFeedbackType {
  return value === 'LIKE' || value === 'DISLIKE' ? value : 'NONE'
}

function getQuestionText(record: ChatListVO) {
  return record.question && typeof record.question === 'object'
    ? ((record.question as Record<string, unknown>).contentText as
        | string
        | undefined) ||
        ((record.question as Record<string, unknown>).text as
          | string
          | undefined) ||
        ''
    : ''
}

function getAnswerText(record: ChatListVO) {
  return record.answer && typeof record.answer === 'object'
    ? ((record.answer as Record<string, unknown>).contentText as
        | string
        | undefined) ||
        ((record.answer as Record<string, unknown>).text as
          | string
          | undefined) ||
        ''
    : ''
}

function getAnswerFeedbackType(
  record: ChatListVO
): ChatPlaygroundMessageFeedbackType {
  if (typeof record.feedback === 'string') {
    return normalizeFeedbackType(record.feedback)
  }

  return record.answer && typeof record.answer === 'object'
    ? normalizeFeedbackType(
        (record.answer as Record<string, unknown>).feedbackType
      )
    : 'NONE'
}

function createAssistantActions({
  messageId,
  feedbackType,
  onCopy,
  onFeedback,
}: {
  messageId?: string
  feedbackType: ChatPlaygroundMessageFeedbackType
  onCopy?: () => void
  onFeedback?: (messageId: string, action: 'LIKE' | 'DISLIKE') => void
}): ChatPlaygroundMessageAction[] {
  const feedbackDisabled = !messageId || !onFeedback

  return [
    {
      id: 'copy',
      icon: createElement(Copy, { className: 'size-3.5', strokeWidth: 2.1 }),
      onClick: onCopy,
    },
    {
      id: 'like',
      icon: createElement(ThumbsUp, {
        className: 'size-3.5',
        strokeWidth: 2.1,
      }),
      onClick:
        messageId && onFeedback
          ? () => onFeedback(messageId, 'LIKE')
          : undefined,
      disabled: feedbackDisabled,
      active: feedbackType === 'LIKE',
    },
    {
      id: 'dislike',
      icon: createElement(ThumbsDown, {
        className: 'size-3.5',
        strokeWidth: 2.1,
      }),
      onClick:
        messageId && onFeedback
          ? () => onFeedback(messageId, 'DISLIKE')
          : undefined,
      disabled: feedbackDisabled,
      active: feedbackType === 'DISLIKE',
    },
  ]
}

function normalizeEventText(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function normalizeEventTimeText(value: unknown) {
  const raw = normalizeEventText(value)
  if (!raw) return ''
  const normalized = raw
    .replace('T', ' ')
    .replace(/\.\d{3}Z$/, '')
    .replace(/Z$/, '')
  const matched = normalized.match(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/)
  return matched?.[0] || ''
}

function resolveEventTime(record: ChatListVO) {
  const source = record as Record<string, unknown>
  const candidates = [
    source.updateTime,
    source.createTime,
    source.gmtModified,
    source.gmtCreate,
    source.createdAt,
    source.updatedAt,
  ]

  for (const candidate of candidates) {
    const time = normalizeEventTimeText(candidate)
    if (time) return time
  }

  return ''
}

function withEventTime(text: string, time: string) {
  if (!text) return ''
  if (text.includes('⏰')) return text
  if (!time) return text
  return `${text} | ⏰ ${time}`
}

function getRecordText(value: unknown) {
  if (!value || typeof value !== 'object') return ''
  const record = value as Record<string, unknown>
  return (
    normalizeEventText(record.contentText) || normalizeEventText(record.text)
  )
}

function toEventParamKey(key: string) {
  if (key === 'maxTokens') return 'max_tokens'
  return key
}

function buildParamChangeEventText(contentJson: unknown) {
  if (!contentJson || typeof contentJson !== 'object') return ''
  const data = contentJson as Record<string, unknown>
  const changes = data.changes
  if (Array.isArray(changes)) {
    const summaries = changes
      .map((item) => {
        if (!item || typeof item !== 'object') return null
        const change = item as Record<string, unknown>
        const key = normalizeEventText(change.key)
        if (!key) return null
        const before = change.before
        const after = change.after
        if (before === after) return null
        return `${toEventParamKey(key)} ${String(before)} → ${String(after)}`
      })
      .filter((item): item is string => Boolean(item))

    if (summaries.length > 0) {
      return `📊 参数变更：${summaries.join(' | ')}`
    }
  }

  return ''
}

function getEventText(record: ChatListVO) {
  const recordSource = record as Record<string, unknown>
  const config =
    recordSource.config && typeof recordSource.config === 'object'
      ? (recordSource.config as Record<string, unknown>)
      : undefined
  const roleType =
    typeof config?.roleType === 'number' ? config.roleType : undefined

  if (roleType !== 3) {
    return ''
  }

  const eventTime = resolveEventTime(record)
  const contentJson =
    config?.contentJson && typeof config.contentJson === 'object'
      ? (config.contentJson as Record<string, unknown>)
      : undefined
  const fromModelId = normalizeEventText(contentJson?.fromModelId)
  const toModelId = normalizeEventText(contentJson?.toModelId)

  if (fromModelId && toModelId && fromModelId === toModelId) {
    return ''
  }

  if (fromModelId || toModelId) {
    const fromModelName =
      normalizeEventText(contentJson?.fromModelName) || fromModelId
    const toModelName =
      normalizeEventText(contentJson?.toModelName) || toModelId
    return withEventTime(
      `🔧 模型已切换： ${fromModelName} → ${toModelName}`,
      eventTime
    )
  }

  const directText =
    getRecordText(record.question) ||
    getRecordText(record.answer) ||
    getRecordText(recordSource.config)

  if (directText) {
    if (/^📊\s*参数变更：|^🔧\s*模型已切换：/.test(directText)) {
      return withEventTime(directText, eventTime)
    }
    if (directText.includes('模型已切换')) {
      return withEventTime(`🔧 ${directText}`, eventTime)
    }
    if (directText.includes('参数变更')) {
      return withEventTime(`📊 ${directText}`, eventTime)
    }
    return ''
  }

  if (!contentJson) {
    return ''
  }

  const modelSwitchText =
    normalizeEventText(contentJson.modelSwitchText) ||
    normalizeEventText(contentJson.contentText)
  if (modelSwitchText) {
    const normalized = modelSwitchText.includes('模型已切换')
      ? `🔧 ${modelSwitchText}`
      : `🔧 模型已切换：${modelSwitchText}`
    return withEventTime(normalized, eventTime)
  }

  const paramChangeText = buildParamChangeEventText(contentJson)
  if (paramChangeText) {
    return withEventTime(paramChangeText, eventTime)
  }

  return ''
}

function mapMessages(
  record: ChatListVO,
  index: number,
  getText: (key: string) => string,
  options?: {
    userAvatar?: ReactNode
    onCopy?: (message: ChatPlaygroundMessage) => void
    onFeedback?: (messageId: string, action: 'LIKE' | 'DISLIKE') => void
  }
): ChatPlaygroundMessage[] {
  const id = record.id || `message-${index}`
  const questionText = getQuestionText(record)
  const answerText = getAnswerText(record)
  const eventText = getEventText(record)
  const feedbackType = getAnswerFeedbackType(record)
  const recordSource = record as Record<string, unknown>

  const config =
    recordSource.config && typeof recordSource.config === 'object'
      ? (recordSource.config as Record<string, unknown>)
      : undefined
  const roleType =
    typeof config?.roleType === 'number' ? config.roleType : undefined
  const isSystemEvent = roleType === 3

  if (isSystemEvent && !eventText) {
    return []
  }

  if (isSystemEvent) {
    return [
      {
        id,
        role: 'event',
        content:
          eventText || getText('page.modelExperience.message.systemTitle'),
      },
    ]
  }

  const messages: ChatPlaygroundMessage[] = []

  if (questionText) {
    messages.push({
      id: `${id}-user`,
      role: 'user',
      content: questionText,
      avatar: options?.userAvatar,
    })
  }

  if (answerText) {
    const message: ChatPlaygroundMessage = {
      id: `${id}-assistant`,
      role: 'assistant',
      content: answerText,
      meta: {
        copyText: answerText,
        messageId: record.id,
        feedbackType,
      },
    }

    messages.push({
      ...message,
      actions: createAssistantActions({
        messageId: message.meta?.messageId,
        feedbackType,
        onCopy: options?.onCopy ? () => options.onCopy?.(message) : undefined,
        onFeedback: options?.onFeedback,
      }),
    })
  }

  if (messages.length > 0) {
    return messages
  }

  return [
    {
      id,
      role: 'panel',
      title: createMessageTitle(
        getText('page.modelExperience.message.systemTitle')
      ),
      trailing: createPanelTrailing(),
      content: getText('page.modelExperience.history.untitledSession'),
    },
  ]
}

function updateMessageById(
  messages: ChatPlaygroundMessage[],
  targetId: string,
  updater: (message: ChatPlaygroundMessage) => ChatPlaygroundMessage
) {
  return messages.map((message) =>
    message.id === targetId ? updater(message) : message
  )
}

function removeMessageById(
  messages: ChatPlaygroundMessage[],
  targetId: string
) {
  return messages.filter((message) => message.id !== targetId)
}

type UploadedAttachment = {
  url: string
  kind: 'image' | 'file'
}

type UploadedAttachmentMap = Record<string, UploadedAttachment>

function getAttachmentFileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`
}

function resolveConversationType(
  scene: ModelExperienceScene,
  visionMode: VisionExperienceMode
): ChatCompleteDTOScene {
  if (scene === 'text') return 'TEXT_CHAT'
  return visionMode === 'image-understanding'
    ? 'IMAGE_UNDERSTANDING'
    : 'IMAGE_GENERATE'
}

function toChronologicalRecords(records: ChatListVO[]) {
  return [...records].reverse()
}

function isImageAttachment(file: File) {
  return file.type.startsWith('image/')
}

function buildTextParamConfig(
  params: ModelExperienceParamValues,
  activeComposerIds: string[],
  conversationType: ChatCompleteDTOScene
): ModelExperienceTextParamConfigDTO & ConversationUpdateReqDTO['paramConfig'] {
  return {
    temperature: params.temperature,
    topP: params.topP,
    maxTokens: params.maxTokens,
    reasoning_enable: activeComposerIds.includes('deep-think'),
    web_search_enabled: activeComposerIds.includes('web-search'),
    conversationType,
  }
}

function buildTextSubmitConfig(activeComposerIds: string[]) {
  return {
    reasoning_enable: activeComposerIds.includes('deep-think'),
    web_search_enabled: activeComposerIds.includes('web-search'),
  }
}

function getContentType(imageUrls: string[], fileUrls: string[]) {
  if (imageUrls.length > 0) return 'IMAGE' as const
  if (fileUrls.length > 0) return 'FILE' as const
  return 'TEXT' as const
}

type NormalizedUploadedAttachments = {
  imageUrls: string[]
  fileUrls: string[]
}

function normalizeUploadedAttachments(
  attachments: UploadedAttachment[]
): NormalizedUploadedAttachments {
  return attachments.reduce(
    (result, attachment) => {
      if (attachment.kind === 'image') {
        return {
          ...result,
          imageUrls: [...result.imageUrls, attachment.url],
        }
      }

      return {
        ...result,
        fileUrls: [...result.fileUrls, attachment.url],
      }
    },
    {
      imageUrls: [] as string[],
      fileUrls: [] as string[],
    }
  )
}

function createUploadedAttachment(file: File, url: string): UploadedAttachment {
  return {
    url,
    kind: isImageAttachment(file) ? 'image' : 'file',
  }
}

function resolveVisionImageSize(ratio: string) {
  const sizeMap: Record<string, string> = {
    '1:1': '1024x1024',
    '2:3': '1024x1536',
    '3:4': '1024x1365',
    '4:3': '1365x1024',
    '9:16': '1024x1820',
    '16:9': '1820x1024',
  }

  return sizeMap[ratio] ?? sizeMap['1:1']
}

export function useModelExperienceChat({
  scene,
  spaceId,
  initialVisionMode = 'text-to-image',
  routeModelId,
}: {
  scene: ModelExperienceScene
  spaceId?: string
  initialVisionMode?: VisionExperienceMode
  routeModelId?: string
}) {
  const { t } = useTranslation()
  const { userInfo } = useAuth()
  const [prompt, setPrompt] = useState('')
  const [sessions, setSessions] = useState<ConversationListVO[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string>()
  const [messages, setMessages] = useState<ChatPlaygroundMessage[]>([])
  const messagesRef = useRef<ChatPlaygroundMessage[]>([])
  const [params, setParamsState] =
    useState<ModelExperienceParamValues>(DEFAULT_PARAMS)
  const [activeComposerIds, setActiveComposerIds] = useState<string[]>([
    'deep-think',
  ])
  const [visionMode, setVisionMode] =
    useState<VisionExperienceMode>(initialVisionMode)
  const [visionAspectRatio, setVisionAspectRatio] = useState('1:1')
  const [visionStyle, setVisionStyle] = useState('photography')
  const [isStreaming, setIsStreaming] = useState(false)
  const [isInitializing, setIsInitializing] = useState(false)
  const [isModelLoading, setIsModelLoading] = useState(false)
  const [sessionSwitching, setSessionSwitching] = useState(false)
  const [modelSwitching, setModelSwitching] = useState(false)
  const [paramUpdating, setParamUpdating] = useState(false)
  const [currentModelId, setCurrentModelId] = useState(DEFAULT_MODEL.id)
  const [currentModelName, setCurrentModelName] = useState(DEFAULT_MODEL.name)
  const [availableModels, setAvailableModels] = useState<
    ModelExperienceAvailableModel[]
  >([])
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([])
  const [uploadedVisionAttachments, setUploadedVisionAttachments] =
    useState<UploadedAttachmentMap>({})
  const [attachmentPanelOpen, setAttachmentPanelOpen] = useState(false)
  const [visionAttachmentUploading, setVisionAttachmentUploading] =
    useState(false)
  const [messagePage, setMessagePage] = useState(1)
  const [hasMoreMessages, setHasMoreMessages] = useState(false)
  const [loadingMoreMessages, setLoadingMoreMessages] = useState(false)

  const currentRequestIdRef = useRef<string | undefined>(undefined)
  const streamAbortControllerRef = useRef<AbortController | null>(null)
  const sendInFlightRef = useRef(false)
  const paramsDirtyRef = useRef(false)
  const initialSessionLoadedRef = useRef(false)
  const lastSyncedParamsRef = useRef<ModelExperienceParamValues>(DEFAULT_PARAMS)
  const routeModelAppliedRef = useRef(false)
  const latestSessionRequestRef = useRef(0)
  const latestSessionsLoadRequestRef = useRef(0)
  const sessionsRef = useRef<ConversationListVO[]>([])
  const currentSessionIdRef = useRef<string | undefined>(undefined)
  const attachmentFilesRef = useRef<File[]>([])
  const pendingVisionUploadKeysRef = useRef<Set<string>>(new Set())
  const currentModelIdRef = useRef(DEFAULT_MODEL.id)
  const currentModelNameRef = useRef(DEFAULT_MODEL.name)
  const currentUserAvatar = useMemo(
    () =>
      createUserAvatar(
        userInfo?.imageUrl,
        userInfo?.name || userInfo?.username
      ),
    [userInfo?.imageUrl, userInfo?.name, userInfo?.username]
  )
  const conversationType = useMemo(
    () => resolveConversationType(scene, visionMode),
    [scene, visionMode]
  )

  const applySessionState = useCallback(
    (sessionList: ConversationListVO[], targetSessionId?: string) => {
      if (!targetSessionId) return

      const resolvedState = resolveSessionState(
        sessionList.find((item) => item.id === targetSessionId),
        availableModels,
        currentModelIdRef.current,
        currentModelNameRef.current
      )

      if (!resolvedState) return

      setCurrentModelId(resolvedState.modelId)
      setCurrentModelName(resolvedState.modelName)
      setParamsState(resolvedState.params)
      lastSyncedParamsRef.current = resolvedState.params
      paramsDirtyRef.current = false
    },
    [availableModels]
  )

  const clearAttachmentSelection = useCallback(() => {
    setAttachmentFiles([])
    setAttachmentPanelOpen(false)
    setUploadedVisionAttachments({})
    pendingVisionUploadKeysRef.current.clear()
    setVisionAttachmentUploading(false)
  }, [])

  const appendSystemEventMessage = useCallback(
    (content: string) => {
      setMessages((previous) => [
        ...previous,
        {
          id: `event-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'event',
          content,
          animate: true,
        },
      ])
    },
    [t]
  )

  const setParams = useCallback((next: ModelExperienceParamValues) => {
    paramsDirtyRef.current = true
    setParamsState(normalizeParams(next))
  }, [])

  const handleCopyMessage = useCallback(
    async (message: ChatPlaygroundMessage) => {
      const text =
        typeof message.meta?.copyText === 'string'
          ? message.meta.copyText.trim()
          : ''
      if (!text) return

      const copied = await copyText(text)
      if (copied) {
        toast.success(t('api.copySuccess'))
        return
      }

      toast.error(t('page.modelExperience.toast.submitFailed'))
    },
    [t]
  )

  function buildAssistantMessageState(
    message: ChatPlaygroundMessage,
    overrides?: {
      copyText?: string
      messageId?: string
      feedbackType?: ChatPlaygroundMessageFeedbackType
    }
  ): ChatPlaygroundMessage {
    if (message.role !== 'assistant') return message

    const copyValue = overrides?.copyText ?? message.meta?.copyText
    const messageId = overrides?.messageId ?? message.meta?.messageId
    const feedbackType =
      overrides?.feedbackType ?? message.meta?.feedbackType ?? 'NONE'

    const nextMessage: ChatPlaygroundMessage = {
      ...message,
      meta: {
        ...message.meta,
        copyText: copyValue,
        messageId,
        feedbackType,
      },
    }

    return {
      ...nextMessage,
      actions: createAssistantActions({
        messageId,
        feedbackType,
        onCopy: () => void handleCopyMessage(nextMessage),
        onFeedback: (targetMessageId, action) =>
          void handleMessageFeedback(targetMessageId, action),
      }),
    }
  }

  const handleMessageFeedback = useCallback(
    async (messageId: string, action: 'LIKE' | 'DISLIKE') => {
      const targetMessage = messagesRef.current.find(
        (message) =>
          message.role === 'assistant' && message.meta?.messageId === messageId
      )
      const currentFeedbackType = targetMessage?.meta?.feedbackType ?? 'NONE'
      const nextFeedbackType = currentFeedbackType === action ? 'NONE' : action

      setMessages((previous) =>
        previous.map((message) => {
          if (
            message.role !== 'assistant' ||
            message.meta?.messageId !== messageId
          )
            return message
          return buildAssistantMessageState(message, {
            feedbackType: nextFeedbackType,
          })
        })
      )

      const result = await submitModelExperienceMessageFeedback({
        messageId,
        action,
      })

      if (result.error) {
        setMessages((previous) =>
          previous.map((message) => {
            if (
              message.role !== 'assistant' ||
              message.meta?.messageId !== messageId
            )
              return message
            return buildAssistantMessageState(message, {
              feedbackType: currentFeedbackType,
            })
          })
        )
        toast.error(t('page.modelExperience.toast.submitFailed'))
        return
      }

      const resolvedFeedbackType = normalizeFeedbackType(
        result.data?.feedbackType ?? nextFeedbackType
      )

      setMessages((previous) =>
        previous.map((message) => {
          if (
            message.role !== 'assistant' ||
            message.meta?.messageId !== messageId
          )
            return message
          return buildAssistantMessageState(message, {
            feedbackType: resolvedFeedbackType,
          })
        })
      )
    },
    [t]
  )

  const stopStream = useCallback(async () => {
    const requestId = currentRequestIdRef.current
    streamAbortControllerRef.current?.abort()
    if (!currentSessionId || !requestId) return

    await stopModelExperienceStream({
      sessionId: currentSessionId,
      requestId,
    })
    setMessages((previous) =>
      previous
        .map((message) => {
          if (!message.loading) return message

          if (message.role === 'assistant') {
            return {
              ...message,
              content:
                typeof message.content === 'string' &&
                message.content === t('page.modelExperience.message.generating')
                  ? ''
                  : message.content,
              loading: false,
            }
          }

          if (message.role === 'panel') {
            return {
              ...message,
              loading: false,
            }
          }

          return message
        })
        .filter(
          (message) =>
            !(
              message.role === 'panel' &&
              typeof message.content === 'string' &&
              !message.content.trim() &&
              !message.loading
            )
        )
    )
    setIsStreaming(false)
  }, [currentSessionId, t])

  const loadSessionMessages = useCallback(
    async (sessionId: string, options?: { showSwitching?: boolean }) => {
      const requestId = latestSessionRequestRef.current + 1
      latestSessionRequestRef.current = requestId

      if (options?.showSwitching) {
        setSessionSwitching(true)
      }

      try {
        const { data: messageData } = await fetchModelExperienceMessagePage({
          conversationId: sessionId,
          current: 1,
          size: MESSAGE_PAGE_SIZE,
        })

        if (requestId !== latestSessionRequestRef.current) {
          return
        }

        const records = toChronologicalRecords(messageData?.content || [])
        setMessages(
          records.flatMap((item, index) =>
            mapMessages(item, index, t, {
              userAvatar: currentUserAvatar,
              onCopy: (message) => void handleCopyMessage(message),
              onFeedback: (messageId, action) =>
                void handleMessageFeedback(messageId, action),
            })
          )
        )
        const pagination =
          messageData && typeof messageData === 'object'
            ? (messageData as Record<string, unknown>).page
            : undefined
        const total =
          pagination && typeof pagination === 'object'
            ? Number((pagination as Record<string, unknown>).total || 0)
            : records.length
        setMessagePage(1)
        setHasMoreMessages(records.length < total)
        setLoadingMoreMessages(false)
      } finally {
        if (
          options?.showSwitching &&
          requestId === latestSessionRequestRef.current
        ) {
          setSessionSwitching(false)
        }
      }
    },
    [currentUserAvatar, handleCopyMessage, handleMessageFeedback, t]
  )

  const selectSession = useCallback(
    async (sessionId: string) => {
      setCurrentSessionId(sessionId)
      applySessionState(sessionsRef.current, sessionId)
      await loadSessionMessages(sessionId, { showSwitching: true })
    },
    [applySessionState, loadSessionMessages]
  )

  const loadMoreMessages = useCallback(async () => {
    if (!currentSessionId || loadingMoreMessages || !hasMoreMessages) return

    const nextPage = messagePage + 1
    setLoadingMoreMessages(true)

    try {
      const { data: messageData, error } =
        await fetchModelExperienceMessagePage({
          conversationId: currentSessionId,
          current: nextPage,
          size: MESSAGE_PAGE_SIZE,
        })

      if (error || !messageData) {
        return
      }

      const records = messageData.content || []
      if (records.length === 0) {
        setHasMoreMessages(false)
        return
      }

      const chronologicalRecords = toChronologicalRecords(records)

      setMessages((previous) => {
        const existingIds = new Set(previous.map((message) => message.id))
        const olderMessages: ChatPlaygroundMessage[] = []

        chronologicalRecords.forEach((item, index) => {
          const mappedMessages = mapMessages(item, previous.length + index, t, {
            userAvatar: currentUserAvatar,
            onCopy: (message) => void handleCopyMessage(message),
            onFeedback: (messageId, action) =>
              void handleMessageFeedback(messageId, action),
          })

          mappedMessages.forEach((mapped) => {
            if (!existingIds.has(mapped.id)) {
              olderMessages.push(mapped)
              existingIds.add(mapped.id)
            }
          })
        })

        return [...olderMessages, ...previous]
      })

      const pagination =
        messageData && typeof messageData === 'object'
          ? (messageData as Record<string, unknown>).page
          : undefined
      const total =
        pagination && typeof pagination === 'object'
          ? Number((pagination as Record<string, unknown>).total || 0)
          : 0
      const loaded = nextPage * MESSAGE_PAGE_SIZE
      setMessagePage(nextPage)
      setHasMoreMessages(total > loaded)
    } finally {
      setLoadingMoreMessages(false)
    }
  }, [
    currentSessionId,
    currentUserAvatar,
    handleCopyMessage,
    handleMessageFeedback,
    hasMoreMessages,
    loadingMoreMessages,
    messagePage,
    t,
  ])

  const loadSessions = useCallback(
    async (options?: {
      preferredSessionId?: string
      skipAutoSelect?: boolean
    }) => {
      const loadRequestId = latestSessionsLoadRequestRef.current + 1
      latestSessionsLoadRequestRef.current = loadRequestId
      const { data } = await fetchModelExperienceSessionPage({
        current: 1,
        size: 20,
        conversationType,
      })
      if (loadRequestId !== latestSessionsLoadRequestRef.current) {
        return sessionsRef.current
      }
      const sessionList = data?.content || []
      setSessions(sessionList)

      const preferredSessionId = options?.preferredSessionId
      const existingSessionId = sessionList.find(
        (item) => item.id === currentSessionIdRef.current
      )?.id
      const targetSessionId =
        (preferredSessionId &&
          sessionList.find((item) => item.id === preferredSessionId)?.id) ||
        existingSessionId ||
        sessionList[0]?.id

      if (!targetSessionId) {
        setCurrentSessionId(undefined)
        setMessages([])
        setMessagePage(1)
        setHasMoreMessages(false)
        setLoadingMoreMessages(false)
        return sessionList
      }

      applySessionState(sessionList, targetSessionId)

      if (options?.skipAutoSelect) {
        return sessionList
      }

      if (
        !initialSessionLoadedRef.current ||
        currentSessionIdRef.current !== targetSessionId
      ) {
        initialSessionLoadedRef.current = true
        await selectSession(targetSessionId)
      }

      return sessionList
    },
    [applySessionState, conversationType, selectSession]
  )

  useEffect(() => {
    sessionsRef.current = sessions
  }, [sessions])

  useEffect(() => {
    currentSessionIdRef.current = currentSessionId
  }, [currentSessionId])

  useEffect(() => {
    attachmentFilesRef.current = attachmentFiles
  }, [attachmentFiles])

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    currentModelIdRef.current = currentModelId
    currentModelNameRef.current = currentModelName
  }, [currentModelId, currentModelName])

  useEffect(() => {
    if (scene !== 'vision') return

    clearAttachmentSelection()
  }, [clearAttachmentSelection, scene, visionMode])

  useEffect(() => {
    void loadSessions()
  }, [loadSessions])

  useEffect(() => {
    let mounted = true

    const loadAvailableModels = async () => {
      setIsModelLoading(true)
      const models = await fetchModelExperienceAvailableModels(spaceId)
      if (!mounted) return

      setAvailableModels(models)

      const preferredModel = resolvePreferredModel(models, {
        routeModelId,
        currentModelId: currentModelIdRef.current,
        currentModelName: currentModelNameRef.current,
      })

      if (preferredModel) {
        if (
          !routeModelAppliedRef.current &&
          preferredModel.id === routeModelId
        ) {
          routeModelAppliedRef.current = true
        }
        setCurrentModelId(preferredModel.id)
        setCurrentModelName(preferredModel.name)
      }

      setIsModelLoading(false)
    }

    void loadAvailableModels()

    return () => {
      mounted = false
    }
  }, [routeModelId, spaceId])

  const createConversation = useCallback(async () => {
    streamAbortControllerRef.current?.abort()
    currentRequestIdRef.current = undefined
    setIsStreaming(false)
    setPrompt('')
    setAttachmentFiles([])
    setAttachmentPanelOpen(false)
    setMessages([])

    setIsInitializing(true)
    const { data, error } = await createModelExperienceSession({
      title: t('page.modelExperience.history.newConversation'),
      modelId: currentModelId,
      conversationType,
      paramConfig: buildTextParamConfig(
        params,
        activeComposerIds,
        conversationType
      ),
    })
    setIsInitializing(false)

    if (error) {
      toast.error(t('page.modelExperience.toast.createSessionFailed'))
      return
    }

    const sessionId = getSessionIdFromCreateResponse(data)
    if (!sessionId) {
      toast.error(t('page.modelExperience.toast.noSessionId'))
      return
    }

    setCurrentSessionId(sessionId)
    initialSessionLoadedRef.current = true
    setSessions((previous) => [
      {
        id: sessionId,
        title: t('page.modelExperience.history.newConversation'),
        modelId: currentModelId,
      },
      ...previous.filter((session) => session.id !== sessionId),
    ])
    setMessages([])
    void loadSessions({ preferredSessionId: sessionId })
  }, [
    activeComposerIds,
    conversationType,
    currentModelId,
    loadSessions,
    params,
    t,
  ])

  const commitParams = useCallback(async () => {
    if (!currentSessionId || !paramsDirtyRef.current) return

    const currentParams = normalizeParams(params)
    setParamUpdating(true)

    try {
      const result = await updateModelExperienceParams(scene, {
        sessionId: currentSessionId,
        paramConfig: buildTextParamConfig(
          currentParams,
          activeComposerIds,
          conversationType
        ),
      })

      if (result.error) return

      const summary = buildParamChangeSummary(
        lastSyncedParamsRef.current,
        currentParams
      )

      if (summary) {
        appendSystemEventMessage(
          t('page.modelExperience.events.paramChanged', {
            summary,
            time: formatEventTime(),
          })
        )
      }

      lastSyncedParamsRef.current = currentParams
      paramsDirtyRef.current = false
    } finally {
      setParamUpdating(false)
    }
  }, [
    activeComposerIds,
    appendSystemEventMessage,
    conversationType,
    currentSessionId,
    params,
    scene,
    t,
  ])

  const ensureSession = useCallback(
    async (seedText: string) => {
      if (currentSessionId) return currentSessionId

      setIsInitializing(true)
      const { data, error } = await createModelExperienceSession({
        title: seedText.slice(0, 20),
        modelId: currentModelId,
        conversationType,
        paramConfig: buildTextParamConfig(
          params,
          activeComposerIds,
          conversationType
        ),
      })
      setIsInitializing(false)

      if (error) {
        throw new Error(t('page.modelExperience.toast.createSessionFailed'))
      }

      const sessionId = getSessionIdFromCreateResponse(data)
      if (!sessionId) {
        throw new Error(t('page.modelExperience.toast.noSessionId'))
      }

      setCurrentSessionId(sessionId)
      initialSessionLoadedRef.current = true
      await loadSessions({
        preferredSessionId: sessionId,
        skipAutoSelect: true,
      })

      return sessionId
    },
    [
      activeComposerIds,
      conversationType,
      currentModelId,
      currentSessionId,
      loadSessions,
      params,
      t,
    ]
  )

  const switchModel = useCallback(
    async (nextModel: ModelExperienceAvailableModel) => {
      if (
        nextModel.id === currentModelId &&
        nextModel.name === currentModelName
      ) {
        return
      }

      const previousModelId = currentModelId
      const previousModelName = currentModelName

      if (!currentSessionId) {
        setCurrentModelId(nextModel.id)
        setCurrentModelName(nextModel.name)
        return
      }

      setModelSwitching(true)

      try {
        const { error } = await switchModelExperienceModel({
          sessionId: currentSessionId,
          targetModelId: nextModel.id,
          targetModelName: nextModel.name,
          currentParamConfig: buildTextParamConfig(
            params,
            activeComposerIds,
            conversationType
          ),
        })

        if (error) {
          setCurrentModelId(previousModelId)
          setCurrentModelName(previousModelName)
          toast.error(t('page.modelExperience.toast.switchModelFailed'))
          return
        }

        await loadSessions({
          preferredSessionId: currentSessionId,
          skipAutoSelect: true,
        })
        await loadSessionMessages(currentSessionId)

        appendSystemEventMessage(
          t('page.modelExperience.events.modelSwitched', {
            from: previousModelName || previousModelId,
            to: nextModel.name,
            time: formatEventTime(),
          })
        )
      } finally {
        setModelSwitching(false)
      }
    },
    [
      activeComposerIds,
      appendSystemEventMessage,
      conversationType,
      currentModelId,
      currentModelName,
      currentSessionId,
      loadSessions,
      loadSessionMessages,
      params,
      t,
    ]
  )

  const renameSession = useCallback(
    async (sessionId: string, nextName: string) => {
      const trimmedName = nextName.trim()
      if (!trimmedName) return false

      const existingTitle = sessions
        .find((session) => session.id === sessionId)
        ?.title?.trim()
      if (existingTitle === trimmedName) return true

      const previousTitle =
        existingTitle || t('page.modelExperience.history.untitledSession')

      const { error } = await renameModelExperienceSession({
        conversationId: sessionId,
        title: trimmedName,
      })

      if (error) {
        toast.error(t('page.modelExperience.toast.updateParamsFailed'))
        return false
      }

      setSessions((previous) =>
        previous.map((session) =>
          session.id === sessionId
            ? {
                ...session,
                title: trimmedName,
              }
            : session
        )
      )

      appendSystemEventMessage(
        `📝 会话已重命名：${previousTitle} → ${trimmedName} | ⏰ ${formatEventTime()}`
      )

      return true
    },
    [appendSystemEventMessage, sessions, t]
  )

  const deleteSession = useCallback(
    async (sessionId: string) => {
      const { error } = await deleteModelExperienceSession({
        conversationId: sessionId,
      })

      if (error) {
        toast.error(t('page.modelExperience.toast.updateParamsFailed'))
        return false
      }

      const fallbackSessionId = sessions.find(
        (session) => session.id && session.id !== sessionId
      )?.id

      setSessions((previous) =>
        previous.filter((session) => session.id !== sessionId)
      )

      if (currentSessionId !== sessionId) {
        return true
      }

      if (!fallbackSessionId) {
        setCurrentSessionId(undefined)
        setMessages([])
        return true
      }

      void selectSession(fallbackSessionId)
      return true
    },
    [currentSessionId, selectSession, sessions, t]
  )

  const openAttachmentPanel = useCallback(() => {
    setAttachmentPanelOpen(true)
  }, [])

  const closeAttachmentPanel = useCallback(() => {
    setAttachmentPanelOpen(false)
  }, [])

  const uploadSelectedFiles = useCallback(
    (files: File[]) => {
      files.forEach((file) => {
        pendingVisionUploadKeysRef.current.add(getAttachmentFileKey(file))
      })
      setVisionAttachmentUploading(pendingVisionUploadKeysRef.current.size > 0)

      files.forEach((file) => {
        const fileKey = getAttachmentFileKey(file)

        void uploadAttachmentFile(file)
          .then((url) => {
            const stillExists = attachmentFilesRef.current.some(
              (item) => getAttachmentFileKey(item) === fileKey
            )
            if (!stillExists) return

            setUploadedVisionAttachments((previous) => ({
              ...previous,
              [fileKey]: createUploadedAttachment(file, url),
            }))
          })
          .catch((error) => {
            setAttachmentFiles((previous) =>
              previous.filter((item) => getAttachmentFileKey(item) !== fileKey)
            )
            setUploadedVisionAttachments((previous) => {
              const next = { ...previous }
              delete next[fileKey]
              return next
            })
            toast.error(
              error instanceof Error && error.message
                ? error.message
                : t('uploadFile.uploadFailed')
            )
          })
          .finally(() => {
            pendingVisionUploadKeysRef.current.delete(fileKey)
            setVisionAttachmentUploading(
              pendingVisionUploadKeysRef.current.size > 0
            )
          })
      })
    },
    [t]
  )

  const addAttachmentFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return
      const filesToUpload: File[] = []
      setAttachmentFiles((previous) => {
        const merged = [...previous]
        files.forEach((file) => {
          const fileKey = getAttachmentFileKey(file)
          const exists = merged.some(
            (item) => getAttachmentFileKey(item) === fileKey
          )
          if (!exists) {
            merged.push(file)
            filesToUpload.push(file)
          }
        })
        return merged
      })
      setAttachmentPanelOpen(true)
      if (filesToUpload.length > 0) {
        uploadSelectedFiles(filesToUpload)
      }
    },
    [uploadSelectedFiles]
  )

  const removeAttachmentFile = useCallback((targetIndex: number) => {
    setAttachmentFiles((previous) => {
      const targetFile = previous[targetIndex]
      if (targetFile) {
        const fileKey = getAttachmentFileKey(targetFile)
        pendingVisionUploadKeysRef.current.delete(fileKey)
        setUploadedVisionAttachments((uploadedPrevious) => {
          const next = { ...uploadedPrevious }
          delete next[fileKey]
          return next
        })
      }

      const nextFiles = previous.filter((_, index) => index !== targetIndex)
      setVisionAttachmentUploading(pendingVisionUploadKeysRef.current.size > 0)
      return nextFiles
    })
  }, [])

  const handleVisionModeChange = useCallback(
    (nextMode: VisionExperienceMode) => {
      if (nextMode === visionMode) return

      latestSessionRequestRef.current += 1
      latestSessionsLoadRequestRef.current += 1
      initialSessionLoadedRef.current = false

      setSessions([])
      setCurrentSessionId(undefined)
      setMessages([])
      setMessagePage(1)
      setHasMoreMessages(false)
      setLoadingMoreMessages(false)
      clearAttachmentSelection()

      setVisionMode(nextMode)
    },
    [clearAttachmentSelection, visionMode]
  )

  const sendMessage = useCallback(async () => {
    const nextPrompt = prompt.trim()
    if (!nextPrompt || isStreaming || sendInFlightRef.current) return

    sendInFlightRef.current = true

    try {
      let sessionId = currentSessionId
      try {
        sessionId = await ensureSession(nextPrompt)
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : t('page.modelExperience.toast.createSessionFailed')
        )
        return
      }

      if (!sessionId) return

      let uploadedAttachments: UploadedAttachment[] = []
      if (attachmentFiles.length > 0) {
        if (pendingVisionUploadKeysRef.current.size > 0) {
          return
        }

        const resolvedUploads = attachmentFiles
          .map((file) => uploadedVisionAttachments[getAttachmentFileKey(file)])
          .filter((item): item is UploadedAttachment => Boolean(item))

        if (resolvedUploads.length !== attachmentFiles.length) {
          toast.error(t('uploadFile.uploadFailed'))
          return
        }

        uploadedAttachments = resolvedUploads
      }

      const { imageUrls, fileUrls } =
        normalizeUploadedAttachments(uploadedAttachments)

      if (
        scene === 'vision' &&
        visionMode === 'image-understanding' &&
        imageUrls.length === 0
      ) {
        toast.warning(t('page.modelExperience.toast.noImageUrlForVision'))
        return
      }

      const userMessageId = `user-${Date.now()}`
      const assistantMessageId = `assistant-${Date.now()}`
      const thinkingMessageId = `thinking-${Date.now()}`

      const upsertThinkingMessage = (
        previous: ChatPlaygroundMessage[],
        content: string,
        loading: boolean
      ) => {
        if (!content.trim()) return previous

        const hasThinkingMessage = previous.some(
          (message) => message.id === thinkingMessageId
        )

        if (hasThinkingMessage) {
          return updateMessageById(previous, thinkingMessageId, (message) => ({
            ...message,
            content,
            loading,
            collapsible: true,
            defaultCollapsed: false,
            autoCollapseOnComplete: true,
          }))
        }

        const nextMessage: ChatPlaygroundMessage = {
          id: thinkingMessageId,
          role: 'panel',
          title: createMessageTitle(t('page.modelExperience.message.thinking')),
          content,
          loading,
          animate: true,
          collapsible: true,
          defaultCollapsed: false,
          autoCollapseOnComplete: true,
        }

        const assistantIndex = previous.findIndex(
          (message) => message.id === assistantMessageId
        )
        if (assistantIndex < 0) {
          return [...previous, nextMessage]
        }

        const nextMessages = [...previous]
        nextMessages.splice(assistantIndex, 0, nextMessage)
        return nextMessages
      }

      const requestPayload = buildModelExperienceSubmitPayload({
        scene,
        visionMode,
        payload:
          scene === 'text'
            ? {
                conversationId: sessionId,
                contentType: getContentType(imageUrls, fileUrls),
                contentText: nextPrompt,
                imageUrls,
                fileUrls,
                stream: true,
                config: buildTextSubmitConfig(activeComposerIds),
              }
            : visionMode === 'text-to-image'
              ? {
                  conversationId: sessionId,
                  prompt: nextPrompt,
                  imageCount: 1,
                  imageSize: resolveVisionImageSize(visionAspectRatio),
                  referenceImageUrls: imageUrls,
                  stream: true,
                  imageRatio: visionAspectRatio,
                  imageStyle: visionStyle,
                }
              : {
                  conversationId: sessionId,
                  contentText: nextPrompt,
                  imageUrls,
                  stream: true,
                },
      })

      setPrompt('')
      clearAttachmentSelection()
      setMessages((previous) => {
        const baseMessages = previous.filter(
          (message) => !(message.role === 'assistant' && message.loading)
        )

        return [
          ...baseMessages,
          {
            id: userMessageId,
            role: 'user',
            content: nextPrompt,
            avatar: currentUserAvatar,
            animate: true,
          },
          {
            id: assistantMessageId,
            role: 'assistant',
            content: '',
            loading: true,
            animate: true,
          },
        ]
      })

      const controller = new AbortController()
      streamAbortControllerRef.current = controller
      currentRequestIdRef.current = undefined
      setIsStreaming(true)

      let assistantText = ''
      let reasoningText = ''
      let streamMessageId: string | undefined
      let hasReasoningStream = false

      try {
        const streamResult = await streamModelExperience({
          payload: requestPayload,
          signal: controller.signal,
          onMeta(meta) {
            if (meta.requestId) {
              currentRequestIdRef.current = meta.requestId
            }

            if (meta.messageId) {
              streamMessageId = meta.messageId
              setMessages((previous) =>
                updateMessageById(previous, assistantMessageId, (message) =>
                  buildAssistantMessageState(message, {
                    copyText:
                      typeof message.content === 'string'
                        ? message.content
                        : assistantText,
                    messageId: meta.messageId,
                  })
                )
              )
            }
          },
          onMessageDelta(chunk) {
            assistantText += chunk
            setMessages((previous) =>
              updateMessageById(previous, assistantMessageId, (message) =>
                buildAssistantMessageState(
                  {
                    ...message,
                    content: assistantText,
                    loading: false,
                  },
                  {
                    copyText: assistantText,
                    messageId: streamMessageId,
                  }
                )
              )
            )
          },
          onReasoningDelta(chunk) {
            reasoningText += chunk
            hasReasoningStream = true
            setMessages((previous) =>
              upsertThinkingMessage(previous, reasoningText, true)
            )
          },
        })

        const finalMessageId = streamResult.meta.messageId || streamMessageId
        if (streamResult.assistantText) {
          setMessages((previous) =>
            updateMessageById(previous, assistantMessageId, (message) =>
              buildAssistantMessageState(
                {
                  ...message,
                  content: streamResult.assistantText,
                  loading: false,
                },
                {
                  copyText: streamResult.assistantText,
                  messageId: finalMessageId,
                }
              )
            )
          )
        } else if (streamResult.aborted) {
          setMessages((previous) =>
            updateMessageById(previous, assistantMessageId, (message) =>
              buildAssistantMessageState(
                {
                  ...message,
                  loading: false,
                },
                {
                  copyText: assistantText,
                  messageId: finalMessageId,
                }
              )
            )
          )
        }

        if (hasReasoningStream || reasoningText.trim()) {
          const finalReasoningText = streamResult.reasoningText || reasoningText
          if (finalReasoningText.trim()) {
            setMessages((previous) =>
              upsertThinkingMessage(previous, finalReasoningText, false)
            )
          }
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error && error.message.trim()
            ? error.message
            : t('page.modelExperience.message.replyFailedRetry')
        setMessages((previous) => {
          const nextMessages =
            hasReasoningStream || reasoningText.trim()
              ? removeMessageById(previous, thinkingMessageId)
              : previous

          return updateMessageById(
            nextMessages,
            assistantMessageId,
            (message) => ({
              ...message,
              content: errorMessage,
              loading: false,
              status: 'error',
            })
          )
        })
        toast.error(errorMessage)
      } finally {
        setIsStreaming(false)
        streamAbortControllerRef.current = null
        currentRequestIdRef.current = undefined
        await loadSessions()
      }
    } finally {
      sendInFlightRef.current = false
    }
  }, [
    activeComposerIds,
    attachmentFiles,
    currentSessionId,
    currentUserAvatar,
    clearAttachmentSelection,
    ensureSession,
    isStreaming,
    loadSessions,
    prompt,
    scene,
    t,
    uploadedVisionAttachments,
    visionAspectRatio,
    visionMode,
    visionStyle,
  ])

  const toggleComposerAction = useCallback((id: string) => {
    setActiveComposerIds((previous) => {
      const exists = previous.includes(id)
      if (exists) {
        return previous.filter((item) => item !== id)
      }

      if (id === 'web-search') {
        return [...previous.filter((item) => item !== 'knowledge'), id]
      }

      if (id === 'knowledge') {
        return [...previous.filter((item) => item !== 'web-search'), id]
      }

      return [...previous, id]
    })
  }, [])

  const historyItems = useMemo(
    () =>
      mapHistoryItems(
        sessions,
        currentSessionId,
        (sessionId) => void selectSession(sessionId),
        (key) => t(key)
      ),
    [currentSessionId, selectSession, sessions, t]
  )

  const composerActions = useMemo<ChatPlaygroundComposerAction[]>(
    () =>
      buildComposerActions(activeComposerIds, toggleComposerAction, (key) =>
        t(key)
      ),
    [activeComposerIds, t, toggleComposerAction]
  )

  const modes = useMemo<ChatPlaygroundMode[] | undefined>(
    () =>
      scene === 'vision'
        ? buildVisionModes(visionMode, handleVisionModeChange, (key) => t(key))
        : undefined,
    [handleVisionModeChange, scene, t, visionMode]
  )

  const attachmentUploadStatuses = useMemo(
    () =>
      Object.fromEntries(
        attachmentFiles.map((file) => {
          const fileKey = getAttachmentFileKey(file)
          const status = pendingVisionUploadKeysRef.current.has(fileKey)
            ? 'uploading'
            : uploadedVisionAttachments[fileKey]
              ? 'success'
              : undefined

          return [fileKey, status]
        })
      ) as Record<string, 'uploading' | 'success' | undefined>,
    [attachmentFiles, uploadedVisionAttachments, visionAttachmentUploading]
  )

  return {
    prompt,
    setPrompt,
    createConversation,
    historyItems,
    composerActions,
    messages,
    hasMoreMessages,
    loadingMoreMessages,
    loadMoreMessages,
    modes,
    params,
    setParams,
    sendMessage,
    stopStream,
    isStreaming,
    isInitializing,
    isModelLoading,
    sessionSwitching,
    modelSwitching,
    paramUpdating,
    availableModels,
    currentModelId,
    currentModelName,
    currentSessionId,
    switchModel,
    renameSession,
    deleteSession,
    visionMode,
    visionAspectRatio,
    setVisionAspectRatio,
    visionStyle,
    setVisionStyle,
    attachmentFiles,
    attachmentPanelOpen,
    openAttachmentPanel,
    closeAttachmentPanel,
    addAttachmentFiles,
    removeAttachmentFile,
    attachmentUploadStatuses,
    commitParams,
    submitDisabled:
      !prompt.trim() ||
      isStreaming ||
      isInitializing ||
      visionAttachmentUploading,
  }
}
