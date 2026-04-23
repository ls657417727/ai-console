import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import {
  getHomeAssistantModelsCache,
  deleteHomeConversationSnapshot,
  getHomeConversationSnapshot,
  setHomeAssistantModelsCache,
  setHomeConversationSnapshot,
} from "../cache";
import {
  HOME_ATTACHMENT_EXTENSIONS,
  isSupportedHomeAttachmentFile,
} from "../attachment";
import {
  cacheHomeConversationInfo,
  getHomeConversationPath,
} from "../shared";
import {
  collectHomeConversation,
  deleteHomeConversation,
  fetchHomeConversationInfo,
  fetchHomeHistoryPage,
  fetchHomeModels,
  HISTORY_PAGE_SIZE,
  shareHomeConversation,
  streamHomeCompletion,
  uploadHomeFile,
} from "../services/home-chat-api";
import type {
  HomeAssistantModel,
  HomeAttachmentDraft,
  HomeAttachmentPreview,
  HomeConversation,
  HomeCurrentUser,
  HomeMessage,
  HomePortalConfig,
  HomeUploadedFile,
} from "../types";

const MAX_ATTACHMENT_SIZE = 100 * 1024 * 1024;

const DEFAULT_PORTAL_CONFIG: HomePortalConfig = {
  topTitle: "AI应用门户",
  slogan: "任何想法都可以@AI，陪你一起探索！",
  inputPlaceholder: "请输入您的问题",
  recommendedQuestions: [],
  recommendedQuestionsSwitch: 1,
};

const buildStreamingContent = (answer: string, reasoning: string) => {
  if (!reasoning.trim()) return answer;
  return answer
    ? `:::thinking\n${reasoning}\n:::\n${answer}`
    : `:::thinking\n${reasoning}\n:::`;
};

const createLocalMessageId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const createDraftId = (file: File) =>
  `${file.name}-${file.size}-${file.lastModified}`;

const buildDraft = (file: File): HomeAttachmentDraft => ({
  id: createDraftId(file),
  name: file.name,
  size: file.size,
  type: file.type || undefined,
  file,
  uploadStatus: "uploading",
  uploadProgress: 0,
  url: URL.createObjectURL(file),
});

const hasUploadedPayload = (
  item: HomeAttachmentPreview,
): item is HomeAttachmentDraft & { uploaded: HomeUploadedFile } =>
  Boolean(
    (item as HomeAttachmentDraft).uploaded &&
    (item as HomeAttachmentDraft).uploadStatus === "uploaded",
  );

const upsertConversation = (
  source: HomeConversation[],
  target: HomeConversation,
) => {
  const rest = source.filter(
    (item) => item.conversationId !== target.conversationId,
  );

  return [
    {
      ...source.find((item) => item.conversationId === target.conversationId),
      ...target,
    },
    ...rest,
  ];
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (typeof error === "string" && error.trim()) return error;
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }
  return fallback;
};

const prependUniqueHistoryMessages = (
  currentMessages: HomeMessage[],
  olderMessages: HomeMessage[],
) => {
  const existingIds = new Set(currentMessages.map((item) => item.id));
  const prependItems = olderMessages.filter((item) => !existingIds.has(item.id));
  return [...prependItems, ...currentMessages];
};

const replaceLatestHistoryPage = (
  cachedMessages: HomeMessage[],
  latestMessages: HomeMessage[],
) => {
  if (cachedMessages.length <= HISTORY_PAGE_SIZE) {
    return latestMessages;
  }

  const olderCachedMessages = cachedMessages.slice(
    0,
    Math.max(0, cachedMessages.length - HISTORY_PAGE_SIZE),
  );
  return prependUniqueHistoryMessages(latestMessages, olderCachedMessages);
};

const toCompletionFilePayload = (item: HomeAttachmentPreview) => {
  if (hasUploadedPayload(item)) {
    const fileType =
      (typeof item.uploaded.payload.type === "string" && item.uploaded.payload.type) ||
      item.type ||
      undefined;

    return fileType
      ? {
          ...item.uploaded.payload,
          type: fileType,
        }
      : item.uploaded.payload;
  }

  const path = item.path || item.url;
  if (!path) return null;

  return {
    file_id: item.id,
    file_name: item.name,
    type: item.type,
    path,
    url: item.url,
  } satisfies Record<string, unknown>;
};

type SendMessageOptions = {
  text?: string;
  attachments?: HomeAttachmentPreview[];
  conversationId?: string | null;
};

export type UseHomeChatOptions = {
  conversationId?: string | null;
};

export type UseHomeChatResult = {
  portalConfig: HomePortalConfig;
  currentUser: HomeCurrentUser;
  models: HomeAssistantModel[];
  conversations: HomeConversation[];
  messages: HomeMessage[];
  activeConversationId: string | null;
  activeConversation: HomeConversation | null;
  selectedModelId: number | null;
  inputValue: string;
  attachmentDrafts: HomeAttachmentDraft[];
  searchEnabled: boolean;
  knowledgeEnabled: boolean;
  deepThinkingEnabled: boolean;
  initialLoading: boolean;
  historyLoading: boolean;
  historyHasMore: boolean;
  historyLoadingMore: boolean;
  sending: boolean;
  uploadingAttachments: boolean;
  canSend: boolean;
  setInputValue: (value: string) => void;
  setSelectedModelId: (value: number | null) => void;
  setSearchEnabled: (value: boolean) => void;
  setKnowledgeEnabled: (value: boolean) => void;
  setDeepThinkingEnabled: (value: boolean) => void;
  addAttachmentFiles: (files: File[] | FileList) => void;
  removeAttachmentDraft: (draftId: string) => void;
  retryAttachmentDraft: (draftId: string) => void;
  clearAttachmentDrafts: () => void;
  newConversation: () => void;
  openConversation: (conversationId: string) => void;
  deleteConversation: (conversationId: string) => void;
  sendMessage: () => void;
  sendMessageWithText: (text: string) => void;
  regenerateMessage: (messageId: string) => void;
  stopGenerating: () => void;
  loadOlderMessages: () => Promise<void>;
  toggleCollect: () => Promise<boolean>;
  createShare: (messageIds: number[]) => Promise<{ shareId: string; url: string } | null>;
  retryInitialize: () => void;
  cacheCurrentConversation: () => void;
};

export function useHomeChat(
  options: UseHomeChatOptions = {},
): UseHomeChatResult {
  const navigate = useNavigate();
  const { message } = useToast();
  const requestedConversationId =
    typeof options.conversationId === "string" && options.conversationId.trim()
      ? options.conversationId.trim()
      : null;

  const [portalConfig, setPortalConfig] =
    useState<HomePortalConfig>(DEFAULT_PORTAL_CONFIG);
  const [currentUser] = useState<HomeCurrentUser>({});
  const [models, setModels] = useState<HomeAssistantModel[]>([]);
  const [conversations, setConversations] = useState<HomeConversation[]>([]);
  const [messages, setMessages] = useState<HomeMessage[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    requestedConversationId,
  );
  const [activeConversation, setActiveConversation] =
    useState<HomeConversation | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [attachmentDrafts, setAttachmentDrafts] = useState<HomeAttachmentDraft[]>(
    [],
  );
  const [searchEnabled, setSearchEnabled] = useState(true);
  const [knowledgeEnabled, setKnowledgeEnabled] = useState(false);
  const [deepThinkingEnabled, setDeepThinkingEnabled] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploadingAttachments, setUploadingAttachments] = useState(false);

  const attachmentDraftsRef = useRef<HomeAttachmentDraft[]>([]);
  const messagesRef = useRef<HomeMessage[]>([]);
  const activeConversationRef = useRef<HomeConversation | null>(null);
  const streamAbortControllerRef = useRef<AbortController | null>(null);
  const streamSessionRef = useRef(0);
  const initializeRequestRef = useRef(0);
  const previousRequestedConversationIdRef = useRef<string | null | undefined>(
    undefined,
  );
  const skipInitializeConversationIdRef = useRef<string | null>(null);
  const historyCurrentPageRef = useRef(1);

  useEffect(() => {
    attachmentDraftsRef.current = attachmentDrafts;
  }, [attachmentDrafts]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    activeConversationRef.current = activeConversation;
  }, [activeConversation]);

  useEffect(() => {
    setUploadingAttachments(
      attachmentDrafts.some((item) => item.uploadStatus === "uploading"),
    );
  }, [attachmentDrafts]);

  const canSend = useMemo(() => {
    const uploadedAttachments = attachmentDrafts.filter(
      (item) => item.uploadStatus === "uploaded",
    ).length;
    return Boolean(
      selectedModelId &&
      !sending &&
      !uploadingAttachments &&
      (inputValue.trim() || uploadedAttachments > 0),
    );
  }, [attachmentDrafts, inputValue, selectedModelId, sending, uploadingAttachments]);

  const showError = (description: string) => {
    message({
      variant: "error",
      description,
    });
  };

  const syncConversationIdToUrl = (
    conversationId: string | null,
    replace = true,
    skipInitialize = false,
  ) => {
    skipInitializeConversationIdRef.current = skipInitialize
      ? conversationId
      : null;

    const nextUrl = conversationId
      ? getHomeConversationPath(conversationId)
      : "/app/home";

    if (typeof window !== "undefined") {
      if (window.location.pathname + window.location.search === nextUrl) {
        return;
      }

      if (skipInitialize) {
        // 解决页面刷新问题
        window.history.replaceState(window.history.state, "", nextUrl);
        return;
      }
    }

    navigate(nextUrl, {
      preventScrollReset: true,
      replace,
    });
  };

  const uploadAttachmentDraft = async (draftId: string, file: File) => {
    const uploaded = await uploadHomeFile(file, {
      onProgress(progress) {
        setAttachmentDrafts((prev) =>
          prev.map((item) =>
            item.id === draftId
              ? {
                ...item,
                uploadProgress: progress,
              }
              : item,
          ),
        );
      },
    });

    if (!uploaded) {
      setAttachmentDrafts((prev) =>
        prev.map((item) =>
          item.id === draftId
            ? {
              ...item,
              uploadStatus: "failed",
              uploadError: "文件上传失败，请重试",
            }
            : item,
        ),
      );
      return;
    }

    setAttachmentDrafts((prev) =>
      prev.map((item) =>
        item.id === draftId
          ? {
            ...item,
            uploadStatus: "uploaded",
            uploadProgress: 100,
            uploaded,
          }
          : item,
      ),
    );
  };

  const clearAttachmentDrafts = () => {
    setAttachmentDrafts((prev) => {
      prev.forEach((item) => {
        if (item.url?.startsWith("blob:")) {
          URL.revokeObjectURL(item.url);
        }
      });
      return [];
    });
  };

  const addAttachmentFiles = (files: File[] | FileList) => {
    const nextFiles = Array.from(files || []);
    if (!nextFiles.length) return;

    const validFiles = nextFiles.filter((file) => {
      if (!isSupportedHomeAttachmentFile(file)) {
        showError(
          `Unsupported file format (${HOME_ATTACHMENT_EXTENSIONS.join(", ")}): ${file.name}`,
        );
        return false;
      }

      if (file.size > MAX_ATTACHMENT_SIZE) {
        showError(`${file.name} 超过 100MB，暂不支持上传`);
        return false;
      }
      return true;
    });

    if (!validFiles.length) return;

    const duplicateFiles = validFiles.filter((file) =>
      attachmentDraftsRef.current.some((item) => item.id === createDraftId(file)),
    );
    if (duplicateFiles.length) {
      message({
        description: `附件已存在：${duplicateFiles.map((file) => file.name).join("、")}`,
      });
    }

    const nextDrafts = validFiles
      .map(buildDraft)
      .filter(
        (draft) =>
          !attachmentDraftsRef.current.some((item) => item.id === draft.id),
      );

    if (!nextDrafts.length) return;

    setAttachmentDrafts((prev) => [...prev, ...nextDrafts]);
    nextDrafts.forEach((draft) => {
      void uploadAttachmentDraft(draft.id, draft.file);
    });
  };

  const removeAttachmentDraft = (draftId: string) => {
    setAttachmentDrafts((prev) => {
      const target = prev.find((item) => item.id === draftId);
      if (target?.url?.startsWith("blob:")) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((item) => item.id !== draftId);
    });
  };

  const retryAttachmentDraft = (draftId: string) => {
    const target = attachmentDraftsRef.current.find((item) => item.id === draftId);
    if (!target) return;

    setAttachmentDrafts((prev) =>
      prev.map((item) =>
        item.id === draftId
          ? {
            ...item,
            uploadStatus: "uploading",
            uploadError: undefined,
            uploadProgress: 0,
          }
          : item,
      ),
    );

    void uploadAttachmentDraft(draftId, target.file);
  };

  const resetConversationState = () => {
    streamSessionRef.current += 1;
    streamAbortControllerRef.current?.abort();
    streamAbortControllerRef.current = null;
    historyCurrentPageRef.current = 1;
    setSending(false);
    setHistoryLoading(false);
    setHistoryHasMore(false);
    setHistoryLoadingMore(false);
    setUploadingAttachments(false);
    setActiveConversationId(null);
    setActiveConversation(null);
    setMessages([]);
    setInputValue("");
    clearAttachmentDrafts();
  };

  const cacheConversationSnapshot = (
    conversation: HomeConversation | null,
    nextMessages: HomeMessage[],
    loadedPages = historyCurrentPageRef.current,
  ) => {
    if (!conversation?.conversationId) return;
    setHomeConversationSnapshot(conversation, nextMessages, loadedPages);
  };

  const cacheCurrentConversation = () => {
    cacheConversationSnapshot(activeConversationRef.current, messagesRef.current);
  };

  const loadConversationDetail = async (
    conversationId: string,
    requestId?: number,
  ) => {
    const cachedSnapshot = getHomeConversationSnapshot(conversationId);
    const hasCachedSnapshot = Boolean(cachedSnapshot);

    if (cachedSnapshot) {
      if (
        requestId === undefined ||
        initializeRequestRef.current === requestId
      ) {
        historyCurrentPageRef.current = cachedSnapshot.loadedPages;
        setActiveConversationId(cachedSnapshot.conversation.conversationId);
        setActiveConversation(cachedSnapshot.conversation);
        setMessages(cachedSnapshot.messages);
        setHistoryHasMore(true);
        setHistoryLoadingMore(false);
        setConversations((prev) =>
          upsertConversation(prev, cachedSnapshot.conversation),
        );
      }
    } else {
      historyCurrentPageRef.current = 1;
      setHistoryLoading(true);
    }

    try {
      let detail: HomeConversation | null = null;

      if (!detail) {
        detail = await fetchHomeConversationInfo(conversationId);
      }

      if (!detail) {
        if (
          requestId !== undefined &&
          initializeRequestRef.current !== requestId
        ) {
          return;
        }
        setActiveConversationId(null);
        setActiveConversation(null);
        setMessages([]);
        setHistoryHasMore(false);
        setHistoryLoadingMore(false);
        syncConversationIdToUrl(null);
        return;
      }

      const normalizedDetail = {
        ...detail,
        isCollect: detail.isCollect,
      };

      if (
        requestId !== undefined &&
        initializeRequestRef.current !== requestId
      ) {
        return;
      }

      cacheHomeConversationInfo(normalizedDetail);
      setActiveConversationId(normalizedDetail.conversationId);
      setActiveConversation(normalizedDetail);
      setConversations((prev) => upsertConversation(prev, normalizedDetail));

      const nextMessages = await fetchHomeHistoryPage(
        normalizedDetail.conversationId,
        normalizedDetail.flowId,
      );
      const mergedMessages = cachedSnapshot
        ? replaceLatestHistoryPage(cachedSnapshot.messages, nextMessages)
        : nextMessages;
      if (
        requestId !== undefined &&
        initializeRequestRef.current !== requestId
      ) {
        return;
      }
      historyCurrentPageRef.current = Math.max(
        1,
        cachedSnapshot?.loadedPages || 1,
      );
      setMessages(mergedMessages);
      setHistoryHasMore(
        nextMessages.length >= HISTORY_PAGE_SIZE ||
        historyCurrentPageRef.current > 1,
      );
      setHistoryLoadingMore(false);
      cacheConversationSnapshot(
        normalizedDetail,
        mergedMessages,
        historyCurrentPageRef.current,
      );
    } finally {
      if (
        !hasCachedSnapshot &&
        (requestId === undefined ||
        initializeRequestRef.current === requestId
        )
      ) {
        setHistoryLoading(false);
      }
    }
  };

  const openConversationInline = async (conversationId: string) => {
    if (!conversationId) return;
    try {
      syncConversationIdToUrl(conversationId, true);
      await loadConversationDetail(conversationId);
    } catch (error) {
      showError(getErrorMessage(error, "加载历史会话失败，请稍后重试"));
    }
  };

  const initialize = async () => {
    if (
      requestedConversationId &&
      skipInitializeConversationIdRef.current === requestedConversationId
    ) {
      skipInitializeConversationIdRef.current = null;
      return;
    }

    const requestId = initializeRequestRef.current + 1;
    initializeRequestRef.current = requestId;
    const cachedSnapshot = requestedConversationId
      ? getHomeConversationSnapshot(requestedConversationId)
      : null;

    if (cachedSnapshot) {
      setActiveConversationId(cachedSnapshot.conversation.conversationId);
      setActiveConversation(cachedSnapshot.conversation);
      setMessages(cachedSnapshot.messages);
      setHistoryHasMore(true);
      setHistoryLoadingMore(false);
      setConversations((prev) =>
        upsertConversation(prev, cachedSnapshot.conversation),
      );
    }

    setInitialLoading(!cachedSnapshot);
    streamSessionRef.current += 1;

    try {
      const cachedModels = getHomeAssistantModelsCache();

      const [/* nextPortalConfig, nextCurrentUser, */ nextModels, /* nextConversations */] =
        await Promise.all([
          // fetchHomePortalConfig(),
          // fetchHomeCurrentUser(),
           (async () => {
            if (models.length > 0) {
              return models || []
            }
            if (cachedModels.length > 0) {
              return cachedModels;
            }
            const result = await fetchHomeModels();
            setHomeAssistantModelsCache(result);
            return result
           }) (),
          // fetchHomeConversations(),
        ]);

      if (initializeRequestRef.current !== requestId) return;

      setPortalConfig({
        ...DEFAULT_PORTAL_CONFIG,
        // ...nextPortalConfig,
      });
      // setCurrentUser(nextCurrentUser);
      setModels(nextModels);
      setHomeAssistantModelsCache(nextModels);
      // setConversations(nextConversations);
      setSelectedModelId((prev) => {
        if (prev && nextModels.some((item) => item.modelId === prev)) {
          return prev;
        }
        const defaultModel = nextModels.find((item) => item.default);
        return defaultModel?.modelId ?? nextModels[0]?.modelId ?? null;
      });

      if (requestedConversationId) {
        await loadConversationDetail(
          requestedConversationId,
          requestId,
        );
      } else {
        if (initializeRequestRef.current !== requestId) return;
        setActiveConversationId(null);
        setActiveConversation(null);
        setMessages([]);
        setHistoryHasMore(false);
        setHistoryLoadingMore(false);
      }
    } catch (error) {
      if (initializeRequestRef.current !== requestId) return;
      showError(getErrorMessage(error, "会话初始化失败，请稍后重试"));
    } finally {
      if (initializeRequestRef.current === requestId) {
        setInitialLoading(false);
      }
    }
  };

  useEffect(() => {
    const previousRequestedConversationId =
      previousRequestedConversationIdRef.current;

    if (previousRequestedConversationId === undefined) {
      previousRequestedConversationIdRef.current = requestedConversationId;
      return;
    }

    if (previousRequestedConversationId === requestedConversationId) {
      return;
    }

    previousRequestedConversationIdRef.current = requestedConversationId;

    if (
      requestedConversationId &&
      skipInitializeConversationIdRef.current === requestedConversationId
    ) {
      return;
    }
    cacheCurrentConversation();
    resetConversationState();
  }, [requestedConversationId]);

  useEffect(() => {
      void initialize();
  }, [requestedConversationId]);

  useEffect(
    () => () => {
      streamAbortControllerRef.current?.abort();
      attachmentDraftsRef.current.forEach((item) => {
        if (item.url?.startsWith("blob:")) {
          URL.revokeObjectURL(item.url);
        }
      });
    },
    [],
  );

  const newConversation = () => {
    streamSessionRef.current += 1;
    streamAbortControllerRef.current?.abort();
    historyCurrentPageRef.current = 1;
    setSending(false);
    setActiveConversationId(null);
    setActiveConversation(null);
    setMessages([]);
    setHistoryHasMore(false);
    setHistoryLoadingMore(false);
    setInputValue("");
    clearAttachmentDrafts();
    syncConversationIdToUrl(null, true);
  };

  const openConversation = (conversationId: string) => {
    if (!conversationId) return;
    void openConversationInline(conversationId);
  };

  const loadOlderMessages = async () => {
    if (
      historyLoading ||
      historyLoadingMore ||
      sending ||
      !historyHasMore
    ) {
      return;
    }

    const currentConversation = activeConversationRef.current;
    const targetConversationId =
      currentConversation?.conversationId || activeConversationId;
    if (!targetConversationId) {
      return;
    }

    const nextPage = historyCurrentPageRef.current + 1;

    setHistoryLoadingMore(true);
    try {
      const olderMessages = await fetchHomeHistoryPage(
        targetConversationId,
        currentConversation?.flowId,
        { current: nextPage },
      );

      if (activeConversationRef.current?.conversationId !== targetConversationId) {
        return;
      }

      historyCurrentPageRef.current = nextPage;
      setHistoryHasMore(olderMessages.length >= HISTORY_PAGE_SIZE);
      if (!olderMessages.length) {
        return;
      }

      const mergedMessages = prependUniqueHistoryMessages(
        messagesRef.current,
        olderMessages,
      );
      setMessages(mergedMessages);
      cacheConversationSnapshot(
        activeConversationRef.current,
        mergedMessages,
        nextPage,
      );
    } finally {
      if (activeConversationRef.current?.conversationId === targetConversationId) {
        setHistoryLoadingMore(false);
      }
    }
  };

  const deleteConversationById = async (conversationId: string) => {
    const success = await deleteHomeConversation(conversationId);
    if (!success) {
      showError("删除会话失败，请稍后重试");
      return;
    }

    setConversations((prev) =>
      prev.filter((item) => item.conversationId !== conversationId),
    );
    deleteHomeConversationSnapshot(conversationId);

    if (activeConversationId === conversationId) {
      newConversation();
    }
  };

  const createShare = async (messageIds: number[]) => {
    if (!activeConversationId) {
      showError("当前会话还不能分享");
      return null;
    }

    const shareResult = await shareHomeConversation(activeConversationId, messageIds);
    if (!shareResult) {
      showError("分享失败，请稍后重试");
      return null;
    }

    message({
      variant: "success",
      description: "分享链接已生成",
    });
    return shareResult;
  };

  const toggleCollect = async () => {
    if (!activeConversationId) {
      showError("当前会话还不能收藏");
      return false;
    }

    const nextAction = !activeConversation?.isCollect;
    const success = await collectHomeConversation(activeConversationId, nextAction);
    if (!success) {
      showError(nextAction ? "收藏失败，请稍后重试" : "取消收藏失败，请稍后重试");
      return false;
    }

    setActiveConversation((prev) =>
      prev
        ? {
          ...prev,
          isCollect: nextAction,
        }
        : prev,
    );
    setConversations((prev) =>
      prev.map((item) =>
        item.conversationId === activeConversationId
          ? {
            ...item,
            isCollect: nextAction,
          }
          : item,
      ),
    );
    return true;
  };

  const runSendMessage = async ({
    text,
    attachments,
    conversationId,
  }: SendMessageOptions) => {
    if (sending) return;
    if (!selectedModelId) {
      showError("请先选择模型");
      return;
    }

    const trimmedText = (text ?? inputValue).trim();
    const outgoingAttachments =
      attachments ??
      attachmentDraftsRef.current.filter((item) => item.uploadStatus === "uploaded");

    if (!trimmedText && !outgoingAttachments.length) {
      return;
    }

    const hasUploadingDraft = attachmentDraftsRef.current.some(
      (item) => item.uploadStatus === "uploading",
    );
    if (!attachments && hasUploadingDraft) {
      showError("附件还在上传中，请稍候再发送");
      return;
    }

    const userMessageId = createLocalMessageId("user");
    const assistantMessageId = createLocalMessageId("assistant");
    const originConversationId =
      conversationId || activeConversationRef.current?.conversationId || null;
    const streamSessionId = streamSessionRef.current + 1;
    streamSessionRef.current = streamSessionId;
    let assistantText = "";
    let reasoningText = "";

    const previewAttachments = outgoingAttachments.map((item) => ({
      id: item.id,
      name: item.name,
      size: item.size,
      type: item.type,
      path: item.path,
      url: item.url,
      file: item.file,
    }));

    setSending(true);
    if (!attachments) {
      setInputValue("");
      setAttachmentDrafts([]);
    }

    setMessages((prev) => [
      ...prev,
      {
        id: userMessageId,
        role: "user",
        content: trimmedText,
        conversationId: originConversationId || undefined,
        attachments: previewAttachments,
      },
      {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        conversationId: originConversationId || undefined,
        category: deepThinkingEnabled ? "think" : undefined,
        pending: true,
      },
    ]);

    const isStaleStream = () => streamSessionRef.current !== streamSessionId;
    const abortController = new AbortController();
    streamAbortControllerRef.current = abortController;

    try {
      const files = outgoingAttachments
        .map(toCompletionFilePayload)
        .filter((item): item is Record<string, unknown> => Boolean(item));

      const streamResult = await streamHomeCompletion({
        conversationId: originConversationId || undefined,
        modelId: selectedModelId,
        text: trimmedText,
        files,
        searchEnabled,
        knowledgeEnabled,
        deepThinkingEnabled,
        signal: abortController.signal,
        onMessageDelta(chunk) {
          if (isStaleStream()) return;
          assistantText += chunk;
          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantMessageId
                ? {
                  ...item,
                  content: buildStreamingContent(assistantText, reasoningText),
                  pending: true,
                }
                : item,
            ),
          );
        },
        onReasoningDelta(chunk) {
          if (isStaleStream()) return;
          reasoningText += chunk;
          setMessages((prev) =>
            prev.map((item) =>
              item.id === assistantMessageId
                ? {
                  ...item,
                  content: buildStreamingContent(assistantText, reasoningText),
                  category: "think",
                  pending: true,
                }
                : item,
            ),
          );
        },
      });

      if (isStaleStream()) return;

      const finalConversationId =
        streamResult.conversationId || originConversationId || null;
      const responseMessage = streamResult.responseMessage;
      const requestMessage = streamResult.requestMessage;
      const finalContent =
        responseMessage?.text ||
        buildStreamingContent(streamResult.assistantText, streamResult.reasoningText) ||
        (streamResult.aborted ? "已停止回答" : "");

      let nextMessagesSnapshot: HomeMessage[] = [];
      setMessages((prev) => {
        nextMessagesSnapshot = prev.map((item) =>
          item.id === userMessageId
            ? {
              ...item,
              conversationId:
                requestMessage?.conversationId || finalConversationId || undefined,
              rawId: requestMessage?.messageId ?? item.rawId,
              sender: requestMessage?.sender,
            }
            : item.id === assistantMessageId
              ? {
                ...item,
                content: finalContent,
                conversationId:
                  responseMessage?.conversationId || finalConversationId || undefined,
                rawId: responseMessage?.messageId,
                sender: responseMessage?.sender,
                category:
                  responseMessage?.category ||
                  responseMessage?.type ||
                  (streamResult.reasoningText ? "think" : undefined),
                attachments: responseMessage?.files,
                pending: false,
              }
              : item,
        );
        return nextMessagesSnapshot;
      });

      if (!finalConversationId) return;

      const nextTitle =
        streamResult.title ||
        activeConversationRef.current?.title ||
        trimmedText.slice(0, 24) ||
        "新对话";

      if (!originConversationId && !streamResult.aborted) {
        // const generatedTitle =
        //   (await generateHomeConversationTitle(finalConversationId)) || "";
        // if (generatedTitle.trim()) {
        //   nextTitle = generatedTitle.trim();
        // }
      }

      const existingConversation =
        conversations.find((item) => item.conversationId === finalConversationId) ||
        activeConversationRef.current;
      const nextConversation: HomeConversation = {
        conversationId: finalConversationId,
        title: nextTitle,
        flowId: existingConversation?.flowId || 0,
        flowLogo: existingConversation?.flowLogo,
        updateTime: new Date().toISOString(),
        isCollect: existingConversation?.isCollect,
      };

      cacheHomeConversationInfo(nextConversation);
      setActiveConversationId(finalConversationId);
      setActiveConversation(nextConversation);
      setConversations((prev) => upsertConversation(prev, nextConversation));
      cacheConversationSnapshot(nextConversation, nextMessagesSnapshot);
      if (!originConversationId && typeof window !== "undefined") {
        window.dispatchEvent(new Event("updateConversationHistoryList"));
      }
      syncConversationIdToUrl(finalConversationId, true, true);

    } catch (error) {
      if (isStaleStream()) return;

      setMessages((prev) =>
        prev.filter(
          (item) => item.id !== assistantMessageId,
        ),
      );
      showError(getErrorMessage(error, "发送失败，请稍后重试"));
    } finally {
      if (!isStaleStream()) {
        setSending(false);
        if (streamAbortControllerRef.current === abortController) {
          streamAbortControllerRef.current = null;
        }
      }
    }
  };

  const sendMessage = () => {
    void runSendMessage({});
  };

  const sendMessageWithText = (text: string) => {
    void runSendMessage({ text });
  };

  const stopGenerating = () => {
    streamAbortControllerRef.current?.abort();
  };

  const regenerateMessage = (messageId: string) => {
    const currentMessages = messagesRef.current;
    const targetIndex = currentMessages.findIndex((item) => item.id === messageId);
    if (targetIndex < 0) return;

    const targetMessage = currentMessages[targetIndex];
    if (targetMessage.role !== "assistant") return;

    const promptMessage = [...currentMessages.slice(0, targetIndex)]
      .reverse()
      .find(
        (item) =>
          item.role === "user" &&
          (Boolean(item.content.trim()) || Boolean(item.attachments?.length)),
      );

    if (!promptMessage) {
      showError("没有找到可重试的提问内容");
      return;
    }

    void runSendMessage({
      text: promptMessage.content,
      attachments: promptMessage.attachments || [],
      conversationId:
        activeConversationRef.current?.conversationId || promptMessage.conversationId,
    });
  };

  return {
    portalConfig,
    currentUser,
    models,
    conversations,
    messages,
    activeConversationId,
    activeConversation,
    selectedModelId,
    inputValue,
    attachmentDrafts,
    searchEnabled,
    knowledgeEnabled,
    deepThinkingEnabled,
    initialLoading,
    historyLoading,
    historyHasMore,
    historyLoadingMore,
    sending,
    uploadingAttachments,
    canSend,
    setInputValue,
    setSelectedModelId,
    setSearchEnabled,
    setKnowledgeEnabled,
    setDeepThinkingEnabled,
    addAttachmentFiles,
    removeAttachmentDraft,
    retryAttachmentDraft,
    clearAttachmentDrafts,
    newConversation,
    openConversation,
    deleteConversation: (conversationId: string) => {
      void deleteConversationById(conversationId);
    },
    sendMessage,
    sendMessageWithText,
    regenerateMessage,
    stopGenerating,
    loadOlderMessages,
    toggleCollect,
    createShare,
    retryInitialize: () => {
      void initialize();
    },
    cacheCurrentConversation,
  };
}
