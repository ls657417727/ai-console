import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import appConfig from '@/config/app'
import i18next from 'i18next'
import { getApiBaseURL } from '@/lib/base-ur'
import { getToken } from '@/lib/token'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import {
  deleteWorkspaceConversation,
  extractWorkspaceErrorMessage,
  fetchWorkspaceConversationInfo,
  fetchWorkspaceConversations,
  fetchWorkspaceHistoryPage,
  fetchWorkspaceModels,
  generateWorkspaceConversationTitle,
  renameWorkspaceConversation,
  streamWorkspaceCompletion,
  uploadWorkspaceFile,
} from '../api'
import {
  isSupportedWorkspaceAttachmentFile,
  WORKSPACE_ATTACHMENT_EXTENSIONS,
} from '../attachment'
import {
  WORKSPACE_CONVERSATION_EVENT,
  takeWorkspaceConversationInfo,
  type WorkspaceConversationEventDetail,
  setWorkspaceActiveConversationId,
} from '../shared'
import type {
  WorkspaceAssistantModel,
  WorkspaceAttachmentPreview,
  WorkspaceAttachmentDraft,
  WorkspaceChatMode,
  WorkspaceConversation,
  WorkspaceMessage,
  WorkspaceUploadedFile,
} from '../types'

/**
 * 构建用于渲染的流式内容文本。
 * 若存在推理内容，会包装为 thinking 区块并拼接到回答文本。
 */
const buildStreamingContent = (answer: string, reasoning: string) => {
  if (reasoning) {
    return answer
      ? `:::thinking\n${reasoning}\n:::\n${answer}`
      : `:::thinking\n${reasoning}\n:::`
  }
  return answer
}
/**
 * 为乐观渲染消息创建临时本地 ID。
 */
const createLocalMessageId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
/**
 * 基于文件元信息生成稳定草稿 ID，用于本地去重。
 */
const createDraftId = (file: File) =>
  `${file.name}-${file.size}-${file.lastModified}`
/**
 * 将 File 转换为输入区使用的上传草稿对象。
 * 草稿初始状态为 uploading，并保留本地预览 URL。
 */
const buildDraft = (file: File): WorkspaceAttachmentDraft => ({
  id: createDraftId(file),
  name: file.name,
  size: file.size,
  type: file.type || undefined,
  file,
  uploadStatus: 'uploading',
  uploadProgress: 0,
  url: URL.createObjectURL(file),
})
/**
 * 标准化补全接口所需的已上传文件载荷字段。
 * 统一 path 别名字段，并确保包含 file id/name。
 */
const toCompletionFilePayload = (item: WorkspaceUploadedFile) => {
  const normalizedPath =
    item.path ||
    (typeof item.payload.path === 'string' ? item.payload.path : undefined) ||
    (typeof item.payload.file_path === 'string'
      ? item.payload.file_path
      : undefined) ||
    (typeof item.payload.filePath === 'string'
      ? item.payload.filePath
      : undefined)

  return {
    ...item.payload,
    file_id: item.id,
    file_name: item.name,
    ...(normalizedPath ? { path: normalizedPath } : {}),
  }
}
/**
 * 判断给定值是否为绝对 HTTP(S) URL。
 */
const isAbsoluteUrl = (value: string) => /^https?:\/\//i.test(value)
/**
 * 将附件来源地址解析为可 fetch 的 URL。
 * 支持 blob/data/绝对地址，并可基于 API 基址规范化相对路径。
 */
const resolveAttachmentSourceUrl = (rawUrl: string) => {
  if (!rawUrl) return ''
  if (
    rawUrl.startsWith('blob:') ||
    rawUrl.startsWith('data:') ||
    isAbsoluteUrl(rawUrl)
  ) {
    return rawUrl
  }

  const base = getApiBaseURL() || ''
  if (base && isAbsoluteUrl(base)) {
    return new URL(rawUrl, base).toString()
  }

  if (base.startsWith('/')) {
    if (rawUrl.startsWith('/')) return rawUrl
    return `${base.replace(/\/$/, '')}/${rawUrl.replace(/^\//, '')}`
  }

  if (rawUrl.startsWith('/')) return rawUrl
  return `/${rawUrl}`
}
/**
 * 当附件缺少名称时，从 URL 推断文件名。
 */
const inferAttachmentNameFromUrl = (rawUrl: string) => {
  if (!rawUrl) return i18next.t('page.workspace.attachments.defaultName')
  const sanitized = rawUrl.split('#')[0].split('?')[0]
  const name =
    sanitized.split('/').pop() ||
    i18next.t('page.workspace.attachments.defaultName')
  try {
    return decodeURIComponent(name)
  } catch {
    return name
  }
}
/**
 * 类型守卫：判断附件是否已包含上传后的 payload 数据。
 */
const hasUploadedAttachment = (
  attachment: WorkspaceAttachmentPreview
): attachment is WorkspaceAttachmentDraft & {
  uploaded: WorkspaceUploadedFile
} =>
  Boolean(
    (attachment as WorkspaceAttachmentDraft).uploaded &&
      (attachment as WorkspaceAttachmentDraft).uploadStatus === 'uploaded'
  )
/**
 * 将会话插入或更新到列表中，并移动到首位。
 */
const upsertConversation = (
  source: WorkspaceConversation[],
  target: WorkspaceConversation
) => {
  const rest = source.filter(
    (item) => item.conversationId !== target.conversationId
  )
  return [
    {
      ...source.find((item) => item.conversationId === target.conversationId),
      ...target,
    },
    ...rest,
  ]
}

// buildWorkspaceMessageMergeKey: 构建消息去重所需的稳定键。
const buildWorkspaceMessageMergeKey = (message: WorkspaceMessage) => {
  const rawMessageId =
    message.rawId !== null && message.rawId !== undefined
      ? String(message.rawId)
      : ''

  return [
    message.id,
    rawMessageId,
    message.role,
    message.category || '',
    message.createdAt || '',
    message.content || '',
  ].join('|')
}

// mergeWorkspaceMessages: 统一处理历史分页与实时消息合并时的去重。
const mergeWorkspaceMessages = (list: WorkspaceMessage[]) => {
  const seen = new Set<string>()
  return list.filter((item) => {
    const key = buildWorkspaceMessageMergeKey(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

const FIRST_MESSAGE_LIST_REFRESH_DELAY_MS = 1000
/**
 * 工作区聊天状态主钩子。
 * 负责会话加载、流式发送/重试流程、文件上传等状态管理，
 * 并处理路由同步与跨组件会话事件联动。
 */
export const useWorkspaceChat = (dialogId?: string) => {
  const navigate = useNavigate()
  const { message } = useToast()
  const toastMessageRef = useRef(message)
  const { aiPortalConfig } = useAuth()
  useEffect(() => {
    toastMessageRef.current = message
  }, [message])
  /**
   * 统一处理各异步分支的错误提示。
   */
  const showError = useCallback((description: string) => {
    toastMessageRef.current({
      variant: 'error',
      description,
    })
  }, [])

  const normalizedDialogId =
    typeof dialogId === 'string' && dialogId.trim() ? dialogId.trim() : null

  const [models, setModels] = useState<WorkspaceAssistantModel[]>([])
  const [conversations, setConversations] = useState<WorkspaceConversation[]>(
    []
  )
  const [messages, setMessages] = useState<WorkspaceMessage[]>([])
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null)
  const [activeConversationDetail, setActiveConversationDetail] =
    useState<WorkspaceConversation | null>(null)
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null)
  const [chatMode, setChatMode] = useState<WorkspaceChatMode>('daily')
  const [inputValue, setInputValue] = useState('')
  const [conversationKeyword, setConversationKeyword] = useState('')
  const [attachmentDrafts, setAttachmentDrafts] = useState<
    WorkspaceAttachmentDraft[]
  >([])
  const [searchEnabled, setSearchEnabled] = useState(false)
  const [knowledgeEnabled, setKnowledgeEnabled] = useState(false)
  const [deepThinkingEnabled, setDeepThinkingEnabled] = useState(true)
  const [initialLoading, setInitialLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false)
  const [historyPage, setHistoryPage] = useState(0)
  const [historyHasMore, setHistoryHasMore] = useState(false)
  const [sending, setSending] = useState(false)
  const [uploadingAttachments, setUploadingAttachments] = useState(false)
  const [renamingConversationId, setRenamingConversationId] = useState<
    string | null
  >(null)
  const [deletingConversationId, setDeletingConversationId] = useState<
    string | null
  >(null)

  const historyRequestRef = useRef(0)
  const streamSessionRef = useRef(0)
  const conversationsRef = useRef<WorkspaceConversation[]>([])
  const messagesRef = useRef<WorkspaceMessage[]>([])
  const activeConversationIdRef = useRef<string | null>(null)
  const streamAbortControllerRef = useRef<AbortController | null>(null)
  const isMultiModelDisabled = true

  useEffect(() => {
    conversationsRef.current = conversations
  }, [conversations])

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    activeConversationIdRef.current = activeConversationId
  }, [activeConversationId])
  /**
   * 从指定列表（或 ref 最新快照）按 ID 获取会话。
   */
  const getConversationById = useCallback(
    (conversationId: string, list = conversationsRef.current) =>
      list.find((item) => item.conversationId === conversationId),
    []
  )
  /**
   * 将 workspace 路由中的 dialogId 与当前激活会话保持同步。
   * 包含保护逻辑，避免重复导航及非 workspace 页面被误跳转。
   */
  const syncWorkspaceDialogId = useCallback(
    (conversationId: string | null, replace = true) => {
      if (typeof window !== 'undefined') {
        const currentPathname = window.location.pathname
        if (!currentPathname.startsWith('/workspace')) {
          return
        }
        const currentDialogIdRaw = new URLSearchParams(
          window.location.search
        ).get('dialogId')
        const currentDialogId =
          currentDialogIdRaw && currentDialogIdRaw.trim()
            ? currentDialogIdRaw.trim()
            : null
        const nextDialogId =
          typeof conversationId === 'string' && conversationId.trim()
            ? conversationId.trim()
            : null

        if (
          currentPathname.startsWith('/workspace') &&
          currentDialogId === nextDialogId
        ) {
          return
        }
      }

      void navigate({
        to: '/workspace',
        search: conversationId ? { dialogId: conversationId } : {},
        replace,
      })
    },
    [navigate]
  )
  /**
   * 加载指定会话历史消息，并通过请求 ID 机制防止竞态。
   * 仅允许最新请求更新消息与 loading 状态。
   */
  const loadMessages = useCallback(
    async (
      conversationId: string,
      flowId?: number,
      list = conversationsRef.current
    ) => {
      const currentRequestId = historyRequestRef.current + 1
      historyRequestRef.current = currentRequestId
      setHistoryLoading(true)
      setHistoryLoadingMore(false)

      try {
        const conversation = getConversationById(conversationId, list)
        const result = await fetchWorkspaceHistoryPage({
          conversationId,
          flowId: flowId ?? conversation?.flowId ?? 0,
        })

        if (historyRequestRef.current !== currentRequestId) return
        setMessages(result.messages)
        setHistoryPage(result.current)
        setHistoryHasMore(result.hasMore)
      } catch (error) {
        if (historyRequestRef.current !== currentRequestId) return
        showError(
          extractWorkspaceErrorMessage(
            error,
            i18next.t('page.workspace.errors.loadMessagesFailed')
          )
        )
      } finally {
        if (historyRequestRef.current === currentRequestId) {
          setHistoryLoading(false)
        }
      }
    },
    [getConversationById, showError]
  )
  /**
   * 向上翻页加载更早历史消息，只在当前会话上下文仍有效时更新列表。
   */
  const loadOlderHistory = useCallback(async () => {
    if (
      !activeConversationId ||
      historyLoading ||
      historyLoadingMore ||
      !historyHasMore
    ) {
      return []
    }

    const currentRequestId = historyRequestRef.current
    const nextPage = historyPage + 1
    const conversation = getConversationById(activeConversationId)
    setHistoryLoadingMore(true)

    try {
      const result = await fetchWorkspaceHistoryPage({
        conversationId: activeConversationId,
        flowId: conversation?.flowId ?? 0,
        current: nextPage,
      })

      if (historyRequestRef.current !== currentRequestId) return []

      setMessages((prev) =>
        mergeWorkspaceMessages([...result.messages, ...prev])
      )
      setHistoryPage(result.current)
      setHistoryHasMore(result.hasMore)
      return result.messages
    } catch (error) {
      if (historyRequestRef.current !== currentRequestId) return []
      showError(
        extractWorkspaceErrorMessage(
          error,
          i18next.t('page.workspace.errors.loadMessagesFailed')
        )
      )
      return []
    } finally {
      if (historyRequestRef.current === currentRequestId) {
        setHistoryLoadingMore(false)
      }
    }
  }, [
    activeConversationId,
    getConversationById,
    historyHasMore,
    historyLoading,
    historyLoadingMore,
    historyPage,
    showError,
  ])
  /**
   * 按 ID 打开会话：拉取详情、设置激活、同步路由与事件总线，
   * 随后加载对应历史消息。
   */
  const openConversationById = useCallback(
    async (
      conversationId: string,
      reason: WorkspaceConversationEventDetail['reason'] = 'select'
    ) => {
      const conversation =
        takeWorkspaceConversationInfo(conversationId) ||
        (await fetchWorkspaceConversationInfo(conversationId))
      if (!conversation) return null
      handleInitState()
      setConversations((prev) => upsertConversation(prev, conversation))
      setActiveConversationId(conversation.conversationId)
      setActiveConversationDetail(conversation)
      syncWorkspaceDialogId(conversation.conversationId)
      setWorkspaceActiveConversationId(
        conversation.conversationId,
        'workspace',
        reason,
        true
      )
      await loadMessages(conversation.conversationId, conversation.flowId)
      return conversation
    },
    [loadMessages, syncWorkspaceDialogId]
  )
  /**
   * 刷新会话列表，并重新计算最合适的激活会话。
   */
  const refreshConversations = useCallback(
    async (preferredConversationId?: string | null) => {
      const next = await fetchWorkspaceConversations()
      setConversations(next)

      if (!next.length) {
        setActiveConversationId(null)
        setActiveConversationDetail(null)
        syncWorkspaceDialogId(null)
        return next
      }

      const targetId =
        preferredConversationId &&
        next.some((item) => item.conversationId === preferredConversationId)
          ? preferredConversationId
          : activeConversationId &&
              next.some((item) => item.conversationId === activeConversationId)
            ? activeConversationId
            : next[0].conversationId

      setActiveConversationId(targetId)
      setActiveConversationDetail(
        next.find((item) => item.conversationId === targetId) || null
      )
      syncWorkspaceDialogId(targetId)
      setWorkspaceActiveConversationId(targetId, 'workspace', 'select', true)
      return next
    },
    [activeConversationId, syncWorkspaceDialogId]
  )
  /**
   * 从鉴权配置初始化模型列表，并尽量保留当前已选模型。
   */
  const handleSetModelList = useCallback(() => {
    const modelList = (aiPortalConfig?.modelInfoList ||
      []) as unknown as WorkspaceAssistantModel[]
    setModels(modelList)
    setSelectedModelId((prev) => {
      if (prev && modelList.some((model) => model.modelId === prev)) {
        return prev
      }
      const defaultModel = modelList.find((model) => model.default)
      return defaultModel?.modelId ?? modelList[0]?.modelId ?? null
    })
  }, [aiPortalConfig?.modelInfoList])
  useEffect(() => {
    handleSetModelList()
  }, [handleSetModelList])
  /**
   * 根据当前路由 dialogId 初始化 workspace 页面状态。
   * 处理首屏打开、重置新会话及初始化异常场景。
   */
  const initialize = useCallback(async () => {
    const shouldSkipInitialize =
      Boolean(normalizedDialogId) &&
      normalizedDialogId === activeConversationIdRef.current
    // 当路由目标已与当前激活会话一致时，跳过重复初始化。
    if (shouldSkipInitialize) return

    setInitialLoading(true)
    try {
      if (!normalizedDialogId) {
        setActiveConversationId(null)
        setActiveConversationDetail(null)
        setWorkspaceActiveConversationId(null, 'workspace', 'new', true)
        setMessages([])
        setHistoryPage(0)
        setHistoryHasMore(false)
        setHistoryLoading(false)
        setHistoryLoadingMore(false)
        setInputValue('')
        setAttachmentDrafts([])
        setChatMode('daily')
        return
      }

      const targetConversation = await openConversationById(
        normalizedDialogId,
        'select'
      )
      if (!targetConversation) {
        showError(i18next.t('page.workspace.errors.initializeFailed'))
        setActiveConversationId(null)
        setActiveConversationDetail(null)
        setMessages([])
        setHistoryPage(0)
        setHistoryHasMore(false)
        setHistoryLoading(false)
        setHistoryLoadingMore(false)
        setInputValue('')
        setAttachmentDrafts([])
        setChatMode('daily')
      }
    } catch (error) {
      showError(
        extractWorkspaceErrorMessage(
          error,
          i18next.t('page.workspace.errors.initializeFailed')
        )
      )
    } finally {
      setInitialLoading(false)
    }
  }, [normalizedDialogId, openConversationById, showError])

  useEffect(() => {
    void initialize()
  }, [initialize])

  useEffect(() => {
    return () => {
      // 页面卸载时不主动中断流，让服务端任务继续执行到自然结束。
      //  streamAbortControllerRef.current?.abort()
      // 仅在用户显式点击“停止生成”时才 abort。
      streamAbortControllerRef.current = null
    }
  }, [])
  /**
   * 重置运行期临时状态，并提升流会话版本，阻止过期流继续修改 UI。
   */
  const handleInitState = () => {
    streamSessionRef.current += 1
    // historyRequestRef.current += 1
    setSending(false)
    setUploadingAttachments(false)
    setHistoryLoading(false)
    setHistoryLoadingMore(false)
    setHistoryPage(0)
    setHistoryHasMore(false)
  }
  /**
   * 启动全新会话上下文，并清空输入区与聊天状态。
   */
  const handleNewConversation = useCallback(() => {
    handleInitState()
    historyRequestRef.current += 1
    streamAbortControllerRef.current = null

    setActiveConversationId(null)
    setActiveConversationDetail(null)
    syncWorkspaceDialogId(null)
    setWorkspaceActiveConversationId(null, 'workspace', 'new', true)
    setMessages([])
    setInputValue('')
    setAttachmentDrafts([])
    setChatMode('daily')
  }, [syncWorkspaceDialogId])
  /**
   * 在业务约束下应用聊天模式变更。
   * 当前 workspace 仅允许 daily 模式。
   */
  const setChatModeWithEffects = useCallback((mode: WorkspaceChatMode) => {
    if (mode !== 'daily') return
    setChatMode('daily')
  }, [])

  useEffect(() => {
    /**
     * 处理侧边栏或其他模块发出的会话变更事件。
     * 忽略自身来源事件，避免循环更新。
     */
    const handleWorkspaceConversationChange = (event: Event) => {
      const customEvent = event as CustomEvent<WorkspaceConversationEventDetail>
      const detail = customEvent.detail
      if (!detail || detail.source === 'workspace') return

      if (!detail.conversationId) {
        handleNewConversation()
        return
      }

      const reason: WorkspaceConversationEventDetail['reason'] =
        detail.reason === 'list' ? 'list' : 'select'
      void openConversationById(detail.conversationId, reason)
    }

    window.addEventListener(
      WORKSPACE_CONVERSATION_EVENT,
      handleWorkspaceConversationChange as EventListener
    )

    return () => {
      window.removeEventListener(
        WORKSPACE_CONVERSATION_EVENT,
        handleWorkspaceConversationChange as EventListener
      )
    }
  }, [handleNewConversation, openConversationById])
  /**
   * 当目标会话未激活时，从列表中切换并打开该会话。
   */
  const handleSelectConversation = useCallback(
    (conversationId: string) => {
      if (conversationId === activeConversationId) return
      void openConversationById(conversationId, 'select')
    },
    [activeConversationId, openConversationById]
  )

  useEffect(() => {
    setUploadingAttachments(
      attachmentDrafts.some((item) => item.uploadStatus === 'uploading')
    )
  }, [attachmentDrafts])
  /**
   * 上传单个草稿文件，并更新草稿状态为 uploaded/failed。
   * 抛出标准化错误，便于上层统计批量失败结果。
   */
  const uploadAttachmentDraft = useCallback(
    async (draftId: string, file: File) => {
      setAttachmentDrafts((prev) =>
        prev.map((item) =>
          item.id === draftId
            ? {
                ...item,
                uploadStatus: 'uploading',
                uploadProgress: 0,
                uploadError: undefined,
              }
            : item
        )
      )

      try {
        // const wrapped = new File([file], file.name, {
        //   type: 'application/octet-stream',
        // });
        const uploaded = await uploadWorkspaceFile(file, {
          onProgress(progress) {
            setAttachmentDrafts((prev) =>
              prev.map((item) =>
                item.id === draftId
                  ? {
                      ...item,
                      uploadProgress: progress,
                    }
                  : item
              )
            )
          },
        })
        if (!uploaded) {
          throw new Error(i18next.t('page.workspace.input.uploadFailed'))
        }

        setAttachmentDrafts((prev) =>
          prev.map((item) =>
            item.id === draftId
              ? {
                  ...item,
                  uploadStatus: 'uploaded',
                  uploadProgress: 100,
                  uploaded,
                  uploadError: undefined,
                }
              : item
          )
        )
      } catch (error) {
        const errorMessage = extractWorkspaceErrorMessage(
          error,
          i18next.t('page.workspace.input.uploadFailed')
        )
        setAttachmentDrafts((prev) =>
          prev.map((item) =>
            item.id === draftId
              ? {
                  ...item,
                  uploadStatus: 'failed',
                  uploadProgress: 0,
                  uploadError: errorMessage,
                  uploaded: undefined,
                }
              : item
          )
        )
        throw new Error(errorMessage)
      }
    },
    []
  )
  /**
   * 将附件预览对象还原为 File。
   * 若内存中已有文件则直接复用，否则按解析后的 URL 下载转换。
   */
  const resolveAttachmentToFile = useCallback(
    async (attachment: WorkspaceAttachmentPreview): Promise<File> => {
      if (attachment.file) return attachment.file

      const rawUrl = attachment.url || attachment.path || ''
      const resolvedUrl = resolveAttachmentSourceUrl(rawUrl)
      if (!resolvedUrl) {
        throw new Error(i18next.t('page.workspace.errors.attachmentUrlMissing'))
      }

      const token = getToken() || ''
      const response = await fetch(resolvedUrl, {
        headers: token
          ? {
              [appConfig.localStorage.tokenKey]: token,
            }
          : undefined,
        credentials: 'include',
      })

      if (!response.ok) {
        throw new Error(
          i18next.t('page.workspace.errors.attachmentFetchFailed', {
            status: response.status,
          })
        )
      }

      const blob = await response.blob()
      return new File(
        [blob],
        attachment.name || inferAttachmentNameFromUrl(rawUrl),
        {
          type: attachment.type || blob.type || 'application/octet-stream',
        }
      )
    },
    []
  )
  /**
   * 根据附件列表构建补全接口所需的文件 payload 数组。
   * 优先复用已上传文件，必要时对未就绪附件执行补传。
   */
  const buildCompletionFilesFromAttachments = useCallback(
    async (
      attachments: WorkspaceAttachmentPreview[]
    ): Promise<Record<string, unknown>[] | undefined> => {
      if (!attachments.length) return undefined

      const uploadedPayloads = new Map<number, Record<string, unknown>>()
      const pendingUploads: Array<{
        index: number
        attachment: WorkspaceAttachmentPreview
      }> = []

      attachments.forEach((attachment, index) => {
        if (hasUploadedAttachment(attachment)) {
          uploadedPayloads.set(
            index,
            toCompletionFilePayload(attachment.uploaded)
          )
          return
        }
        pendingUploads.push({ index, attachment })
      })

      if (!pendingUploads.length) {
        return attachments
          .map((_, index) => uploadedPayloads.get(index))
          .filter((item): item is Record<string, unknown> => Boolean(item))
      }

      const preparedFileResults = await Promise.allSettled(
        pendingUploads.map((item) => resolveAttachmentToFile(item.attachment))
      )

      const preparedFiles = preparedFileResults
        .filter(
          (item): item is PromiseFulfilledResult<File> =>
            item.status === 'fulfilled'
        )
        .map((item) => item.value)
      const failedPrepareCount =
        preparedFileResults.length - preparedFiles.length
      if (failedPrepareCount > 0) {
        throw new Error(
          i18next.t('page.workspace.errors.attachmentPrepareFailed', {
            failed: failedPrepareCount,
            total: preparedFileResults.length,
          })
        )
      }

      const uploadResults = await Promise.allSettled(
        preparedFiles.map((file) => uploadWorkspaceFile(file))
      )
      const uploadedFiles = uploadResults
        .filter(
          (
            item
          ): item is PromiseFulfilledResult<
            Awaited<ReturnType<typeof uploadWorkspaceFile>>
          > => item.status === 'fulfilled'
        )
        .map((item) => item.value)
        .filter((item): item is WorkspaceUploadedFile => item !== null)
      const failedUploadCount = uploadResults.length - uploadedFiles.length
      if (failedUploadCount > 0) {
        throw new Error(
          i18next.t('page.workspace.errors.attachmentReuploadFailed', {
            failed: failedUploadCount,
            total: uploadResults.length,
          })
        )
      }

      uploadedFiles.forEach((uploaded, resultIndex) => {
        uploadedPayloads.set(
          pendingUploads[resultIndex].index,
          toCompletionFilePayload(uploaded)
        )
      })

      return attachments
        .map((_, index) => uploadedPayloads.get(index))
        .filter((item): item is Record<string, unknown> => Boolean(item))
    },
    [resolveAttachmentToFile]
  )
  /**
   * 校验用户选择文件、创建本地草稿并触发上传，
   * 并在附带文件时关闭互斥能力开关。
   */
  const addAttachmentFiles = useCallback(
    (files: File[] | FileList) => {
      const size = appConfig.uploadFileMaxSize || 100
      const maxBytes = size * 1024 * 1024
      const fileList = Array.from(files || [])
      if (!fileList.length) return

      const unsupportedFiles = fileList.filter(
        (file) => !isSupportedWorkspaceAttachmentFile(file)
      )
      if (unsupportedFiles.length) {
        showError(
          `${i18next.t('page.workspace.input.formatNoSurpot')}(${WORKSPACE_ATTACHMENT_EXTENSIONS.join(',')}): ${unsupportedFiles
            .map((file) => file.name)
            .join(', ')}`
        )
      }

      const tooLarge = fileList.filter((file) => file.size > maxBytes)
      if (tooLarge.length) {
        showError(
          `${i18next.t('page.workspace.input.filesTooLargeSkipped', {
            size: size,
          })}${tooLarge.map((file) => file.name).join(', ')} `
        )
      }

      const validFiles = fileList.filter(
        (file) =>
          isSupportedWorkspaceAttachmentFile(file) && file.size <= maxBytes
      )
      if (!validFiles.length) return

      const draftsToUpload: WorkspaceAttachmentDraft[] = []
      let duplicateCount = 0
      const existingIds = new Set(attachmentDrafts.map((item) => item.id))

      validFiles.forEach((file) => {
        const draft = buildDraft(file)
        if (existingIds.has(draft.id)) {
          duplicateCount += 1
          return
        }
        existingIds.add(draft.id)
        draftsToUpload.push(draft)
      })

      if (duplicateCount > 0) {
        showError(
          i18next.t('page.workspace.input.duplicateFilesSkipped', {
            count: duplicateCount,
          })
        )
      }

      if (!draftsToUpload.length) return

      setAttachmentDrafts((prev) => [...prev, ...draftsToUpload])

      if (draftsToUpload.length) {
        void Promise.allSettled(
          draftsToUpload.map((draft) =>
            uploadAttachmentDraft(draft.id, draft.file)
          )
        ).then((results) => {
          const failedCount = results.filter(
            (item) => item.status === 'rejected'
          ).length
          if (failedCount > 0) {
            showError(
              i18next.t('page.workspace.input.uploadFailedCount', {
                failed: failedCount,
                total: results.length,
              })
            )
          }
        })
      }

      // setSearchEnabled(false)
      // setKnowledgeEnabled(false)
    },
    [attachmentDrafts, showError, uploadAttachmentDraft]
  )
  /**
   * 从输入区移除单个附件草稿。
   */
  const removeAttachmentDraft = useCallback((id: string) => {
    setAttachmentDrafts((prev) => prev.filter((item) => item.id !== id))
  }, [])
  /**
   * 对失败的附件草稿执行重试上传。
   */
  const retryAttachmentDraft = useCallback(
    (id: string) => {
      const target = attachmentDrafts.find((item) => item.id === id)
      if (!target || target.uploadStatus !== 'failed') return
      void uploadAttachmentDraft(target.id, target.file).catch((error) => {
        showError(
          extractWorkspaceErrorMessage(
            error,
            i18next.t('page.workspace.input.uploadFailed')
          )
        )
      })
    },
    [attachmentDrafts, showError, uploadAttachmentDraft]
  )
  /**
   * 清空输入区全部附件草稿。
   */
  const clearAttachmentDrafts = useCallback(() => {
    setAttachmentDrafts([])
  }, [])
  /**
   * 切换搜索能力，并与知识库模式保持互斥。
   */
  const handleSearchEnabledChange = useCallback((enabled: boolean) => {
    setSearchEnabled(enabled)
    if (enabled) setKnowledgeEnabled(false)
  }, [])
  /**
   * 切换知识库能力，并与搜索模式保持互斥。
   */
  const handleKnowledgeEnabledChange = useCallback((enabled: boolean) => {
    setKnowledgeEnabled(enabled)
    if (enabled) setSearchEnabled(false)
  }, [])
  /**
   * 切换流式响应渲染所使用的深度思考模式。
   */
  const handleDeepThinkingChange = useCallback((enabled: boolean) => {
    setDeepThinkingEnabled(enabled)
  }, [])
  /**
   * 立即中止当前流式请求。
   */
  const stopGenerating = useCallback(() => {
    streamAbortControllerRef.current?.abort()
  }, [])
  /**
   * 将指定用户消息文本覆盖回输入框，便于基于历史问题重新编辑。
   */
  const editUserMessage = useCallback((messageId: string) => {
    const targetMessage = messagesRef.current.find(
      (item) => item.id === messageId
    )
    if (!targetMessage || targetMessage.role !== 'user') return
    if (!targetMessage.content?.trim()) return
    setInputValue(targetMessage.content)
  }, [])
  /**
   * 派生按关键词过滤后的会话列表（匹配标题与会话 ID）。
   */
  const filteredConversations = useMemo(() => {
    const keyword = conversationKeyword.trim().toLowerCase()
    if (!keyword) return conversations
    return conversations.filter((item) => {
      return (
        item.title.toLowerCase().includes(keyword) ||
        item.conversationId.toLowerCase().includes(keyword)
      )
    })
  }, [conversations, conversationKeyword])
  /**
   * 派生当前激活会话详情，优先取列表快照，失败时回退到详情状态。
   */
  const activeConversation = useMemo(
    () =>
      activeConversationId
        ? conversations.find(
            (item) => item.conversationId === activeConversationId
          ) ||
          (activeConversationDetail?.conversationId === activeConversationId
            ? activeConversationDetail
            : null)
        : null,
    [activeConversationDetail, activeConversationId, conversations]
  )
  /**
   * 根据输入内容、附件状态与加载标志派生发送可用性。
   */
  const canSend = useMemo(
    () =>
      Boolean(
        inputValue.trim() ||
          attachmentDrafts.some((item) => item.uploadStatus === 'uploaded')
      ) &&
      attachmentDrafts.every((item) => item.uploadStatus === 'uploaded') &&
      !sending &&
      !historyLoading,
    [attachmentDrafts, historyLoading, inputValue, sending]
  )
  /**
   * 发送新用户消息，执行乐观渲染并接收流式更新。
   * 包含附件标准化、过期流防护与会话 upsert 逻辑。
   */
  const handleSend = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? inputValue).trim()
      const draftsForSend = attachmentDrafts.filter(
        (
          item
        ): item is WorkspaceAttachmentDraft & {
          uploaded: WorkspaceUploadedFile
        } => item.uploadStatus === 'uploaded' && Boolean(item.uploaded)
      )
      const hasDrafts = draftsForSend.length > 0
      if ((!text && !hasDrafts) || sending) return
      if (!selectedModelId) {
        showError(i18next.t('page.workspace.input.selectModelFirst'))
        return
      }
      if (attachmentDrafts.some((item) => item.uploadStatus !== 'uploaded')) {
        showError(i18next.t('page.workspace.input.waitUploadComplete'))
        return
      }

      const userMessageId = createLocalMessageId('user')
      const assistantMessageId = createLocalMessageId('assistant')
      const originConversationId = activeConversationId
      const streamSessionId = streamSessionRef.current
      /**
       * 判断当前异步流是否已不匹配会话上下文（即已过期）。
       */
      const isStaleStream = () => streamSessionRef.current !== streamSessionId

      let assistantText = ''
      let reasoningText = ''
      setInputValue('')
      if (hasDrafts) {
        setAttachmentDrafts([])
      }
      setSending(true)
      setMessages((prev) => [
        ...prev,
        {
          id: userMessageId,
          role: 'user',
          content: text,
          conversationId: originConversationId ?? undefined,
          pending: false,
          attachments: draftsForSend.map((item) => ({
            id: item.id,
            name: item.name,
            size: item.size,
            type: item.type,
            file: item.file,
            url: item.url,
          })),
        },
        {
          id: assistantMessageId,
          role: 'assistant',
          content: '',
          conversationId: originConversationId ?? undefined,
          category: deepThinkingEnabled ? 'think' : undefined,
          pending: true,
        },
      ])

      const abortController = new AbortController()
      streamAbortControllerRef.current = abortController

      try {
        if (isStaleStream()) return
        const completionFiles =
          await buildCompletionFilesFromAttachments(draftsForSend)
        if (isStaleStream()) return

        const streamResult = await streamWorkspaceCompletion({
          conversationId: originConversationId ?? undefined,
          activeConversationId: activeConversationId || undefined,
          modelId: selectedModelId,
          text,
          files: completionFiles,
          searchEnabled,
          knowledgeEnabled,
          deepThinkingEnabled,
          signal: abortController.signal,
          /**
           * 处理回答增量分片，并更新进行中的助手消息。
           */
          onMessageDelta(chunk) {
            if (isStaleStream()) return
            assistantText += chunk
            const nextContent = buildStreamingContent(
              assistantText,
              reasoningText
            )
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantMessageId
                  ? {
                      ...item,
                      content: nextContent,
                      pending: true,
                    }
                  : item
              )
            )
          },
          /**
           * 处理推理增量分片，并保持统一流式内容同步。
           */
          onReasoningDelta(chunk) {
            if (isStaleStream()) return
            reasoningText += chunk
            const nextContent = buildStreamingContent(
              assistantText,
              reasoningText
            )
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantMessageId
                  ? {
                      ...item,
                      content: nextContent,
                      category: 'think',
                      pending: true,
                    }
                  : item
              )
            )
          },
        })
        if (isStaleStream()) return

        const finalConversationId =
          streamResult.conversationId || originConversationId
        const requestMessage = streamResult.requestMessage
        const responseMessage = streamResult.responseMessage
        const responseAttachments = responseMessage?.files
        const finalContent =
          responseMessage?.text ||
          buildStreamingContent(
            streamResult.assistantText,
            streamResult.reasoningText
          ) ||
          (streamResult.aborted
            ? i18next.t('page.workspace.message.generationStopped')
            : '')

        setMessages((prev) =>
          prev.map((item) =>
            item.id === userMessageId
              ? {
                  ...item,
                  conversationId:
                    requestMessage?.conversationId ||
                    finalConversationId ||
                    undefined,
                  rawId: requestMessage?.messageId ?? item.rawId,
                  sender: requestMessage?.sender ?? item.sender,
                }
              : item.id === assistantMessageId
                ? {
                    ...item,
                    content: finalContent,
                    conversationId:
                      responseMessage?.conversationId ||
                      finalConversationId ||
                      undefined,
                    rawId: responseMessage?.messageId,
                    sender: responseMessage?.sender,
                    category:
                      responseMessage?.category ||
                      responseMessage?.type ||
                      (streamResult.reasoningText ? 'think' : undefined),
                    attachments: responseAttachments,
                    pending: false,
                  }
                : item
          )
        )

        if (finalConversationId) {
          let fallbackTitle =
            streamResult.title ||
            text.slice(0, 24) ||
            draftsForSend[0]?.name ||
            i18next.t('page.workspace.newChat')

          if (
            !streamResult.title &&
            !originConversationId &&
            !streamResult.aborted
          ) {
            const generatedTitle =
              (await generateWorkspaceConversationTitle(finalConversationId)) ||
              ''
            if (isStaleStream()) return
            if (generatedTitle) {
              fallbackTitle = generatedTitle
            }
          }

          const nextConversation: WorkspaceConversation = {
            conversationId: finalConversationId,
            title: fallbackTitle,
            flowId: getConversationById(finalConversationId)?.flowId ?? 0,
            updateTime: new Date().toISOString(),
          }
          setConversations((prev) => upsertConversation(prev, nextConversation))
          setActiveConversationDetail(nextConversation)

          const shouldRefreshHistoryList =
            !originConversationId && !streamResult.aborted
          setActiveConversationId(finalConversationId)
          syncWorkspaceDialogId(finalConversationId)
          if (shouldRefreshHistoryList) {
            await new Promise((resolve) => {
              window.setTimeout(resolve, FIRST_MESSAGE_LIST_REFRESH_DELAY_MS)
            })
            if (isStaleStream()) return
            setWorkspaceActiveConversationId(
              finalConversationId,
              'workspace',
              'list',
              true
            )
            await refreshConversations(finalConversationId)
          } else {
            setWorkspaceActiveConversationId(
              finalConversationId,
              'workspace',
              'list',
              false
            )
          }
        }
      } catch (error) {
        if (isStaleStream()) return
        setMessages((prev) =>
          prev.filter((item) => item.id !== assistantMessageId)
        )
        showError(
          extractWorkspaceErrorMessage(
            error,
            i18next.t('page.workspace.errors.sendFailed')
          )
        )
      } finally {
        if (!isStaleStream()) {
          setSending(false)
          if (streamAbortControllerRef.current === abortController) {
            streamAbortControllerRef.current = null
          }
        }
      }
    },
    [
      activeConversationId,
      attachmentDrafts,
      getConversationById,
      inputValue,
      knowledgeEnabled,
      deepThinkingEnabled,
      refreshConversations,
      searchEnabled,
      selectedModelId,
      syncWorkspaceDialogId,
      buildCompletionFilesFromAttachments,
      showError,
      sending,
    ]
  )
  /**
   * 基于最近一条用户提示词重新生成助手回复。
   * 追加新的用户/助手消息对，并流式写入重生成内容。
   */
  const handleRegenerate = useCallback(
    async (messageId: string) => {
      if (sending || historyLoading) return
      if (!selectedModelId) {
        showError(i18next.t('page.workspace.input.selectModelFirst'))
        return
      }

      const currentMessages = messagesRef.current
      const targetIndex = currentMessages.findIndex(
        (item) => item.id === messageId
      )
      if (targetIndex < 0) return

      const targetMessage = currentMessages[targetIndex]
      if (targetMessage.role !== 'assistant') return

      const promptMessage = [...currentMessages.slice(0, targetIndex)]
        .reverse()
        .find(
          (item) =>
            item.role === 'user' &&
            (Boolean(item.content?.trim()) || Boolean(item.attachments?.length))
        )

      if (!promptMessage) {
        showError(i18next.t('page.workspace.errors.regenerateNoPrompt'))
        return
      }

      const promptText = promptMessage.content.trim()
      const promptAttachments = promptMessage.attachments || []
      if (!promptText && !promptAttachments.length) {
        showError(i18next.t('page.workspace.errors.regenerateNoPrompt'))
        return
      }

      const originConversationId =
        activeConversationId || targetMessage.conversationId
      const userMessageId = createLocalMessageId('user')
      const assistantMessageId = createLocalMessageId('assistant')
      const streamSessionId = streamSessionRef.current
      /**
       * 判断当前异步流是否已不匹配会话上下文（即已过期）。
       */
      const isStaleStream = () => streamSessionRef.current !== streamSessionId
      let assistantText = ''
      let reasoningText = ''

      setSending(true)
      setMessages((prev) => [
        ...prev,
        {
          id: userMessageId,
          role: 'user',
          content: promptText,
          conversationId: originConversationId ?? undefined,
          pending: false,
          attachments: promptAttachments.map((item) => ({ ...item })),
        },
        {
          id: assistantMessageId,
          role: 'assistant',
          content: '',
          conversationId: originConversationId ?? undefined,
          category: deepThinkingEnabled ? 'think' : undefined,
          pending: true,
        },
      ])

      const abortController = new AbortController()
      streamAbortControllerRef.current = abortController

      try {
        if (isStaleStream()) return
        let completionFiles: Record<string, unknown>[] | undefined
        if (promptAttachments.length) {
          setUploadingAttachments(true)
          completionFiles =
            await buildCompletionFilesFromAttachments(promptAttachments)
        }
        if (isStaleStream()) return

        const streamResult = await streamWorkspaceCompletion({
          conversationId: originConversationId ?? undefined,
          activeConversationId: activeConversationId || undefined,
          modelId: selectedModelId,
          text: promptText,
          files: completionFiles,
          searchEnabled,
          knowledgeEnabled,
          deepThinkingEnabled,
          signal: abortController.signal,
          /**
           * 处理回答增量分片，并更新进行中的助手消息。
           */
          onMessageDelta(chunk) {
            if (isStaleStream()) return
            assistantText += chunk
            const nextContent = buildStreamingContent(
              assistantText,
              reasoningText
            )
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantMessageId
                  ? {
                      ...item,
                      content: nextContent,
                      pending: true,
                    }
                  : item
              )
            )
          },
          /**
           * 处理推理增量分片，并保持统一流式内容同步。
           */
          onReasoningDelta(chunk) {
            if (isStaleStream()) return
            reasoningText += chunk
            const nextContent = buildStreamingContent(
              assistantText,
              reasoningText
            )
            setMessages((prev) =>
              prev.map((item) =>
                item.id === assistantMessageId
                  ? {
                      ...item,
                      content: nextContent,
                      category: 'think',
                      pending: true,
                    }
                  : item
              )
            )
          },
        })
        if (isStaleStream()) return

        const finalConversationId =
          streamResult.conversationId || originConversationId
        const requestMessage = streamResult.requestMessage
        const responseMessage = streamResult.responseMessage
        const finalContent =
          responseMessage?.text ||
          buildStreamingContent(
            streamResult.assistantText,
            streamResult.reasoningText
          ) ||
          (streamResult.aborted
            ? i18next.t('page.workspace.message.generationStopped')
            : '')

        setMessages((prev) =>
          prev.map((item) =>
            item.id === userMessageId
              ? {
                  ...item,
                  conversationId:
                    requestMessage?.conversationId ||
                    finalConversationId ||
                    undefined,
                  rawId: requestMessage?.messageId ?? item.rawId,
                  sender: requestMessage?.sender ?? item.sender,
                }
              : item.id === assistantMessageId
                ? {
                    ...item,
                    content: finalContent,
                    conversationId:
                      responseMessage?.conversationId ||
                      finalConversationId ||
                      undefined,
                    rawId: responseMessage?.messageId,
                    sender: responseMessage?.sender,
                    category:
                      responseMessage?.category ||
                      responseMessage?.type ||
                      (streamResult.reasoningText ? 'think' : undefined),
                    attachments: responseMessage?.files,
                    pending: false,
                  }
                : item
          )
        )

        if (finalConversationId) {
          const nextConversation: WorkspaceConversation = {
            conversationId: finalConversationId,
            title:
              getConversationById(finalConversationId)?.title ||
              activeConversation?.title ||
              i18next.t('page.workspace.newChat'),
            flowId: getConversationById(finalConversationId)?.flowId ?? 0,
            updateTime: new Date().toISOString(),
          }
          setConversations((prev) => upsertConversation(prev, nextConversation))
          setActiveConversationDetail(nextConversation)
          setActiveConversationId(finalConversationId)
          syncWorkspaceDialogId(finalConversationId)
          setWorkspaceActiveConversationId(
            finalConversationId,
            'workspace',
            'list',
            false
          )
        }
      } catch (error) {
        if (isStaleStream()) return
        setMessages((prev) =>
          prev.filter((item) => item.id !== assistantMessageId)
        )
        showError(
          extractWorkspaceErrorMessage(
            error,
            i18next.t('page.workspace.errors.regenerateFailed')
          )
        )
      } finally {
        if (!isStaleStream()) {
          setUploadingAttachments(false)
          setSending(false)
          if (streamAbortControllerRef.current === abortController) {
            streamAbortControllerRef.current = null
          }
        }
      }
    },
    [
      activeConversation,
      activeConversationId,
      buildCompletionFilesFromAttachments,
      getConversationById,
      historyLoading,
      knowledgeEnabled,
      deepThinkingEnabled,
      searchEnabled,
      selectedModelId,
      syncWorkspaceDialogId,
      sending,
      showError,
    ]
  )
  /**
   * 重命名会话，更新本地列表/详情状态，并通知侧边栏刷新。
   */
  const handleRenameConversation = useCallback(
    async (conversationId: string, title: string) => {
      const nextTitle = title.trim()
      if (!nextTitle) return

      setRenamingConversationId(conversationId)
      const success = await renameWorkspaceConversation(
        conversationId,
        nextTitle
      )
      if (!success) {
        setRenamingConversationId(null)
        return
      }
      setConversations((prev) =>
        prev.map((item) =>
          item.conversationId === conversationId
            ? {
                ...item,
                title: nextTitle,
                updateTime: new Date().toISOString(),
              }
            : item
        )
      )
      if (activeConversationId === conversationId) {
        setActiveConversationDetail((prev) => {
          if (!prev || prev.conversationId !== conversationId) return prev
          return {
            ...prev,
            title: nextTitle,
            updateTime: new Date().toISOString(),
          }
        })
      }
      setWorkspaceActiveConversationId(
        activeConversationId,
        'workspace',
        'list',
        true
      )
      setRenamingConversationId(null)
    },
    [activeConversationId]
  )
  /**
   * 删除会话并重新计算激活会话回退目标。
   * 必要时加载回退会话的历史消息。
   */
  const handleDeleteConversation = useCallback(
    async (conversationId: string) => {
      setDeletingConversationId(conversationId)
      const success = await deleteWorkspaceConversation(conversationId)
      if (!success) {
        setDeletingConversationId(null)
        return
      }
      const nextConversations = conversationsRef.current.filter(
        (item) => item.conversationId !== conversationId
      )
      conversationsRef.current = nextConversations
      setConversations(nextConversations)

      if (activeConversationId === conversationId) {
        const nextActiveConversationId =
          nextConversations[0]?.conversationId || null
        setActiveConversationId(nextActiveConversationId)
        syncWorkspaceDialogId(nextActiveConversationId)
        setActiveConversationDetail(
          nextConversations.find(
            (item) => item.conversationId === nextActiveConversationId
          ) || null
        )
        setWorkspaceActiveConversationId(
          nextActiveConversationId,
          'workspace',
          'list',
          true
        )

        if (nextActiveConversationId) {
          const nextActiveConversation = nextConversations.find(
            (item) => item.conversationId === nextActiveConversationId
          )
          await loadMessages(
            nextActiveConversationId,
            nextActiveConversation?.flowId,
            nextConversations
          )
        } else {
          setMessages([])
          setHistoryPage(0)
          setHistoryHasMore(false)
          setHistoryLoading(false)
          setHistoryLoadingMore(false)
        }
      } else {
        setWorkspaceActiveConversationId(
          activeConversationId,
          'workspace',
          'list',
          true
        )
      }
      setDeletingConversationId(null)
    },
    [activeConversationId, loadMessages, syncWorkspaceDialogId]
  )

  return {
    models,
    chatMode,
    isMultiModelDisabled,
    conversations,
    filteredConversations,
    messages,
    activeConversationId,
    activeConversation,
    selectedModelId,
    inputValue,
    conversationKeyword,
    attachmentDrafts,
    searchEnabled,
    knowledgeEnabled,
    deepThinkingEnabled,
    initialLoading,
    historyLoading,
    historyLoadingMore,
    historyHasMore,
    sending,
    uploadingAttachments,
    renamingConversationId,
    deletingConversationId,
    canSend,
    setInputValue,
    setChatMode: setChatModeWithEffects,
    setSelectedModelId,
    setConversationKeyword,
    setSearchEnabled: handleSearchEnabledChange,
    setKnowledgeEnabled: handleKnowledgeEnabledChange,
    setDeepThinkingEnabled: handleDeepThinkingChange,
    selectConversation: handleSelectConversation,
    loadOlderHistory,
    renameConversation: handleRenameConversation,
    deleteConversation: handleDeleteConversation,
    newConversation: handleNewConversation,
    addAttachmentFiles,
    removeAttachmentDraft,
    retryAttachmentDraft,
    clearAttachmentDrafts,
    sendMessage: () => {
      void handleSend()
    },
    sendMessageWithText: (text: string) => {
      void handleSend(text)
    },
    regenerateMessage: handleRegenerate,
    editUserMessage,
    stopGenerating,
    retryInitialize: initialize,
  }
}
