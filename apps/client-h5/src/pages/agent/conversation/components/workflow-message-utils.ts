import { extractChartFromEvent } from "@/components/chat-chart";
import type { HomeAttachmentPreview } from "@/pages/home/types";
import type {
  ChatMessagePayload,
  ChatMessageType,
} from "../chat/chat-message-types";
import type { AttachmentRef, StandardMessage } from "../chat/types";

export const WORKFLOW_MESSAGE_CATEGORY = {
  separator: "separator",
  thinking: "thinking",
  outputWithChooseMsg: "output_with_choose_msg",
  outputWithInputMsg: "output_with_input_msg",
} as const;

export const parseWorkflowMessagePayload = (
  message: StandardMessage,
): ChatMessagePayload | null => {
  if (typeof message.raw.message === "string") return null;
  return message.raw.message as ChatMessagePayload;
};

export const dispatchWorkflowOutputMessageEvent = ({
  payload,
  message,
  value,
}: {
  payload: ChatMessagePayload;
  message: StandardMessage;
  value: string | number;
}) => {
  if (!payload.key || !payload.node_id) return;

  document.dispatchEvent(
    new CustomEvent("outputMsgEvent", {
      detail: {
        nodeId: payload.node_id,
        message: message.raw,
        data: {
          [payload.key]: value,
        },
      },
    }),
  );
};

export const buildWorkflowPreviewAttachments = (
  files: AttachmentRef[],
): HomeAttachmentPreview[] =>
  files.map((file, index) => ({
    id: `${file.name || "attachment"}-${file.path || file.url || index}`,
    name: file.name || "attachment",
    path: file.path,
    url: file.url,
    type: file.type,
  }));

export const toStandardHistoryMessage = (
  message: {
    id: string;
    role: "user" | "assistant" | "system";
    content: string;
    rawId?: number | string | null;
    category?: string;
    sender?: string;
    source?: number;
    extra?: string | Record<string, unknown>;
    liked?: number | boolean;
    createdAt?: string;
    pending?: boolean;
    attachments?: HomeAttachmentPreview[];
  },
): StandardMessage => {
  const rawContent = message.content || "";
  const displayContent = tryExtractHistoryContent(rawContent);
  const thinkingMatch = rawContent.match(
    /^:::thinking\s*\n?([\s\S]*?)\n?:::/m,
  );
  const normalizedCategory =
    message.category === "think" ? "thinking" : message.category || "";

  return {
    id: message.id,
    role: message.role,
    text:
      normalizedCategory === "thinking"
        ? (thinkingMatch?.[1] || displayContent).trim()
        : displayContent,
    category: normalizedCategory,
    files: (message.attachments || []).map((attachment) => ({
      name: attachment.name,
      path: attachment.path,
      url: attachment.url,
      type: attachment.type,
    })),
    chart: extractChartFromEvent({ extra: message.extra }),
    createdAt: message.createdAt,
    isEnd: !message.pending,
    raw: {
      message: rawContent,
      category: normalizedCategory,
      source: message.source,
      sender: message.sender,
      extra: message.extra,
      liked: message.liked,
      message_id: message.rawId,
      create_time: message.createdAt,
      end: !message.pending,
    } as ChatMessageType,
  };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const pickString = (value: unknown, keys: string[]) => {
  if (!isRecord(value)) return undefined;

  for (const key of keys) {
    const target = value[key];
    if (typeof target === "string" && target.trim()) return target.trim();
  }

  return undefined;
};

const pickNumber = (value: unknown, keys: string[]) => {
  if (!isRecord(value)) return undefined;

  for (const key of keys) {
    const target = value[key];
    if (typeof target === "number" && Number.isFinite(target)) return target;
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

const parseAttachmentList = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;

  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return [value];
    }
  }

  return [];
};

const parseWorkflowAttachmentItem = (
  value: unknown,
  fallbackName?: string,
): AttachmentRef | null => {
  if (typeof value === "string" && value.trim()) {
    const filePath = value.trim();
    return {
      name: fallbackName || filePath.split("/").pop() || filePath,
      path: filePath,
      url: filePath,
    };
  }

  if (!isRecord(value)) return null;

  const name = pickString(value, [
    "name",
    "file_name",
    "filename",
    "title",
    "fileName",
  ]);
  const path = pickString(value, [
    "path",
    "filepath",
    "file_path",
    "filePath",
    "file_url",
    "fileUrl",
    "url",
  ]);

  if (!name && !path) return null;

  return {
    name: name || fallbackName || path || "attachment",
    path,
    url: pickString(value, ["url", "file_url", "fileUrl"]) || path,
    type: pickString(value, ["type", "mime_type", "mimeType"]),
  };
};

const parseWorkflowHistoryAttachments = (value: Record<string, unknown>) => {
  const directFiles = parseAttachmentList(value.files);
  if (directFiles.length) {
    return directFiles
      .map((item, index) =>
        parseWorkflowAttachmentItem(item, `file-${index + 1}`),
      )
      .filter((item): item is AttachmentRef => Boolean(item));
  }

  if (typeof value.files === "string" && value.files.trim()) {
    const filePath = value.files.trim();
    return [
      {
        name: filePath.split("/").pop() || filePath,
        path: filePath,
        url: filePath,
      },
    ] satisfies AttachmentRef[];
  }

  return [];
};

const parseWorkflowHistoryRole = (
  value: Record<string, unknown>,
): StandardMessage["role"] => {
  const isBot = pickBoolean(value, ["isBot", "is_bot"]);
  if(isBot === true && value.type==='human' && value.category==='question') {
    return "user";//处理工作流的用户
  }
  if (isBot === true) return "assistant";
  if (isBot === false) return "user";

  const sender = pickString(value, ["sender"])?.toLowerCase();
  if (sender === "user") return "user";
  if (sender === "system") return "system";
  return "assistant";
};

const tryExtractHistoryContent = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) return value;

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (typeof parsed.input === "string") return parsed.input;
    if (typeof parsed.msg === "string") return parsed.msg;
    if (typeof parsed.content === "string") return parsed.content;
    if (typeof parsed.output === "string") return parsed.output;
  } catch {
    return value;
  }

  return value;
};

export const parseWorkflowHistoryMessage = (
  value: unknown,
): StandardMessage | null => {
  if (!isRecord(value)) return null;

  const rawId =
    pickNumber(value, ["id", "messageId", "message_id"]) ??
    pickString(value, ["id", "messageId", "message_id"]) ??
    null;
  const rawMessage = value.message;
  const messageObject = isRecord(rawMessage) ? rawMessage : null;
  const rawContent =
    (typeof rawMessage === "string" ? rawMessage : undefined) ||
    pickString(value, ["content", "text", "msg", "output", "answer"]) ||
    pickString(messageObject, ["content", "text", "msg", "output", "answer"]) ||
    "";
  const category =
    pickString(value, ["category", "type"]) ||
    pickString(messageObject, ["category", "type"]) ||
    "";
  const attachments = parseWorkflowHistoryAttachments(value);

  if (!rawContent && !attachments.length && !category) return null;

  const messageId =
    rawId === null
      ? `local-${Math.random().toString(36).slice(2)}`
      : String(rawId);

  return {
    id: messageId,
    role: parseWorkflowHistoryRole(value),
    text: tryExtractHistoryContent(rawContent),
    category,
    files: attachments,
    chart: extractChartFromEvent(value),
    createdAt: pickString(value, ["createTime", "create_time", "createdAt"]),
    isEnd: true,
    raw: {
      message:
        typeof rawMessage === "string" || isRecord(rawMessage)
          ? rawMessage
          : rawContent,
      category,
      source: pickNumber(value, ["source"]),
      sender: pickString(value, ["sender"]),
      extra: pickExtra(value),
      liked:
        pickNumber(value, ["liked"]) ??
        pickBoolean(value, ["liked"]) ??
        undefined,
      message_id: rawId,
      create_time: pickString(value, ["createTime", "create_time", "createdAt"]),
      end: true,
    } as ChatMessageType,
  };
};
