import { fetchEventSource } from "@microsoft/fetch-event-source";
import appConfig from "@/config/app";
import { getApiBaseURL, getClientH5AppDomain } from "@/lib/base-url";
import { getToken } from "@/lib/token";
import {
  configGetAiPortalGet,
  currentSysUserCurrentUserGet,
  mobileApiPortalAgentSquareCollectPost,
  mobileApiPortalAgentSquareDetailGet,
  mobileApiPortalChatAgentUsageHistoryGet,
  mobileApiPortalChatAsrPost,
  mobileApiPortalChatCommentPost,
  mobileApiPortalChatConversationDeletePost,
  mobileApiPortalChatConversationRenamePost,
  mobileApiPortalChatConversationSharePost,
  mobileApiPortalChatFilesPost,
  mobileApiPortalChatHistoryGet,
  mobileApiPortalChatInfoGet,
  mobileApiPortalChatLikedPost,
  mobileApiPortalChatListGet,
  mobileApiPortalUserCenterCollectPost,

  mobileApiPortalChatGenTitlePost,
  mobileApiPortalChatGetAssistantModelsGet,
} from "@/servers";
import type {
  AIPortalConfig,
  APIChatCompletion,
} from "@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas";
import type {
  HomeAttachmentPreview,
  HomeAssistantModel,
  HomeConversation,
  HomeCurrentUser,
  HomeMessage,
  HomePortalConfig,
  HomeStreamMessage,
  HomeStreamResult,
  HomeUploadedFile,
} from "../types";
/**历史记录分页大小 */
export const HISTORY_PAGE_SIZE = 30;
const HOME_CHAT_COMPLETION_PATH =
  "/atai-agent-platform/mobile-api/portal/v1/chat/chat/completions";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const pickString = (value: unknown, keys: string[]) => {
  if (!isRecord(value)) return undefined;

  for (const key of keys) {
    const target = value[key];
    if (typeof target === "string" && target.trim()) {
      return target.trim();
    }
  }

  return undefined;
};

const pickNumber = (value: unknown, keys: string[]) => {
  if (!isRecord(value)) return undefined;

  for (const key of keys) {
    const target = value[key];
    if (typeof target === "number" && Number.isFinite(target)) {
      return target;
    }
    if (typeof target === "string" && target.trim()) {
      const parsed = Number(target);
      if (Number.isFinite(parsed)) return parsed;
    }
  }

  return undefined;
};

const pickBoolean = (value: unknown, keys: string[]) => {
  if (!isRecord(value)) return undefined;

  for (const key of keys) {
    const target = value[key];
    if (typeof target === "boolean") return target;
  }

  return undefined;
};

const pickExtra = (value: Record<string, unknown>) => {
  const extra = value.extra;
  if (typeof extra === "string") return extra;
  if (isRecord(extra)) return extra;
  return undefined;
};

const tryParseJson = (value: string): unknown => {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const normalizeToArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = tryParseJson(value);
    return Array.isArray(parsed) ? parsed : [];
  }
  return [];
};

type HomeWebSearchItem = {
  title: string;
  url: string;
  snippet?: string;
  thumbnail?: string;
  site_name?: string;
};

const SEARCH_RESULT_KEYS = [
  "search_result",
  "searchResult",
  "search_results",
  "searchResults",
] as const;

const normalizeWebSearchItem = (value: unknown): HomeWebSearchItem | null => {
  if (!isRecord(value)) return null;

  const title = pickString(value, ["title", "name"]);
  const url = pickString(value, ["url", "link"]);
  if (!title && !url) return null;

  const snippet = pickString(value, ["snippet", "summary", "content", "desc"]);
  const thumbnail = pickString(value, ["thumbnail", "thumb", "image"]);
  const siteName = pickString(value, ["site_name", "siteName", "source"]);

  return {
    title: title || url || "",
    url: url || "",
    ...(snippet ? { snippet } : {}),
    ...(thumbnail ? { thumbnail } : {}),
    ...(siteName ? { site_name: siteName } : {}),
  };
};

const dedupeWebSearchItems = (list: HomeWebSearchItem[]): HomeWebSearchItem[] => {
  if (!list.length) return [];

  const seen = new Set<string>();
  const result: HomeWebSearchItem[] = [];
  for (const item of list) {
    const key = `${item.url}::${item.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }

  return result;
};

const parseWebSearchItems = (value: unknown): HomeWebSearchItem[] =>
  dedupeWebSearchItems(
    normalizeToArray(value)
      .map(normalizeWebSearchItem)
      .filter((item): item is HomeWebSearchItem => Boolean(item)),
  );

const mergeWebSearchItems = (...lists: HomeWebSearchItem[][]): HomeWebSearchItem[] =>
  dedupeWebSearchItems(lists.flat());

const extractWebSearchItems = (value: unknown): HomeWebSearchItem[] => {
  if (!isRecord(value)) return [];

  const result: HomeWebSearchItem[] = [];
  for (const key of SEARCH_RESULT_KEYS) {
    result.push(...parseWebSearchItems(value[key]));
  }

  return dedupeWebSearchItems(result);
};

const appendWebSearchMarkdownContent = (
  content: string,
  webSearchItems: HomeWebSearchItem[],
) => {
  const normalizedItems = dedupeWebSearchItems(webSearchItems);
  if (!normalizedItems.length) return content;
  if ((content || "").includes(":::web")) return content;

  const webBlock = `:::web\n${JSON.stringify(normalizedItems)}\n:::`;
  const base = content.trim();
  return base ? `${base}\n\n${webBlock}` : webBlock;
};

const parseAttachmentList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = tryParseJson(value);
    return Array.isArray(parsed) ? parsed : [];
  }
  return [];
};

const parseAttachmentItem = (
  value: unknown,
  fallbackName?: string
): HomeAttachmentPreview | null => {
  if (typeof value === "string" && value.trim()) {
    return {
      id: value,
      name: fallbackName || value,
      path: value,
      url: value,
    };
  }

  if (!isRecord(value)) return null;

  const name =
    pickString(value, ["name", "file_name", "filename", "fileName", "title"]) ||
    fallbackName;
  const path = pickString(value, [
    "path",
    "filepath",
    "file_path",
    "filePath",
    "file_url",
    "fileUrl",
    "url",
  ]);
  const id = pickString(value, ["id", "file_id", "fileId"]) || path || name;
  if (!id) return null;

  return {
    id,
    name: name || id,
    size: pickNumber(value, ["size", "file_size"]),
    type: pickString(value, ["type", "mime_type", "mimeType"]),
    path,
    url: pickString(value, ["url", "file_url", "fileUrl"]) || path,
  };
};

const parseMessageAttachments = (value: unknown): HomeAttachmentPreview[] => {
  if (!isRecord(value)) return [];

  const files = parseAttachmentList(value.files);
  if (files.length) {
    return files
      .map((item, index) => parseAttachmentItem(item, `file-${index + 1}`))
      .filter((item): item is HomeAttachmentPreview => Boolean(item));
  }

  const messageObj = isRecord(value.message) ? value.message : null;
  const messageFiles = parseAttachmentList(messageObj?.files);
  if (messageFiles.length) {
    return messageFiles
      .map((item, index) => parseAttachmentItem(item, `file-${index + 1}`))
      .filter((item): item is HomeAttachmentPreview => Boolean(item));
  }

  const directPath = pickString(value, [
    "path",
    "filepath",
    "file_path",
    "filePath",
    "file_url",
    "fileUrl",
    "url",
  ]);
  if (directPath) {
    const attachment =
      parseAttachmentItem(value, directPath.split("/").pop()) || {
        id: directPath,
        name: directPath.split("/").pop() || directPath,
        path: directPath,
        url: directPath,
      };
    return [attachment];
  }

  if (messageObj) {
    const messagePath = pickString(messageObj, [
      "path",
      "filepath",
      "file_path",
      "filePath",
      "file_url",
      "fileUrl",
      "url",
    ]);
    if (messagePath) {
      const attachment =
        parseAttachmentItem(messageObj, messagePath.split("/").pop()) || {
          id: messagePath,
          name: messagePath.split("/").pop() || messagePath,
          path: messagePath,
          url: messagePath,
        };
      return [attachment];
    }
  }

  return [];
};

const buildThinkingMarkdownContent = (answer: string, reasoning: string) => {
  if (!reasoning.trim()) return answer;
  return answer
    ? `:::thinking\n${reasoning}\n:::\n${answer}`
    : `:::thinking\n${reasoning}\n:::`;
};

type ParsedStructuredMessageContent = {
  answerText: string;
  reasoningText: string;
  webSearchItems: HomeWebSearchItem[];
};

const parseStructuredMessageContent = (
  value: unknown,
): ParsedStructuredMessageContent => {
  const list = normalizeToArray(value);
  if (!list.length) {
    return {
      answerText: "",
      reasoningText: "",
      webSearchItems: [],
    };
  }

  const answerChunks: string[] = [];
  const reasoningChunks: string[] = [];
  const webSearchItems: HomeWebSearchItem[] = [];

  for (const item of list) {
    if (!isRecord(item)) continue;
    const itemType = pickString(item, ["type", "category"])?.toLowerCase();
    const itemWebSearchItems = extractWebSearchItems(item);
    if (itemWebSearchItems.length) {
      webSearchItems.push(...itemWebSearchItems);
    }

    if (itemType === "search_result") {
      if (!itemWebSearchItems.length) {
        const directItem = normalizeWebSearchItem(item);
        if (directItem) {
          webSearchItems.push(directItem);
        }
      }
      continue;
    }

    const thinkText = pickString(item, ["think"]);
    const text = pickString(item, ["text", "message", "content"]);
    const chunk = thinkText || text;
    if (!chunk) continue;

    if (itemType === "think" || thinkText) {
      reasoningChunks.push(chunk);
      continue;
    }

    answerChunks.push(chunk);
  }

  return {
    answerText: answerChunks.join(""),
    reasoningText: reasoningChunks.join(""),
    webSearchItems: dedupeWebSearchItems(webSearchItems),
  };
};

const parseMessageContent = (value: unknown) => {
  if (!isRecord(value)) return "";

  const rootWebSearchItems = extractWebSearchItems(value);
  const direct = pickString(value, ["text", "content", "message", "msg", "output", "answer"]);
  if (direct) {
    return appendWebSearchMarkdownContent(direct, rootWebSearchItems);
  }

  const message = value.message;
  if (typeof message === "string") {
    return appendWebSearchMarkdownContent(message, rootWebSearchItems);
  }

  if (isRecord(message)) {
    const messageWebSearchItems = mergeWebSearchItems(
      rootWebSearchItems,
      extractWebSearchItems(message),
    );
    const structured = parseStructuredMessageContent(message.content);
    if (
      structured.answerText ||
      structured.reasoningText ||
      structured.webSearchItems.length
    ) {
      const mergedWebSearchItems = mergeWebSearchItems(
        structured.webSearchItems,
        messageWebSearchItems,
      );
      return appendWebSearchMarkdownContent(
        buildThinkingMarkdownContent(
          structured.answerText,
          structured.reasoningText,
        ),
        mergedWebSearchItems,
      );
    }

    const messageText =
      pickString(message, ["text", "content", "msg", "output", "answer"]) || "";
    if (messageText || messageWebSearchItems.length) {
      return appendWebSearchMarkdownContent(messageText, messageWebSearchItems);
    }
  }

  const structured = parseStructuredMessageContent(value.content);
  if (
    structured.answerText ||
    structured.reasoningText ||
    structured.webSearchItems.length ||
    rootWebSearchItems.length
  ) {
    return appendWebSearchMarkdownContent(
      buildThinkingMarkdownContent(
        structured.answerText,
        structured.reasoningText,
      ),
      mergeWebSearchItems(structured.webSearchItems, rootWebSearchItems),
    );
  }

  if (rootWebSearchItems.length) {
    return appendWebSearchMarkdownContent("", rootWebSearchItems);
  }

  return "";
};

const parseMessageRole = (value: unknown | any): "user" | "assistant" | "system" => {
  const isBot = pickBoolean(value, ["isBot", "is_bot"]);
  if (isBot === true && value.type === 'human' && value.category === 'question') {
    return "user"; //处理工作流的用户
  }
  if (isBot === true) return "assistant";
  if (isBot === false) return "user";

  const sender = pickString(value, ["sender"])?.toLowerCase();
  if (sender === "user") return "user";
  if (sender === "system") return "system";
  return "assistant";
};

const parseHomeConversation = (value: unknown): HomeConversation | null => {
  const conversationId = pickString(value, [
    "conversationId",
    "conversation_id",
    "chatId",
    "chat_id",
  ]);
  if (!conversationId) return null;

  return {
    conversationId,
    title:
      pickString(value, ["title", "flowName", "flow_name", "name"]) || conversationId,
    flowId: pickNumber(value, ["flowId", "flow_id"]) ?? 0,
    flowLogo: pickString(value, ["flowLogo", "flow_logo"]),
    flowType: pickNumber(value, ["flowType", "flow_type"]),
    createTime: pickString(value, ["createTime", "create_time", "created_time"]),
    updateTime: pickString(value, ["updateTime", "update_time", "updated_time"]),
    isCollect: pickBoolean(value, ["isCollect", "is_collect"]) ?? false,
  };
};
/**解析消息 */
export const parseHomeMessage = (value: unknown): HomeMessage | null => {
  if (!isRecord(value)) return null;

  const rawId =
    pickNumber(value, ["id", "messageId", "message_id"]) ??
    pickString(value, ["id", "messageId", "message_id"]) ??
    null;
  const content = parseMessageContent(value);
  const messageObj = isRecord(value.message) ? value.message : null;
  const category =
    pickString(value, ["category", "type"]) ||
    pickString(messageObj, ["category", "type"]) ||
    (content.includes(":::thinking") ? "think" : undefined);
  const role = parseMessageRole(value);
  const attachments = parseMessageAttachments(value);

  if (!content && !attachments.length && !category) return null;

  return {
    id: rawId === null ? `local-${Math.random().toString(36).slice(2)}` : String(rawId),
    rawId,
    role,
    content,
    category,
    conversationId: pickString(value, [
      "conversationId",
      "conversation_id",
      "chatId",
      "chat_id",
    ]),
    sender: pickString(value, ["sender"]),
    source: pickNumber(value, ["source"]),
    extra: pickExtra(value),
    liked: pickNumber(value, ["liked"]) ?? pickBoolean(value, ["liked"]),
    createdAt: pickString(value, ["createTime", "create_time", "createdAt"]),
    attachments,
  };
};

const parseHomeStreamMessage = (value: unknown): HomeStreamMessage | undefined => {
  if (!isRecord(value)) return undefined;
  const messageObj = isRecord(value.message) ? value.message : null;

  return {
    messageId: pickString(value, ["messageId", "message_id", "id"]),
    conversationId: pickString(value, [
      "conversationId",
      "conversation_id",
      "chatId",
      "chat_id",
    ]),
    sender: pickString(value, ["sender"]),
    text: parseMessageContent(value) || undefined,
    type: pickString(value, ["type"]) || pickString(messageObj, ["type"]),
    category:
      pickString(value, ["category", "type"]) ||
      pickString(messageObj, ["category", "type"]),
    error: pickBoolean(value, ["error"]),
    createdAt: pickString(value, ["createdAt", "createTime"]),
    files: parseMessageAttachments(value),
  };
};

const extractPortalConfig = (data: unknown): HomePortalConfig => {
  const config = (data || {}) as AIPortalConfig;
  return {
    topTitle: config.topTitle,
    avatar: config.avatar,
    slogan: config.slogan,
    inputPlaceholder: config.inputPlaceholder,
    recommendedQuestions: config.recommendedQuestions || [],
    recommendedQuestionsSwitch: config.recommendedQuestionsSwitch,
  };
};

const extractCurrentUser = (data: unknown): HomeCurrentUser => {
  if (!isRecord(data)) return {};
  return {
    name: pickString(data, ["name"]),
    nickname: pickString(data, ["nickname", "userNickname"]),
    username: pickString(data, ["username"]),
  };
};

const normalizeUploadPayload = (value: unknown, file: File, fallbackFileId: string): HomeUploadedFile => {
  const payload = isRecord(value) ? (isRecord(value.data) ? value.data : value) : {};
  const path = pickString(payload, [
    "path",
    "filepath",
    "file_path",
    "filePath",
    "file_url",
  ]);
  const name =
    pickString(payload, ["name", "file_name", "fileName", "filename"]) || file.name;
  const fileId = pickString(payload, ["id", "file_id", "fileId"]) || path || fallbackFileId;
  const url = pickString(payload, ["url", "file_url", "fileUrl"]) || path;
  const nextPayload: Record<string, unknown> = {
    ...payload,
    file_id: pickString(payload, ["file_id", "fileId", "id"]) || fileId,
    file_name: pickString(payload, ["file_name", "fileName"]) || name,
  };

  const fileType =
    pickString(payload, ["type", "mime_type", "mimeType", "file_type"]) ||
    file.type ||
    undefined;

  if (!pickString(payload, ["path", "filepath", "file_path", "filePath"]) && path) {
    nextPayload.path = path;
  }

  if (fileType) {
    nextPayload.type = fileType;
  }

  return {
    id: fileId,
    name,
    size: file.size,
    type: file.type || undefined,
    path,
    url,
    payload: nextPayload,
  };
};

const buildApiUrl = (path: string) => {
  const base = (getApiBaseURL() || "").replace(/\/$/, "");
  if (!base || base === "/") return path;
  if (/^https?:\/\//i.test(base)) {
    return new URL(path, `${base}/`).toString();
  }
  return `${base}${path}`;
};

const createHeaders = () => {
  const headers: Record<string, string> = {
    Accept: "text/event-stream",
    "Content-Type": "application/json",
    "app-id": "app-0001",
  };
  const token = getToken();
  if (token) {
    headers[appConfig.localStorage.tokenKey] = token;
  }
  return headers;
};


const getDeltaContentItems = (value: unknown): unknown[] => {
  if (!isRecord(value)) return [];

  const dataObj = isRecord(value.data) ? value.data : null;
  const nestedDelta = dataObj && isRecord(dataObj.delta) ? dataObj.delta : null;
  const directDelta = isRecord(value.delta) ? value.delta : null;

  const candidates: unknown[] = [
    nestedDelta?.content,
    dataObj?.content,
    directDelta?.content,
  ];

  for (const candidate of candidates) {
    const normalized = normalizeToArray(candidate);
    if (normalized.length) return normalized;
  }

  return [];
};

const pickChunkFromUnknown = (
  value: unknown,
  preferredKeys: readonly string[],
): string => {
  if (typeof value === "string" && value) return value;
  if (!isRecord(value)) return "";
  return pickString(value, [...preferredKeys, "text", "think", "message", "content"]) || "";
};

const extractDeltaText = (value: unknown, key: "text" | "think"): string => {
  const content = getDeltaContentItems(value);
  if (!content.length) return "";

  const chunks: string[] = [];
  for (const item of content) {
    if (!isRecord(item)) continue;

    const itemType = pickString(item, ["type", "category"])?.toLowerCase();
    if (key === "text" && itemType === "think") continue;
    if (key === "think" && itemType && itemType !== "think") continue;

    const candidateKeys =
      key === "think"
        ? (["think", "text", "message", "content"] as const)
        : (["text", "message", "content"] as const);

    for (const candidateKey of candidateKeys) {
      const chunk = pickChunkFromUnknown(item[candidateKey], candidateKeys);
      if (chunk) {
        chunks.push(chunk);
        break;
      }
    }
  }

  if (chunks.length) return chunks.join("");

  if (!isRecord(value)) return "";
  return key === "think"
    ? pickChunkFromUnknown(value, ["think"]) ||
    pickChunkFromUnknown(value.data, ["think"]) ||
    pickChunkFromUnknown(value.delta, ["think"])
    : pickChunkFromUnknown(value, ["text"]) ||
    pickChunkFromUnknown(value.data, ["text"]) ||
    pickChunkFromUnknown(value.delta, ["text"]);
};

const extractDeltaType = (value: unknown): string | undefined => {
  const content = getDeltaContentItems(value);
  if (content.length) {
    for (const item of content) {
      if (!isRecord(item)) continue;
      const itemType = pickString(item, ["type", "category"]);
      if (itemType) return itemType;
    }
  }

  return pickString(value, ["type", "category"]);
};

const extractDeltaSearchResults = (value: unknown): HomeWebSearchItem[] => {
  const content = getDeltaContentItems(value);
  const contentItems = content.flatMap((item) => extractWebSearchItems(item));
  return mergeWebSearchItems(extractWebSearchItems(value), contentItems);
};

export async function fetchHomePortalConfig() {
  const { error, data } = await configGetAiPortalGet({ hideToast: true });
  if (error) {
    return {
      recommendedQuestions: [],
    } satisfies HomePortalConfig;
  }

  return extractPortalConfig(data);
}

export async function fetchHomeCurrentUser() {
  const { error, data } = await currentSysUserCurrentUserGet({ hideToast: true });
  if (error) return {};
  return extractCurrentUser(data);
}

export async function fetchHomeModels(): Promise<HomeAssistantModel[]> {
  const { error, data } = await mobileApiPortalChatGetAssistantModelsGet({ hideToast: true });
  if (error) return [];

  const list = Array.isArray(data) ? data : [];
  return list
    .map((item) => {
      const modelId = pickNumber(item, ["modelId", "model_id", "id"]);
      const modelName = pickString(item, ["modelName", "model_name", "name"]);
      if (!modelId || !modelName) return null;

      return {
        modelId,
        modelName,
        default: pickBoolean(item, ["default", "isDefault", "is_default"]) ?? false,
      };
    })
    .filter((item): item is HomeAssistantModel => Boolean(item));
}

export async function fetchHomeConversations(): Promise<HomeConversation[]> {
  const { error: usageError, data: usageData } = await mobileApiPortalChatAgentUsageHistoryGet(
    {
      size: 100,
      current: 1,
      record_type: "all",
    },
    { hideToast: true }
  );

  const usageList = !usageError && Array.isArray(usageData?.content) ? usageData.content : [];
  if (usageList.length) {
    return usageList
      .map(parseHomeConversation)
      .filter((item): item is HomeConversation => Boolean(item))
      .sort((left, right) => {
        const leftTime = left.updateTime ? new Date(left.updateTime).getTime() : 0;
        const rightTime = right.updateTime ? new Date(right.updateTime).getTime() : 0;
        return rightTime - leftTime;
      });
  }

  const { error, data } = await mobileApiPortalChatListGet(
    { limit: 100, page: 1 },
    { hideToast: true }
  );
  if (error || !Array.isArray(data)) return [];

  return data
    .map(parseHomeConversation)
    .filter((item): item is HomeConversation => Boolean(item))
    .sort((left, right) => {
      const leftTime = left.updateTime ? new Date(left.updateTime).getTime() : 0;
      const rightTime = right.updateTime ? new Date(right.updateTime).getTime() : 0;
      return rightTime - leftTime;
    });
}

export async function fetchHomeConversationInfo(conversationId: string) {
  const { error, data } = await mobileApiPortalChatInfoGet(
    { chat_id: conversationId },
    { hideToast: true }
  );
  if (error) return null;

  return parseHomeConversation(data);
}

export async function fetchHomeConversationCollectState(conversationId: string) {
  const { error, data } = await mobileApiPortalChatInfoGet(
    { chat_id: conversationId },
    { hideToast: true }
  );
  if (error) return undefined;

  const direct = parseHomeConversation(data);
  if (direct?.isCollect !== undefined) return direct.isCollect;
  if (isRecord(data) && isRecord(data.data)) {
    return pickBoolean(data.data, ["isCollect", "is_collect"]);
  }
  return undefined;
}
//智能体收藏-状态
export async function fetchAgentCollectState(
  flowId: number,
  flowType: number
) {
  const { error, data } = await mobileApiPortalAgentSquareDetailGet(
    { flow_id: flowId, flow_type: flowType },
    { hideToast: true }
  );
  if (error) return undefined;

  if (isRecord(data) && isRecord(data.data)) {
    return pickBoolean(data.data, ["isCollected", "is_collected"]);
  }

  return pickBoolean(data, ["isCollected", "is_collected"]);
}

export async function fetchHomeHistoryPage(
  conversationId: string,
  flowId?: number,
  options?: {
    current?: number;
    size?: number;
  },
) {
  // mobile 历史接口只支持 current/size 分页，这里不再透传 beforeId 之类的游标参数。
  const { error, data } = await mobileApiPortalChatHistoryGet(
    {
      chat_id: conversationId,
      flow_id: flowId || 0 as any,
      size: options?.size ?? HISTORY_PAGE_SIZE,
      current: options?.current || 1,
    },
    { hideToast: true }
  );
  if (error) return [];

  const list = Array.isArray(data?.content) ? data.content : [];
  return list
    .map(parseHomeMessage)
    .filter((item): item is HomeMessage => Boolean(item))
    .sort((left, right) => {
      const leftTime = left.createdAt ? new Date(left.createdAt).getTime() : 0;
      const rightTime = right.createdAt ? new Date(right.createdAt).getTime() : 0;
      return leftTime - rightTime;
    });
}

export async function uploadHomeFile(
  file: File,
  options?: {
    onProgress?: (progress: number) => void;
  }
) {
  const uploadId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const { error, data } = await mobileApiPortalChatFilesPost(
    {
      file: file as any,
      file_id: uploadId,
    },
    {
      hideToast: true,
      onUploadProgress(progressEvent) {
        const total = progressEvent.total;
        if (!total || total <= 0) return;

        const progress = Math.min(
          95,
          Math.max(0, Math.round((progressEvent.loaded / total) * 100))
        );
        options?.onProgress?.(progress);
      },
    }
  );

  if (error) return null;
  return normalizeUploadPayload(data, file, uploadId);
}

export async function transcribeHomeAudio(file: Blob) {
  const { error, data } = await mobileApiPortalChatAsrPost(
    { file: file as any },
    { hideToast: true }
  );
  if (error) {
    return {
      text: null,
      error,
    };
  }

  const text =
    typeof data === "string"
      ? data
      : pickString(data, ["text", "result", "content", "message", "transcript", "answer"]) ||
      (isRecord(data) && isRecord(data.data)
        ? pickString(data.data, [
          "text",
          "result",
          "content",
          "message",
          "transcript",
          "answer",
        ])
        : "");

  return {
    text: text || null,
  };
}

export async function collectHomeConversation(conversationId: string, action: boolean) {
  // const { error } = await portalUserCenterCollectPost(
  const { error } = await mobileApiPortalUserCenterCollectPost(
    {
      chatId: conversationId,
      action,
    },
    { hideToast: true }
  );
  return !error;
}
//智能体收藏
export async function toggleAgentCollect(
  flowId: number,
  flowType: number,
  nextAction: boolean,
  currentCollected: boolean
) {
  if (nextAction === currentCollected) {
    return true;
  }

  const { error } = await mobileApiPortalAgentSquareCollectPost(
    {
      flowId,
      flowType,
    },
    { hideToast: true }
  );
  return !error;
}
//创建分享
export async function shareHomeConversation(conversationId: string, messageIds: number[]) {
  const { error, data } = await mobileApiPortalChatConversationSharePost(
    {
      conversationId,
      messageIds,
    },
    { hideToast: true }
  );
  if (error || !data?.shareId) return null;

  return {
    shareId: data.shareId,
    url: `${getClientH5AppDomain()}/share?shareId=${data.shareId}`,
  };
}

export async function generateHomeConversationTitle(conversationId: string) {
  const { error, data } = await mobileApiPortalChatGenTitlePost(
    { conversationId },
    { hideToast: true }
  );
  if (error) return undefined;

  if (typeof data === "string" && data.trim()) return data.trim();
  return pickString(data, ["title", "name", "conversationTitle"]);
}

export async function renameHomeConversation(conversationId: string, title: string) {
  const { error } = await mobileApiPortalChatConversationRenamePost(
    {
      chat_id: conversationId,
      name: title.trim(),
    },
    { hideToast: true }
  );
  return !error;
}

export async function deleteHomeConversation(conversationId: string) {
  const { error } = await mobileApiPortalChatConversationDeletePost(
    {
      chat_id: conversationId,
    },
    { hideToast: true }
  );
  return !error;
}
//点赞
export async function likeHomeMessage(messageId: number, liked: number) {
  const { error } = await mobileApiPortalChatLikedPost(
    {
      message_id: messageId,
      liked,
    },
    { hideToast: true }
  );
  return !error;
}

// export async function copyHomeMessage(messageId: number) {
// 复制消息
//   const { error } = await portalChatCopiedPost(
//     {
//       message_id: messageId,
//     },
//     { hideToast: true }
//   );
//   return !error;
// }
//评论消息
export async function commentHomeMessage(messageId: number, comment: string) {
  const { error } = await mobileApiPortalChatCommentPost(
    {
      message_id: messageId,
      liked: 2,
      comment,
    },
    { hideToast: true }
  );
  return !error;
}

export async function streamHomeCompletion({
  conversationId,
  modelId,
  text,
  files,
  searchEnabled,
  knowledgeEnabled,
  deepThinkingEnabled,
  signal,
  onMessageDelta,
  onReasoningDelta,
}: {
  conversationId?: string;
  modelId: number;
  text: string;
  files?: Record<string, unknown>[];
  searchEnabled?: boolean;
  knowledgeEnabled?: boolean;
  deepThinkingEnabled?: boolean;
  signal?: AbortSignal;
  onMessageDelta?: (chunk: string) => void;
  onReasoningDelta?: (chunk: string) => void;
}): Promise<HomeStreamResult> {
  const payload: APIChatCompletion = {
    clientTimestamp: new Date().toISOString(),
    conversationId,
    model: modelId,
    text,
    files: files?.length ? files : undefined,
    search_enabled: searchEnabled || undefined,
    knowledge_enabled: knowledgeEnabled || undefined,
    deep_thinking: deepThinkingEnabled,
  };

  const headers = createHeaders();
  const controller = new AbortController();
  let assistantText = "";
  let reasoningText = "";
  let streamWebSearchItems: HomeWebSearchItem[] = [];
  let finalPayload:
    | {
      conversationId?: string;
      title?: string;
      requestMessage?: HomeStreamMessage;
      responseMessage?: HomeStreamMessage;
    }
    | undefined;
  let streamResponseType: string | undefined;
  let streamResponseMessage: HomeStreamMessage | undefined;
  let streamFinished = false;
  let streamError: Error | undefined;

  const onAbort = () => {
    controller.abort();
  };

  if (signal) {
    if (signal.aborted) {
      onAbort();
    } else {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  }

  try {
    await fetchEventSource(buildApiUrl(HOME_CHAT_COMPLETION_PATH), {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
      openWhenHidden: true,
      async onopen(response) {
        if (!response.ok) {
          throw new Error(`网络或服务器错误`);
        }
      },
      onmessage(event) {
        if (!event.data) return;

        let payloadValue: unknown;
        try {
          payloadValue = JSON.parse(event.data);
        } catch {
          return;
        }

        if (!isRecord(payloadValue)) return;

        const deltaType = extractDeltaType(payloadValue);
        if (deltaType) {
          streamResponseType = deltaType;
        }

        const deltaWebSearchItems = extractDeltaSearchResults(payloadValue);
        if (deltaWebSearchItems.length) {
          streamWebSearchItems = mergeWebSearchItems(
            streamWebSearchItems,
            deltaWebSearchItems,
          );
        }

        const statusCode = pickNumber(payloadValue, ["status_code", "statusCode"]);
        if (typeof statusCode === "number" && statusCode >= 400) {
          streamError = new Error(
            pickString(payloadValue, ["message", "status_message", "detail"]) ||
            "chat failed",
          );
          streamFinished = true;
          controller.abort();
          return;
        }

        if (payloadValue.final === true) {
          const conversation = isRecord(payloadValue.conversation)
            ? payloadValue.conversation
            : undefined;
          const requestMessage = parseHomeStreamMessage(payloadValue.requestMessage);
          const parsedResponseMessage = parseHomeStreamMessage(payloadValue.responseMessage);
          const responseType =
            parsedResponseMessage?.type ||
            parsedResponseMessage?.category ||
            streamResponseType;
          const responseText = appendWebSearchMarkdownContent(
            parsedResponseMessage?.text || "",
            streamWebSearchItems,
          );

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
              : undefined;

          finalPayload = {
            conversationId:
              pickString(conversation, ["conversationId", "conversation_id"]) ||
              pickString(payloadValue, ["conversationId", "conversation_id"]),
            title:
              pickString(conversation, ["title"]) ||
              pickString(payloadValue, ["title"]),
            requestMessage,
            responseMessage: streamResponseMessage,
          };
          streamFinished = true;
          controller.abort();
          return;
        }

        const eventType = pickString(payloadValue, ["event"]);
        if (eventType === "on_message_delta") {
          const messageChunk = extractDeltaText(payloadValue, "text");
          if (messageChunk) {
            assistantText += messageChunk;
            onMessageDelta?.(messageChunk);
          }

          const reasoningChunk = extractDeltaText(payloadValue, "think");
          if (reasoningChunk) {
            reasoningText += reasoningChunk;
            onReasoningDelta?.(reasoningChunk);
          }
          return;
        }

        if (eventType === "on_reasoning_delta") {
          const reasoningChunk = extractDeltaText(payloadValue, "think");
          if (reasoningChunk) {
            reasoningText += reasoningChunk;
            onReasoningDelta?.(reasoningChunk);
          }
        }
      },
      onclose() {
        if (!streamFinished && !controller.signal.aborted) {
          throw new Error("聊天流异常关闭");
        }
      },
      onerror(error) {
        if (controller.signal.aborted) return;
        streamError =
          error instanceof Error ? error : new Error("会话失败");
        throw error;
      },
    });
  } catch (error) {
    const isAbortError =
      (error instanceof Error && error.name === "AbortError") ||
      (isRecord(error) && pickString(error, ["name"]) === "AbortError");

    if (isAbortError) {
      if (streamFinished && !streamError) {
        // Final event reached; the internal abort only closes the SSE connection.
      } else if (signal?.aborted || (!streamFinished && controller.signal.aborted)) {
        const fallbackResponseMessage =
          streamResponseMessage ||
          (streamResponseType
            ? { type: streamResponseType, category: streamResponseType }
            : undefined);
        const assistantTextWithWebSearch = appendWebSearchMarkdownContent(
          assistantText.trim(),
          streamWebSearchItems,
        ).trim();

        return {
          conversationId: finalPayload?.conversationId || conversationId,
          title: finalPayload?.title,
          requestMessage: finalPayload?.requestMessage,
          responseMessage: finalPayload?.responseMessage || fallbackResponseMessage,
          assistantText:
            finalPayload?.responseMessage?.text?.trim() || assistantTextWithWebSearch,
          reasoningText: reasoningText.trim(),
          aborted: true,
        };
      } else {
        throw streamError ?? error;
      }
    } else {
      throw streamError ?? error;
    }

    if (streamError) {
      throw streamError;
    }

    {
      const fallbackResponseMessage =
        streamResponseMessage ||
        (streamResponseType
          ? { type: streamResponseType, category: streamResponseType }
          : undefined);
      const assistantTextWithWebSearch = appendWebSearchMarkdownContent(
        assistantText.trim(),
        streamWebSearchItems,
      ).trim();

      return {
        conversationId: finalPayload?.conversationId || conversationId,
        title: finalPayload?.title,
        requestMessage: finalPayload?.requestMessage,
        responseMessage: finalPayload?.responseMessage || fallbackResponseMessage,
        assistantText:
          finalPayload?.responseMessage?.text?.trim() || assistantTextWithWebSearch,
        reasoningText: reasoningText.trim(),
        aborted: false,
      };
    }
  } finally {
    if (signal) {
      signal.removeEventListener("abort", onAbort);
    }
  }

  const fallbackResponseMessage =
    streamResponseMessage ||
    (streamResponseType
      ? { type: streamResponseType, category: streamResponseType }
      : undefined);
  const assistantTextWithWebSearch = appendWebSearchMarkdownContent(
    assistantText.trim(),
    streamWebSearchItems,
  ).trim();

  return {
    conversationId: finalPayload?.conversationId || conversationId,
    title: finalPayload?.title,
    requestMessage: finalPayload?.requestMessage,
    responseMessage: finalPayload?.responseMessage || fallbackResponseMessage,
    assistantText:
      finalPayload?.responseMessage?.text?.trim() || assistantTextWithWebSearch,
    reasoningText: reasoningText.trim(),
    aborted: false,
  };
}
