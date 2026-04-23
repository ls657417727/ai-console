import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { debounce } from "lodash-es";
import CreateChatButton from "@/components/common/create-chat-button";
import Loading from "@/components/common/loading";
import ScrollToBottomButton from "@/components/common/scroll-to-bottom-button";
import DefaultAgentPng from "@/assets/imgs/home/default-agent.png";
import ChatShare from "@/components/conversation/chat-share";
import SvgIcon from "@/components/common/svg-icon";
import InputContainer from "@/components/conversation/input-container";
import MessageRow from "@/components/conversation/message-row";
import PreviewAttachmentModal from "@/components/conversation/preview-attachment-modal";
import { useMessageReadAloud } from "@/components/conversation/use-message-read-aloud";
import { useTranslation } from "react-i18next";
import { useToast } from "@/hooks/use-toast";
import { cn, getImageUrlById } from "@/lib/utils";
import { useAuth } from "@/context/auth-provider";
import {
  HOME_ATTACHMENT_EXTENSIONS,
  isSupportedHomeAttachmentFile,
} from "@/pages/home/attachment";
import {
  collectHomeConversation,
  fetchAgentCollectState,
  fetchHomeConversationCollectState,
  fetchHomeHistoryPage,
  HISTORY_PAGE_SIZE,
  shareHomeConversation,
  toggleAgentCollect,
  uploadHomeFile,
} from "@/pages/home/services/home-chat-api";
import type {
  HomeAssistantModel,
  HomeAttachmentDraft,
  HomeAttachmentPreview,
  HomeMessage,
  HomeUploadedFile,
} from "@/pages/home/types";
import type { AssistantInteractionConfig } from "@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas";
import {
  buildAssistantMessages,
  getAssistantMessageText,
} from "../chat/adapters/assistant-adapter";
import { buildFlowMessages } from "../chat/adapters/flow-adapter";
import { getMobileChatId } from "../chat/constants";
import {
  useAssistantChat,
  type AssistantSendOptions,
} from "../chat/hooks/useAssistantChat";
import {
  useFlowChat,
} from "../chat/hooks/useFlowChat";
import type { ChatMessageType } from "../chat/chat-message-types";
import type { StandardMessage } from "../chat/types";
import {
  getAgentAssistantConversationSnapshot,
  setAgentAssistantConversationSnapshot,
} from "../cache";
import MoreActions from "./more-actions";
import WorkflowMessageItem from "./workflow-message-item";
import { toStandardHistoryMessage } from "./workflow-message-utils";
import { getAgentConversationPath, tryExtractHistoryContent } from "../shared";
import type { UseAgentConversationResult } from "../hooks/use-agent-conversation";
import { FlowInputFormPanel } from "./flow-input-form-panel";
import { useChatAutoScroll } from "../hooks/use-chat-auto-scroll";

const MAX_ATTACHMENT_SIZE = 100 * 1024 * 1024;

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

type ChatContainerProps = {
  chat: UseAgentConversationResult;
};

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

const buildThinkingMarkdownContent = (answer: string, reasoning: string) => {
  const normalizedReasoning = (reasoning || "").trim();
  if (!normalizedReasoning) return answer;
  const normalizedAnswer = (answer || "").trim();
  return normalizedAnswer
    ? `:::thinking\n${normalizedReasoning}\n:::\n${normalizedAnswer}`
    : `:::thinking\n${normalizedReasoning}\n:::`;
};

const hasThinkingMarkdownBlock = (content: string): boolean =>
  /:::thinking\s*\n?[\s\S]*?\n?:::/m.test(content);

const resolveLatestThinkingContent = (
  reasoning: string | undefined,
  thought: string | undefined,
  pending: boolean,
) => {
  const reasoningText = (reasoning || "").trim();
  const thoughtText = (thought || "").trim();
  if (!reasoningText) return thoughtText;
  if (!thoughtText) return reasoningText;

  if (
    thoughtText.startsWith(reasoningText) ||
    thoughtText.includes(reasoningText)
  ) {
    return thoughtText;
  }
  if (
    reasoningText.startsWith(thoughtText) ||
    reasoningText.includes(thoughtText)
  ) {
    return reasoningText;
  }

  return pending ? thoughtText : reasoningText;
};

const normalizeExtra = (value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  if (!value) return undefined;
  try {
    return JSON.stringify(value);
  } catch {
    return undefined;
  }
};

const ASSISTANT_RUN_LOG_CATEGORIES = new Set(["tool", "flow", "knowledge"]);
const ASSISTANT_SYSTEM_CATEGORIES = new Set(["divider", "separator", "guide"]);

const shouldKeepAssistantMessagePending = (
  message: StandardMessage,
  normalizedCategory: string,
  normalizedRawId: number | string | null,
) => {
  if (message.role !== "assistant") return false;
  if (ASSISTANT_RUN_LOG_CATEGORIES.has(normalizedCategory)) return false;
  if (ASSISTANT_SYSTEM_CATEGORIES.has(normalizedCategory)) return false;
  if (normalizedCategory === "error") return false;
  return normalizedRawId === null;
};

const buildAssistantThinkingMessage = (
  messages: ChatMessageType[],
  chatId: string,
  label: string,
): StandardMessage | null => {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const item = messages[i];
    if (item.isSend) continue;

    const category = item.category || "";
    if (
      ASSISTANT_RUN_LOG_CATEGORIES.has(category) ||
      ASSISTANT_SYSTEM_CATEGORIES.has(category)
    ) {
      continue;
    }

    const text = getAssistantMessageText(item).trim();
    const hasFiles = Array.isArray(item.files)
      ? item.files.length > 0
      : Boolean(item.files);

    // 对齐 client：只有当前 pending 助手消息还没有正文/附件时，才额外补一条思考/生成中的占位消息。
    if (!item.end && !text && !hasFiles) {
      return {
        id: `assistant-thinking-${chatId || i}`,
        role: "assistant",
        text: label,
        category: "thinking",
        files: [],
        raw: {
          message: label,
          category: "thinking",
          end: false,
        } as ChatMessageType,
      };
    }

    return null;
  }

  return null;
};

const toHomeMessage = (message: StandardMessage): HomeMessage => {
  const rawId = message.raw?.message_id;
  const normalizedRawId =
    typeof rawId === "string" || typeof rawId === "number" ? rawId : null;
  const normalizedCategory =
    message.category === "thinking" ? "think" : message.category;
  const pending =
    !message.isEnd ||
    shouldKeepAssistantMessagePending(
      message,
      normalizedCategory,
      normalizedRawId,
    );
  const latestThinkingContent = resolveLatestThinkingContent(
    message.reasoning,
    message.thought,
    pending,
  );
  const normalizedText =
    normalizedCategory === "think" && !hasThinkingMarkdownBlock(message.text || "")
      ? buildThinkingMarkdownContent("", message.text || "")
      : message.text || "";
  const content =
    message.role === "assistant" &&
      latestThinkingContent &&
      !hasThinkingMarkdownBlock(normalizedText || "")
      ? buildThinkingMarkdownContent(normalizedText || "", latestThinkingContent)
      : normalizedText;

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
    attachments: message.files.map((file, index) => ({
      id: `${message.id}-file-${index}`,
      name: file.name,
      path: file.path,
      url: file.url,
      type: file.type,
    })),
  };
};

const buildMessageMergeKey = (message: HomeMessage): string =>
  [
    message.id,
    message.rawId ?? "",
    message.role,
    message.category ?? "",
    message.createdAt ?? "",
    message.content,
  ].join("|");

const hasGuideMessageInSnapshot = (conversationId: string | null | undefined, flowId: number) => {
  if (!conversationId) return false;
  const snapshot = getAgentAssistantConversationSnapshot(conversationId);
  if (!snapshot || snapshot.flowId !== flowId) return false;
  return snapshot.messages.some((item) => item.category === "guide");
};

const toAssistantInputCapabilities = (config?: AssistantInteractionConfig | null) => {
  if (!config) return [] as string[];

  const next = new Set<string>();
  if (config.deepThinking) next.add("deepThinking");
  if (config.webSearch) next.add("webSearch");
  if (config.fileUpload) next.add("fileUpload");
  if (config.multiTurn) next.add("multiTurn");
  if (config.voiceInput) next.add("voiceInput");

  return Array.from(next);
};

const normalizeAssistantSendOptions = (
  searchEnabled: boolean,
  deepThinkingEnabled: boolean,
  inputCapabilities: string[],
): AssistantSendOptions => ({
  interactionConfig: {
    deepThinking: inputCapabilities.includes("deepThinking")
      ? deepThinkingEnabled
      : false,
    webSearch: inputCapabilities.includes("webSearch") ? searchEnabled : false,
    fileUpload: inputCapabilities.includes("fileUpload"),
    multiTurn: inputCapabilities.includes("multiTurn"),
    voiceInput: inputCapabilities.includes("voice_input"),
  },
});



export default function ChatContainer({ chat }: ChatContainerProps) {
  const { t } = useTranslation();
  const { defaultEntryPath } = useAuth();
  const navigate = useNavigate();
  const { userInfo } = useAuth();
  const { message: showToast } = useToast();
  const readAloud = useMessageReadAloud();
  const attachmentDraftsRef = useRef<HomeAttachmentDraft[]>([]);
  const displayMessagesRef = useRef<HomeMessage[]>([]);
  const assistantInfoRef = useRef(chat.assistantInfo);
  const resolvedConversationIdRef = useRef<string | null>(null);
  const skipHistoryFetchConversationIdRef = useRef<string | null>(null);
  const assistantStoppedRef = useRef(false);
  const createdConversationIdRef = useRef<string | null>(null);
  const historyCurrentPageRef = useRef(1);
  const restoreScrollAfterPrependRef = useRef<{
    messageId: string;
    topOffset: number;
    scrollHeight: number;
    scrollTop: number;
  } | null>(null);

  const isAssistant = chat.flowType === 3;
  const isFlow = chat.flowType === 2;
  // 待审核助手走体验模式，不接正式会话 chatId / 历史记录 / 缓存。
  const isAssistantMobileCreated = Boolean(chat.assistantInfo?.source === 2);
  const assistantWaitingApproval = Boolean(
    isAssistant &&
    chat.assistantInfo &&
    chat.assistantInfo.releaseStatus === 0 &&
    isAssistantMobileCreated &&
    chat.assistantInfo.privacy === 1,
  );
  const initialConversationId = chat.conversationId || null;

  const [assistantAvatarUrl, setAssistantAvatarUrl] = useState("");
  const [previewAttachment, setPreviewAttachment] =
    useState<HomeAttachmentPreview | null>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareDefaultSelectedIds, setShareDefaultSelectedIds] = useState<number[]>([]);
  const [shareFocusMessageId, setShareFocusMessageId] = useState<number | null>(null);
  const [historyMessages, setHistoryMessages] = useState<HomeMessage[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyReady, setHistoryReady] = useState(!initialConversationId);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [attachmentDrafts, setAttachmentDrafts] = useState<HomeAttachmentDraft[]>(
    [],
  );
  const [uploadingAttachments, setUploadingAttachments] = useState(false);
  const [searchEnabled, setSearchEnabled] = useState(
    Boolean(chat.assistantInfo?.interactionConfig?.webSearch),
  );


  const [deepThinkingEnabled, setDeepThinkingEnabled] = useState(
    Boolean(chat.assistantInfo?.interactionConfig?.deepThinking),
  );
  const [assistantStatus, setAssistantStatus] = useState(
    chat.assistantInfo?.status || 1,
  );
  const [selectedModelId, setSelectedModelId] = useState<number | null>(1);
  const [agentCollected, setAgentCollected] = useState(false);
  const [conversationCollected, setConversationCollected] = useState(false);
  const [selectedGuideQuestion, setSelectedGuideQuestion] = useState("");
  const [flowChatId, setFlowChatId] = useState(
    () => initialConversationId || getMobileChatId(),
  );
  const [resolvedConversationId, setResolvedConversationId] = useState(
    initialConversationId || null,
  );
  const [keepGuideWord, setKeepGuideWord] = useState(() => {
    if (!isAssistant) return false;
    if (!initialConversationId) return true;
    if (assistantWaitingApproval) return false;
    return hasGuideMessageInSnapshot(initialConversationId, chat.flowId);
  });
  const assistantAvatarForRender = assistantAvatarUrl /* || DefaultAgentPng */;
  const collectMode =
    isAssistant && resolvedConversationId ? "conversation" : "agent";
  const currentCollected =
    collectMode === "conversation" ? conversationCollected : agentCollected;

  const assistantInputCapabilities = useMemo(
    () => toAssistantInputCapabilities(chat.assistantInfo?.interactionConfig),
    [chat.assistantInfo?.interactionConfig],
  );

  const handleAssistantChatEnd = useMemo(
    () =>
      debounce((nextConversationId?: string) => {
        const normalizedConversationId = nextConversationId?.trim() || "";
        const wasStopped = assistantStoppedRef.current;
        if (wasStopped) {
          assistantStoppedRef.current = false;
        }

        const currentConversationId =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("conversationId")?.trim() || ""
            : "";

        // 对齐 client：仅首轮新对话成功后回写 conversationId。
        if (
          Boolean(initialConversationId?.trim()) ||
          wasStopped ||
          !normalizedConversationId ||
          currentConversationId === normalizedConversationId
        ) {
          return;
        }

        // 首轮新会话完成后只把 conversationId 写入路由，本页继续沿用当前本地消息。
        createdConversationIdRef.current = normalizedConversationId;
        setKeepGuideWord(true);
        if (!assistantWaitingApproval) {
          setAgentAssistantConversationSnapshot({
            conversationId: normalizedConversationId,
            flowId: chat.flowId,
            assistantInfo: assistantInfoRef.current,
            messages: displayMessagesRef.current,
            loadedPages: historyCurrentPageRef.current,
          });
        }
        skipHistoryFetchConversationIdRef.current = normalizedConversationId;
        setResolvedConversationId(normalizedConversationId);
        navigate(
          getAgentConversationPath(
            chat.flowId,
            chat.flowType,
            normalizedConversationId,
          ),
          {
            replace: true,
          },
        );
      }, 200),
    [assistantWaitingApproval, chat.flowId, chat.flowType, initialConversationId, navigate],
  );

  const handleFlowChatEnd = useMemo(
    () =>
      debounce((nextConversationId?: string) => {
        if (!isFlow) return;
        const normalizedConversationId = nextConversationId?.trim() || "";
        const currentConversationId =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("conversationId")?.trim() || ""
            : "";

        if (
          Boolean(initialConversationId?.trim()) ||
          !normalizedConversationId ||
          currentConversationId === normalizedConversationId
        ) {
          return;
        }

        const nextPath = getAgentConversationPath(
          chat.flowId,
          chat.flowType,
          normalizedConversationId,
        );
        setResolvedConversationId(normalizedConversationId);
        skipHistoryFetchConversationIdRef.current = normalizedConversationId;
        if (typeof window !== "undefined") {
          window.history.replaceState(window.history.state, "", nextPath);
        }
        navigate(nextPath, {
          replace: true,
        });
      }, 200),
    [chat.flowId, chat.flowType, initialConversationId, isFlow, navigate],
  );

  const assistantChat = useAssistantChat({
    wsUrl: chat.assistantWsUrl,
    flowId: chat.flowId,
    assistantInfo: chat.assistantInfo,
    guideQuestions: chat.guideQuestions,
    guideWord: chat.guideWord,
    initialChatId: initialConversationId || undefined,
    previewMode: assistantWaitingApproval,
    onChatEnd: (nextConversationId?: string) => {
      handleAssistantChatEnd(nextConversationId);
    },
  });

  const flowChat = useFlowChat({
    wsUrl: chat.flowWsUrl,
    flow: chat.flowChatData,
    chatId: flowChatId,
    autoRun: true,
    historyReady: !initialConversationId || (historyReady && resolvedConversationId === initialConversationId),
    historyMessageCount: historyMessages.length,
    onChatEnd: (nextConversationId: string) => {
      handleFlowChatEnd(nextConversationId);
    },
  });

  useEffect(() => {
    attachmentDraftsRef.current = attachmentDrafts;
    setUploadingAttachments(
      attachmentDrafts.some((item) => item.uploadStatus === "uploading"),
    );
  }, [attachmentDrafts]);

  useEffect(() => {
    setResolvedConversationId(initialConversationId || null);
    setHistoryReady(!initialConversationId);
  }, [initialConversationId]);

  useEffect(() => {
    assistantStoppedRef.current = false;
  }, [initialConversationId]);

  useEffect(() => {
    if (!isAssistant) {
      createdConversationIdRef.current = null;
      setKeepGuideWord(false);
      return;
    }

    if (!initialConversationId) {
      createdConversationIdRef.current = null;
      setKeepGuideWord(true);
      return;
    }

    if (assistantWaitingApproval) {
      // 待审核体验模式不读本地快照；历史会话不带开场白，本页新创建成功后继续保留。
      setKeepGuideWord(createdConversationIdRef.current === initialConversationId);
      return;
    }

    // 首轮回复后会补写 conversationId，这类本页新建会话继续保留开场白。
    if (createdConversationIdRef.current === initialConversationId) {
      setKeepGuideWord(true);
      return;
    }

    setKeepGuideWord(hasGuideMessageInSnapshot(initialConversationId, chat.flowId));
  }, [assistantWaitingApproval, chat.flowId, initialConversationId, isAssistant]);

  useEffect(() => {
    return () => {
      handleAssistantChatEnd.cancel();
    };
  }, [handleAssistantChatEnd]);

  useEffect(() => {
    assistantInfoRef.current = chat.assistantInfo;
  }, [chat.assistantInfo]);

  useEffect(() => {
    setAssistantStatus(chat.assistantInfo?.status || 1);
    // 修改默认开启未生效的问题
    setSearchEnabled(Boolean(chat.assistantInfo?.interactionConfig?.webSearch))
    setDeepThinkingEnabled(Boolean(chat.assistantInfo?.interactionConfig?.deepThinking))
  }, [chat.assistantInfo?.status, chat.assistantInfo?.interactionConfig]);

  useEffect(() => {
    resolvedConversationIdRef.current = resolvedConversationId;
  }, [resolvedConversationId]);

  useEffect(() => {
    if (!isAssistant || !resolvedConversationId) {
      setConversationCollected(false);
      return;
    }

    let cancelled = false;
    void (async () => {
      const nextCollected = await fetchHomeConversationCollectState(
        resolvedConversationId,
      );
      if (cancelled) return;
      setConversationCollected(Boolean(nextCollected));
    })();

    return () => {
      cancelled = true;
    };
  }, [isAssistant, resolvedConversationId]);

  useEffect(() => {
    if (!chat.flowId || (isAssistant && resolvedConversationId)) {
      if (!chat.flowId) {
        setAgentCollected(false);
      }
      return;
    }

    let cancelled = false;

    void (async () => {
      const nextCollected = await fetchAgentCollectState(
        chat.flowId,
        chat.flowType,
      );
      if (cancelled) return;
      setAgentCollected(Boolean(nextCollected));
    })();

    return () => {
      cancelled = true;
    };
  }, [chat.flowId, chat.flowType, isAssistant, resolvedConversationId]);

  useEffect(() => {
    if (!initialConversationId) return;
    setFlowChatId(initialConversationId);
  }, [initialConversationId]);

  useEffect(() => {
    const resolveAvatar = async () => {
      const iconId = isAssistant ? chat.assistantInfo?.logo : chat.flowInfo?.logo;
      if (!iconId?.trim()) {
        // setAssistantAvatarUrl(DefaultAgentPng);
        return;
      }
      const nextUrl = await getImageUrlById(iconId);
      setAssistantAvatarUrl(nextUrl || DefaultAgentPng);
    };

    void resolveAvatar();
  }, [chat.assistantInfo?.logo, chat.flowInfo?.logo, isAssistant]);

  useEffect(() => {
    if (!resolvedConversationId) {
      historyCurrentPageRef.current = 1;
      setHistoryMessages([]);
      setHistoryLoading(false);
      setHistoryReady(true);
      setHistoryHasMore(false);
      setHistoryLoadingMore(false);
      return;
    }

    if (skipHistoryFetchConversationIdRef.current === resolvedConversationId) {
      skipHistoryFetchConversationIdRef.current = null;
      historyCurrentPageRef.current = 1;
      setHistoryLoading(false);
      setHistoryReady(true);
      setHistoryHasMore(false);
      setHistoryLoadingMore(false);
      return;
    }

    let cancelled = false;
    const cachedSnapshot =
      isAssistant && resolvedConversationId && !assistantWaitingApproval
        ? getAgentAssistantConversationSnapshot(resolvedConversationId)
        : null;

    if (cachedSnapshot && cachedSnapshot.flowId === chat.flowId) {
      historyCurrentPageRef.current = cachedSnapshot.loadedPages;
      setHistoryMessages(cachedSnapshot.messages);
      setHistoryHasMore(true);
      setHistoryLoadingMore(false);
    } else {
      historyCurrentPageRef.current = 1;
      setHistoryMessages([]);
      setHistoryHasMore(false);
      setHistoryLoadingMore(false);
    }

    setHistoryLoading(true);
    setHistoryReady(false);

    void (async () => {
      try {
        const nextHistoryMessages = await fetchHomeHistoryPage(
          resolvedConversationId,
          chat.flowId,
        );
        const normalizedHistoryMessages = isAssistant
          ? nextHistoryMessages.map((item) => ({
            ...item,
            content: tryExtractHistoryContent(item.content || ""),
          }))
          : nextHistoryMessages;
        const mergedHistoryMessages =
          cachedSnapshot && cachedSnapshot.flowId === chat.flowId
            ? replaceLatestHistoryPage(
              cachedSnapshot.messages,
              normalizedHistoryMessages,
            )
            : normalizedHistoryMessages;
        if (cancelled) return;
        historyCurrentPageRef.current = Math.max(
          1,
          cachedSnapshot?.loadedPages || 1,
        );
        setHistoryMessages(mergedHistoryMessages);
        setHistoryHasMore(
          normalizedHistoryMessages.length >= HISTORY_PAGE_SIZE ||
          historyCurrentPageRef.current > 1,
        );
        setHistoryLoadingMore(false);
        if (isAssistant && !assistantWaitingApproval) {
          setAgentAssistantConversationSnapshot({
            conversationId: resolvedConversationId,
            flowId: chat.flowId,
            assistantInfo: assistantInfoRef.current,
            messages: mergedHistoryMessages,
            loadedPages: historyCurrentPageRef.current,
          });
        }
      } finally {
        if (!cancelled) {
          setHistoryLoading(false);
          setHistoryReady(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [assistantWaitingApproval, chat.flowId, isAssistant, resolvedConversationId]);

  const handleUploadAttachment = async (draftId: string, file: File) => {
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

  const addAttachmentFiles = (files: File[] | FileList) => {
    const nextFiles = Array.from(files || []);
    if (!nextFiles.length) return;

    const validFiles = nextFiles.filter((file) => {
      if (!isSupportedHomeAttachmentFile(file)) {
        showToast({
          variant: "error",
          description: `Unsupported file format (${HOME_ATTACHMENT_EXTENSIONS.join(", ")}): ${file.name}`,
        });
        return false;
      }

      if (file.size > MAX_ATTACHMENT_SIZE) {
        showToast({
          variant: "error",
          description: `${file.name} 超过 100MB，暂不支持上传`,
        });
        return false;
      }
      return true;
    });

    if (!validFiles.length) return;

    const duplicateFiles = validFiles.filter((file) =>
      attachmentDraftsRef.current.some((item) => item.id === createDraftId(file)),
    );
    if (duplicateFiles.length) {
      showToast({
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
      void handleUploadAttachment(draft.id, draft.file);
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

    void handleUploadAttachment(draftId, target.file);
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

  const models = useMemo<HomeAssistantModel[]>(
    () => [
      {
        modelId: 1,
        modelName:
          chat.assistantInfo?.name ||
          chat.flowInfo?.name ||
          chat.flowChatData?.name ||
          "智能体",
        default: true,
      },
    ],
    [chat.assistantInfo?.name, chat.flowChatData?.name, chat.flowInfo?.name],
  );

  const guideQuestions = isAssistant ? chat.guideQuestions : flowChat.guideQuestions;

  const assistantMessages = useMemo(() => {
    if (!isAssistant) return [];

    const list = buildAssistantMessages(
      assistantChat.messages,
      assistantChat.hisMessages,
      keepGuideWord ? chat.guideWord : "",
    );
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
      assistantChat.activeChatId || "temp",
      assistantChat.thinkingText,
    );
    if (thinkingMessage && (deepThinkingEnabled || !hasVisiblePendingAssistantMessage)) {
      list.push(thinkingMessage)
    }

    return list;
  }, [
    assistantChat.activeChatId,
    assistantChat.hisMessages,
    assistantChat.messages,
    assistantChat.thinkingText,
    chat.guideWord,
    isAssistant,
    keepGuideWord,
  ]);

  const flowMessages = useMemo(() => {
    if (!isFlow) return [];

    const list = buildFlowMessages(flowChat.messages, flowChat.hisMessages);
    if (flowChat.thinking) {
      const thinkingText = flowChat.thinkingText?.trim();
      list.push({
        id: `thinking-${flowChat.activeChatId || flowChatId}`,
        role: "assistant",
        text: "",
        category: "thinking",
        files: [],
        thought: thinkingText,
        reasoning: thinkingText,
        isEnd: false,
        raw: {
          message: "",
          category: "thinking",
          end: false,
        } as ChatMessageType,
      });
    }
    return list;
  }, [
    flowChat.activeChatId,
    flowChat.hisMessages,
    flowChat.messages,
    flowChat.thinking,
    flowChat.thinkingText,
    flowChatId,
    isFlow,
  ]);

  const assistantLiveMessages = useMemo(
    () => assistantMessages.map((item) => toHomeMessage(item)),
    [assistantMessages],
  );

  const assistantDisplayMessages = useMemo(() => {
    const seen = new Set<string>();
    return [...historyMessages, ...assistantLiveMessages].filter((item) => {
      const key = buildMessageMergeKey(item);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [assistantLiveMessages, historyMessages]);

  const flowHistoryMessages = useMemo(
    () => historyMessages.map((item) => toStandardHistoryMessage(item)),
    [historyMessages],
  );

  const flowDisplayMessages = useMemo(() => {
    const seen = new Set<string>();

    return [...flowHistoryMessages, ...flowMessages].filter((item) => {
      const key = [
        item.id,
        item.raw?.message_id ?? "",
        item.role,
        item.category,
        item.createdAt ?? "",
        item.text,
      ].join("|");

      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [flowHistoryMessages, flowMessages]);

  useEffect(() => {
    displayMessagesRef.current = assistantDisplayMessages;
  }, [assistantDisplayMessages]);

  const cacheCurrentAssistantConversation = () => {
    if (!isAssistant || assistantWaitingApproval) return;

    const nextConversationId = resolvedConversationIdRef.current;
    if (!nextConversationId) return;

    setAgentAssistantConversationSnapshot({
      conversationId: nextConversationId,
      flowId: chat.flowId,
      assistantInfo: assistantInfoRef.current,
      messages: displayMessagesRef.current,
      loadedPages: historyCurrentPageRef.current,
    });
  };

  useEffect(() => {
    return () => {
      cacheCurrentAssistantConversation();
    };
  }, [assistantWaitingApproval, chat.flowId, initialConversationId, isAssistant]);

  const hasRealConversationMessages = (
    isAssistant ? assistantDisplayMessages : flowDisplayMessages
  ).some((item) => item.category !== "guide");

  const currentTitle =
    chat.assistantInfo?.name ||
    chat.flowInfo?.name ||
    chat.flowChatData?.name ||
    "智能体对话";
  const currentGuideWord: string = chat.assistantInfo?.guideWord || chat.flowInfo?.guideWord || "";
  const assistantPrivacy = Number(
    ((chat.assistantInfo as { privacy?: number } | null)?.privacy || 1),
  );
  const headerMetaText = isAssistant && chat.assistantInfo
    ? `${assistantPrivacy === 2 ? "私有" : "公开"} · ${assistantStatus === 2 ? "已上线" :
      assistantWaitingApproval ? "待审核" : "已下线"
    }`
    : "";
  // 只有移动端创建且创建人是当前登录用户时，才展示编辑/上下线/删除这类管理动作。
  const canManageAssistantActions =
    isAssistant &&
    Boolean(chat.assistantInfo) &&
    isAssistantMobileCreated &&
    String(chat.assistantInfo?.creatorId || "") === String(userInfo?.id || "");
  const handleAssistantStatusChange = (nextStatus: number) => {
    setAssistantStatus(nextStatus);
    // 下线后断开当前助手会话 websocket，避免页面继续收到流式消息。
    if (nextStatus !== 2 && isAssistant) {
      assistantChat.disconnectWs();
    }
  };
  const isGenerating = isAssistant
    ? assistantChat.stop.show
    : flowChat.stop.show || flowChat.thinking;
  const inputDisabled = isAssistant
    ? assistantChat.inputLock.locked
    : flowChat.inputLock.locked;
  const uploadedAttachments = attachmentDrafts.filter(
    (item) => item.uploadStatus === "uploaded",
  );
  const canSend = Boolean(
    !isGenerating &&
    !inputDisabled &&
    !uploadingAttachments &&
    (inputValue.trim() || uploadedAttachments.length > 0),
  );
  const showNewConversationAction = Boolean(
    resolvedConversationId || (isFlow && flowChat.showNewChatBtn),
  );
  const isFreshConversation =
    !resolvedConversationId && !historyLoading && !hasRealConversationMessages;
  const lastFlowGuideWordIndex = useMemo(() => {
    if (!isFlow) return -1;
    return flowDisplayMessages.reduce(
      (lastIndex, message, index) =>
        message.category === "guide_word" ? index : lastIndex,
      -1,
    );
  }, [flowDisplayMessages, isFlow]);
  const shouldShowFlowGuideQuestions =
    isFlow && guideQuestions.length > 0 && !flowChat.errorMessage;
  const shouldShowPendingFlowGuideQuestions =
    shouldShowFlowGuideQuestions && !selectedGuideQuestion;
  const {
    handleScroll,
    messageListRef,
  } = useChatAutoScroll({
    isGenerating,
    resetDep: resolvedConversationId,
    messageDeps: [
      assistantDisplayMessages,
      flowDisplayMessages,
      historyLoading,
      isGenerating,
      // 首屏进入后，助手详情会异步补齐顶部信息和输入区能力按钮，
      // 这会把消息容器高度再压缩一次，需要继续按 home 的自动滚动逻辑补到底部。
      assistantAvatarForRender,
      currentTitle,
      headerMetaText,
      assistantInputCapabilities.join("|"),
    ],
  });

  // updateScrollToBottomVisibility: 根据当前滚动位置更新“滚到底部”按钮显示状态。
  const updateScrollToBottomVisibility = (container?: HTMLDivElement | null) => {
    const target = container ?? messageListRef.current;
    if (!target) {
      setShowScrollToBottom(false);
      return;
    }
    setShowScrollToBottom(
      target.scrollHeight - target.clientHeight - target.scrollTop > 48,
    );
  };

  // scrollToBottom: 点击按钮后平滑滚动到底部，不改现有自动滚动逻辑。
  const scrollToBottom = (behavior: ScrollBehavior = "smooth") => {
    const container = messageListRef.current;
    if (!container) return;

    if (typeof container.scrollTo === "function") {
      container.scrollTo({ top: container.scrollHeight, behavior });
    } else {
      container.scrollTop = container.scrollHeight;
    }

    requestAnimationFrame(() => {
      updateScrollToBottomVisibility(messageListRef.current);
    });
  };

  useEffect(() => {
    requestAnimationFrame(() => {
      updateScrollToBottomVisibility(messageListRef.current);
    });
  }, [
    assistantAvatarForRender,
    assistantDisplayMessages,
    assistantInputCapabilities,
    currentTitle,
    flowDisplayMessages,
    headerMetaText,
    historyLoading,
    historyLoadingMore,
    isGenerating,
    resolvedConversationId,
  ]);

  useEffect(() => {
    setSelectedGuideQuestion("");
  }, [guideQuestions]);

  useEffect(() => {
    const pendingRestore = restoreScrollAfterPrependRef.current;
    const container = messageListRef.current;
    if (!pendingRestore || !container || historyLoadingMore) return;

    requestAnimationFrame(() => {
      const containerRect = container.getBoundingClientRect();
      const anchorElement = container.querySelector<HTMLElement>(
        `[data-chat-message-id="${CSS.escape(pendingRestore.messageId)}"]`,
      );

      if (anchorElement) {
        const anchorRect = anchorElement.getBoundingClientRect();
        container.scrollTop +=
          anchorRect.top - containerRect.top - pendingRestore.topOffset;
      } else {
        container.scrollTop =
          pendingRestore.scrollTop +
          (container.scrollHeight - pendingRestore.scrollHeight);
      }

      restoreScrollAfterPrependRef.current = null;
    });
  }, [historyLoadingMore, historyMessages, messageListRef]);

  const loadOlderHistoryMessages = async () => {
    if (
      !isAssistant ||
      !resolvedConversationId ||
      historyLoading ||
      historyLoadingMore ||
      isGenerating ||
      !historyHasMore
    ) {
      return;
    }

    const nextPage = historyCurrentPageRef.current + 1;
    setHistoryLoadingMore(true);

    try {
      const olderMessages = await fetchHomeHistoryPage(
        resolvedConversationId,
        chat.flowId,
        { current: nextPage },
      );

      if (resolvedConversationIdRef.current !== resolvedConversationId) {
        return;
      }

      historyCurrentPageRef.current = nextPage;
      setHistoryHasMore(olderMessages.length >= HISTORY_PAGE_SIZE);
      if (!olderMessages.length) {
        return;
      }

      const normalizedOlderMessages = olderMessages.map((item) => ({
        ...item,
        content: tryExtractHistoryContent(item.content || ""),
      }));
      const mergedHistoryMessages = prependUniqueHistoryMessages(
        historyMessages,
        normalizedOlderMessages,
      );
      setHistoryMessages(mergedHistoryMessages);
      if (!assistantWaitingApproval) {
        setAgentAssistantConversationSnapshot({
          conversationId: resolvedConversationId,
          flowId: chat.flowId,
          assistantInfo: assistantInfoRef.current,
          messages: mergedHistoryMessages,
          loadedPages: nextPage,
        });
      }
    } finally {
      if (resolvedConversationIdRef.current === resolvedConversationId) {
        setHistoryLoadingMore(false);
      }
    }
  };

  const handleMessageListScroll = (
    event: Parameters<typeof handleScroll>[0],
  ) => {
    handleScroll(event);
    updateScrollToBottomVisibility(event.currentTarget);

    if (
      !isAssistant ||
      historyLoading ||
      historyLoadingMore ||
      isGenerating ||
      !historyHasMore
    ) {
      return;
    }

    const container = event.currentTarget;
    if (container.scrollTop > 32) {
      return;
    }

    const containerTop = container.getBoundingClientRect().top;
    const messageElements = Array.from(
      container.querySelectorAll<HTMLElement>("[data-chat-message-id]"),
    );
    const anchorElement =
      messageElements.find((item) => {
        const rect = item.getBoundingClientRect();
        return rect.bottom > containerTop;
      }) || messageElements[0];

    restoreScrollAfterPrependRef.current = {
      messageId:
        anchorElement?.dataset.chatMessageId ||
        assistantDisplayMessages[0]?.id ||
        "",
      topOffset: anchorElement
        ? anchorElement.getBoundingClientRect().top - containerTop
        : 0,
      scrollHeight: container.scrollHeight,
      scrollTop: container.scrollTop,
    };
    void loadOlderHistoryMessages();
  };

  const buildAttachmentPayloads = (attachments: HomeAttachmentPreview[]) =>
    attachments
      .map((item) => {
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
        };
      })
      .filter((item): item is Record<string, unknown> => Boolean(item));

  async function runSendMessage(
    overrideText?: string,
    overrideAttachments?: HomeAttachmentPreview[],
  ) {
    const text = typeof overrideText === "string" ? overrideText : inputValue;
    const attachments =
      overrideAttachments ??
      attachmentDraftsRef.current.filter((item) => item.uploadStatus === "uploaded");
    if (!text.trim() && !attachments.length) return;

    try {
      if (isAssistant) {
        await assistantChat.sendMessage(
          text,
          normalizeAssistantSendOptions(
            searchEnabled,
            deepThinkingEnabled,
            assistantInputCapabilities,
          ),
          buildAttachmentPayloads(attachments),
        );
      } else {
        const filePayloads = buildAttachmentPayloads(attachments);
        // console.log('attachments',attachments)
        // console.log('filePayloads',filePayloads)
        await flowChat.sendMessage(
          text,
          filePayloads
            .map((item) => item.filepath as string || "")
            .filter((item) => Boolean(item)),
          attachments.map((item) => item.name),
          filePayloads,
        );
      }

      if (!overrideAttachments) {
        setInputValue("");
        clearAttachmentDrafts();
      }
    } catch {
      showToast({
        variant: "error",
        description: "发送失败，请稍后重试",
      });
    }
  }

  const stopGenerating = () => {
    if (isAssistant) {
      assistantStoppedRef.current = true;
      assistantChat.stopRun();
      return;
    }
    flowChat.stopRun();
  };

  const toggleConversationCollect = async (
    nextAction = !conversationCollected,
  ) => {
    if (!isAssistant || !resolvedConversationId) {
      showToast({
        variant: "error",
        description: "当前会话还不能收藏",
      });
      return false;
    }

    const success = await collectHomeConversation(resolvedConversationId, nextAction);
    if (!success) {
      showToast({
        variant: "error",
        description: nextAction ? "收藏失败，请稍后重试" : "取消收藏失败，请稍后重试",
      });
      return false;
    }

    setConversationCollected(nextAction);
    return true;
  };

  const toggleCurrentAgentCollect = async (nextAction = !agentCollected) => {
    if (!chat.flowId) {
      showToast({
        variant: "error",
        description: "当前智能体还不能收藏",
      });
      return false;
    }

    const success = await toggleAgentCollect(
      chat.flowId,
      chat.flowType,
      nextAction,
      agentCollected,
    );
    if (!success) {
      showToast({
        variant: "error",
        description: nextAction ? "收藏失败，请稍后重试" : "取消收藏失败，请稍后重试",
      });
      return false;
    }

    setAgentCollected(nextAction);
    return true;
  };

  const toggleCollect = async (nextAction = !currentCollected) => {
    // 助手已有会话 ID 时继续收藏会话；其余场景统一收藏当前智能体。
    if (collectMode === "conversation") {
      return toggleConversationCollect(nextAction);
    }

    return toggleCurrentAgentCollect(nextAction);
  };

  const createShare = async (messageIds: number[]) => {
    if (!resolvedConversationId) {
      showToast({
        variant: "error",
        description: "当前会话还不能分享",
      });
      return null;
    }

    const shareResult = await shareHomeConversation(resolvedConversationId, messageIds);
    if (!shareResult) {
      showToast({
        variant: "error",
        description: "分享失败，请稍后重试",
      });
      return null;
    }

    showToast({
      variant: "success",
      description: "分享链接已生成",
    });
    return shareResult;
  };

  const handleShareMessage = (messageId: number | string | null | undefined) => {
    if (!isAssistant || !resolvedConversationId) {
      return;
    }

    const normalizedMessageId =
      typeof messageId === "number" ? messageId : Number(messageId);
    if (!Number.isFinite(normalizedMessageId)) {
      return;
    }

    // 对齐 home：消息级分享时默认勾选当前消息，并滚动到当前消息。
    setShareDefaultSelectedIds([normalizedMessageId]);
    setShareFocusMessageId(normalizedMessageId);
    setShareOpen(true);
  };

  const handleNewConversation = () => {
    cacheCurrentAssistantConversation();
    clearAttachmentDrafts();
    setInputValue("");
    setHistoryMessages([]);
    setHistoryLoading(false);
    setHistoryReady(true);
    setResolvedConversationId(null);
    createdConversationIdRef.current = null;
    setKeepGuideWord(isAssistant);

    if (isAssistant) {
      assistantChat.resetChat();
      assistantChat.resetChatId();
    } else {
      flowChat.resetChat();
      setFlowChatId(getMobileChatId());
    }

    navigate(getAgentConversationPath(chat.flowId, chat.flowType), { replace: true });
  };

  const regenerateMessage = (messageId: string) => {
    const targetIndex = assistantDisplayMessages.findIndex((item) => item.id === messageId);
    if (targetIndex < 0) return;

    const promptMessage = [...assistantDisplayMessages.slice(0, targetIndex)]
      .reverse()
      .find(
        (item) =>
          item.role === "user" &&
          (Boolean(item.content.trim()) || Boolean(item.attachments?.length)),
      );

    if (!promptMessage) {
      showToast({
        variant: "warning",
        description: "没有找到可重新发送的提问内容",
      });
      return;
    }

    void runSendMessage(promptMessage.content, promptMessage.attachments || []);
  };

  const renderQuideQuestions = (className = "mt-10") =>
    guideQuestions.length ? (
      <div className={`${className} w-full text-left`}>
        <div className="mb-3 text-sm font-[500] text-foreground">你可以试试</div>
        <div className="space-y-2">
          {guideQuestions.map((question, index) => (
            <button
              className="flex shrink-0 items-center gap-3 rounded-lg border p-2 text-left transition-all"
              key={`${question}-${index}`}
              onClick={() => {
                setSelectedGuideQuestion(question);
                if (isGenerating || historyLoading) {
                  setInputValue(question);
                  return;
                }
                void runSendMessage(question, []);
              }}
              type="button"
            >
              <span className="inline-flex items-center justify-center">
                <SvgIcon className="size-4" name="recomment-question" />
              </span>
              <span className="line-clamp-1 text-sm text-foreground">
                {question}
              </span>
            </button>
          ))}
        </div>
      </div>
    ) : null;

  if (chat.loading) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <Loading className="!bg-transparent !backdrop-blur-0" loading />
      </div>
    );
  }

  if (chat.error) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center px-4 text-sm text-muted-foreground">
        {chat.error}
        出错啦
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-x-hidden bg-[linear-gradient(180deg,#F8FAFF_0%,#FFFFFF_48%,#F8FAFF_100%)]">
      <header className="shrink-0 px-3 pb-2 pt-3">
        <div className="flex items-center gap-2">
          <div className="flex justify-start">
            <button
              aria-label="back"
              className="inline-flex items-center justify-center rounded-full text-foreground"
              onClick={() => {
                if (window.history.state && window.history.state.idx > 0) {
                  navigate(-1);
                } else {
                  navigate(defaultEntryPath);
                }
              }}
              type="button"
            >
              {/* <ArrowLeft className="size-5" /> */}
              <ChevronLeft className="size-6" />
            </button>
          </div>

          <div className="flex-1 flex min-w-0 items-center gap-3 overflow-hidden px-1">
            <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#EEF3FF]">
              {assistantAvatarForRender ? (
                <img
                  alt="agent-avatar"
                  className="size-full object-cover"
                  src={assistantAvatarForRender}
                />
              ) : (
                <span className="text-base font-semibold text-[#4F5FFF]">
                  {currentTitle.slice(0, 1)}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-text-primary">
                {currentTitle}
              </h1>
              <p className="truncate text-xs text-text-regular">
                {headerMetaText || "AI 生成内容仅供参考"}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">

            {/* 待审核状态不展示右上角三个点，避免暴露不需要的菜单操作。工作流也需展示 */}
            {/* isAssistant && chat.assistantInfo && */ !assistantWaitingApproval ? (
              <MoreActions
                flowId={chat.flowId}
                flowType={chat.flowType}
                canManageActions={canManageAssistantActions}
                collected={currentCollected}
                isInWorkStation={Boolean(isFlow ? chat.flowInfo?.isInWorkStation : chat.assistantInfo?.isInWorkStation)}
                isMobileCreated={isAssistantMobileCreated && isAssistant}
                onCollectSubmit={async (nextAction) => {
                  return toggleCollect(nextAction);
                }}
                onStatusChange={handleAssistantStatusChange}
                showCollect={isAssistant || isFlow}
                status={assistantStatus}
                title={currentTitle}
              />
            ) : null}
          </div>
        </div>
      </header>

      <div
        className={cn(
          "my-3 min-h-0 flex-1 overflow-y-auto px-4",
          isFreshConversation ? "my-4" : "my-3",
        )}
        onScroll={handleMessageListScroll}
        ref={messageListRef}
        style={{ overflowAnchor: "none" }}
      >
        <div className="flex flex-col h-full gap-3">
          {historyLoading &&
            !(isAssistant ? assistantDisplayMessages : flowDisplayMessages).length ? (
            <div className="flex flex-1 h-full items-center justify-center">
              <Loading className="!bg-transparent !backdrop-blur-0" loading />
            </div>
          ) : hasRealConversationMessages ? (
            <>
              {isAssistant && historyLoadingMore ? (
                <div className="flex items-center justify-center py-2 text-xs text-text-secondary">
                  加载中...
                </div>
              ) : null}

              {isAssistant
                ? assistantDisplayMessages.map((message) => (
                  <MessageRow
                    readonly={message.category === 'guide'}
                    assistantAvatarUrl={assistantAvatarForRender || 'blob:'} //blob占位宽度
                    key={message.id}
                    message={message}
                    onPreviewAttachment={(attachment) => {
                      setPreviewAttachment(attachment);
                    }}
                    onRegenerate={regenerateMessage}
                    onReadAloudToggle={readAloud.toggleReadAloud}
                    onShare={handleShareMessage}
                    readAloudEnabled={readAloud.isSupported}
                    readAloudState={
                      readAloud.activeMessageId === message.id
                        ? readAloud.status
                        : "idle"
                    }
                    userFallback="我"
                  />
                ))
                : (
                  <>
                    {shouldShowPendingFlowGuideQuestions && lastFlowGuideWordIndex === -1
                      ? renderQuideQuestions("mt-0")
                      : null}
                    {flowDisplayMessages.map((message, index) => [
                      <WorkflowMessageItem
                        assistantAvatarUrl={assistantAvatarForRender}
                        key={message.id}
                        message={message}
                        onPreviewAttachment={(attachment) => {
                          setPreviewAttachment(attachment);
                        }}
                        onReadAloudToggle={readAloud.toggleReadAloud}
                        readAloudEnabled={readAloud.isSupported}
                        readAloudState={
                          readAloud.activeMessageId === message.id
                            ? readAloud.status
                            : "idle"
                        }
                        userFallback="我"
                      />,
                      shouldShowPendingFlowGuideQuestions && lastFlowGuideWordIndex === index
                        ? <div key={`${message.id}-guide`}>{renderQuideQuestions("mt-0")}</div>
                        : null,
                    ])}
                  </>
                )}

              {flowChat.errorMessage ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 text-center">
                  {flowChat.errorMessage}
                </div>
              ) : null}
            </>
          ) : (
            // 新对话的页面
            (isAssistant/*  || isFlow */) && <div className="flex h-full flex-col items-center justify-start px-4 pb-8 pt-10 text-center">
              <div className="flex w-[106px] items-center  justify-center">
                {assistantAvatarForRender ? (
                  <img
                    alt="agent-avatar"
                    className="w-20 h-20 object-cover rounded-md"
                    src={assistantAvatarForRender}
                  />
                ) : null}
              </div>
              {/* <h2 className="mt-3 text-[20px] font-[600]">{currentTitle}</h2> */}
              {/* <h2 className="mt-3 text-sm font-[400] text-text-regular">
                {currentDescription || "和智能体开始一段新的对话"}
              </h2> */}

              {currentGuideWord && <h2 className="mt-3 text-base font-[400] text-left">
                {currentGuideWord || ""}
              </h2>}

              {renderQuideQuestions()}
            </div>
          )}
        </div>
      </div>


      {isFlow ? <FlowInputFormPanel form={flowChat.inputForm} /> : null}
      {showNewConversationAction ? (
        <div className="px-4 flex justify-center">
          <CreateChatButton
            className="px-3 py-1"
            onClick={handleNewConversation}
            content="全新对话"
          />
        </div>
      ) : null}
      <div className="shrink-0 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2 relative">
        {/* {JSON.stringify(assistantInputCapabilities)} */}

        <ScrollToBottomButton
          ariaLabel={t("common.scrollToBottom")}
          className={cn(
            "top-[-78px] left-1/2",
            !resolvedConversationId && "top-[-32px]"
          )}
          onClick={() => {
            scrollToBottom("smooth");
          }}
          visible={showScrollToBottom}
        />
        <InputContainer
          disabled={isFlow ? inputDisabled : false}
          addAttachmentFiles={addAttachmentFiles}
          interactionConfig={
            isAssistant
              ? assistantInputCapabilities
              : ['fileUpload', 'voiceInput',]
          }
          attachmentDrafts={attachmentDrafts}
          canSend={canSend}
          clearAttachmentDrafts={clearAttachmentDrafts}
          deepThinkingEnabled={deepThinkingEnabled}
          inputValue={inputValue}
          knowledgeEnabled={false}
          models={models}
          placeholder={
            isAssistant ? assistantChat.placeholder : flowChat.placeholder
          }
          highlightKey={isFlow ? flowChat.inputReadyHighlightKey : undefined}
          removeAttachmentDraft={removeAttachmentDraft}
          retryAttachmentDraft={retryAttachmentDraft}
          searchEnabled={searchEnabled}
          selectedModelId={selectedModelId}
          sending={isGenerating}
          showStop={
            isAssistant ? assistantChat.stop.show : flowChat.stop.show
          }
          stopDisabled={
            isAssistant
              ? assistantChat.stop.disable
              : flowChat.stop.disable
          }
          sendMessage={() => {
            void runSendMessage();
          }}
          setDeepThinkingEnabled={(value) => {
            if (!isAssistant) return;
            setDeepThinkingEnabled(value);
          }}
          setInputValue={setInputValue}
          setKnowledgeEnabled={() => { }}
          setSearchEnabled={(value) => {
            if (!isAssistant) return;
            setSearchEnabled(value);
          }}
          setSelectedModelId={setSelectedModelId}
          stopGenerating={stopGenerating}
          uploadingAttachments={uploadingAttachments}
        />
      </div>

      <PreviewAttachmentModal
        attachment={previewAttachment}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewAttachment(null);
          }
        }}
        open={Boolean(previewAttachment)}
      />
      {isAssistant ? (
        <ChatShare
          conversationId={resolvedConversationId}
          conversationTitle={currentTitle}
          defaultSelectedIds={shareDefaultSelectedIds}
          flowId={chat.flowId}
          focusMessageId={shareFocusMessageId}
          onOpenChange={(open) => {
            setShareOpen(open);
            if (!open) {
              setShareDefaultSelectedIds([]);
              setShareFocusMessageId(null);
            }
          }}
          onSubmit={createShare}
          open={shareOpen}
        />
      ) : null}
    </div>
  )
}
