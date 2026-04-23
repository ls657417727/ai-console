import { useEffect, useMemo, useState } from "react";
import MarkdownRender from "@/components/markdown/markdown-render";
import MessageButtons from "@/components/message/message-buttons";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { cn, copyText, formatStrTime } from "@/lib/utils";
import type { HomeAttachmentPreview, HomeMessage } from "@/pages/home/types";
import type { MessageReadAloudStatus } from "./use-message-read-aloud";
import SvgIcon from "../common/svg-icon";
import { Spinner } from "../ui/spinner";
import MessageAttachments from "./message-attachments";
import MessageCollapsibleCard from "./message-collapsible-card";

type MessageRowProps = {
  message: HomeMessage;
  assistantAvatarUrl?: string;
  userFallback?: string;
  readonly?: boolean;
  onPreviewAttachment?: (attachment: HomeAttachmentPreview) => void;
  onRegenerate?: (messageId: string) => void;
  onShare?: (messageId: number | string | null | undefined) => void;
  readAloudEnabled?: boolean;
  readAloudState?: MessageReadAloudStatus;
  onReadAloudToggle?: (messageId: string, text: string) => void;
};

type WebSearchItem = {
  title: string;
  url: string;
  snippet?: string;
  thumbnail?: string;
  siteName?: string;
};

const stripOuterCodeFence = (content: string) => {
  const trimmed = content.trim();
  const match = trimmed.match(/^```[^\n]*\n([\s\S]*?)\n```$/);
  return match ? (match[1] || "").trim() : content;
};

const parseThinkingContent = (content: string) => {
  const match = content.match(
    /^:::thinking\s*\n?([\s\S]*?)\n?:::\s*\n?([\s\S]*)$/m,
  );
  if (!match) {
    return {
      hasThinkingBlock: false,
      thinkingText: "",
      answerText: content,
    };
  }

  return {
    hasThinkingBlock: true,
    thinkingText: (match[1] || "").trim(),
    answerText: (match[2] || "").trim(),
  };
};

const parseWebSearchContent = (content: string) => {
  const normalized = stripOuterCodeFence(content || "");
  const match = normalized.match(/:::web\s*\n?([\s\S]*?)\n?:::\s*/);
  if (!match || match.index === undefined) {
    return {
      answerText: normalized,
      webSearchItems: [] as WebSearchItem[],
    };
  }

  let webSearchItems: WebSearchItem[] = [];
  try {
    const parsed = JSON.parse((match[1] || "").trim());
    if (Array.isArray(parsed)) {
      webSearchItems = parsed
        .map((item): WebSearchItem | null => {
          if (!item || typeof item !== "object") return null;
          const record = item as Record<string, unknown>;
          const title =
            typeof record.title === "string" ? record.title.trim() : "";
          const url = typeof record.url === "string" ? record.url.trim() : "";
          if (!title && !url) return null;

          return {
            title: title || url,
            url,
            snippet:
              typeof record.snippet === "string"
                ? record.snippet.trim()
                : undefined,
            thumbnail:
              typeof record.thumbnail === "string"
                ? record.thumbnail.trim()
                : undefined,
            siteName:
              typeof record.site_name === "string"
                ? record.site_name.trim()
                : typeof record.siteName === "string"
                  ? record.siteName.trim()
                  : undefined,
          };
        })
        .filter((item): item is WebSearchItem => item !== null);
    }
  } catch {
    webSearchItems = [];
  }

  return {
    answerText: (
      normalized.slice(0, match.index) +
      normalized.slice(match.index + match[0].length)
    ).trim(),
    webSearchItems,
  };
};

const buildReadAloudText = (content: string) =>
  content
    .replace(/```[\s\S]*?```/g, (block) =>
      block
        .replace(/^```[^\n]*\n?/m, "")
        .replace(/\n?```$/m, ""),
    )
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

export default function MessageRow({
  message,
  assistantAvatarUrl,
  userFallback = "我",
  onPreviewAttachment,
  onRegenerate,
  onShare,
  readAloudEnabled = false,
  readAloudState = "idle",
  onReadAloudToggle,
  readonly = false,
}: MessageRowProps) {
  const [thinkingExpanded, setThinkingExpanded] = useState(true);
  const [webExpanded, setWebExpanded] = useState(false);
  const isUser = message.role === "user";
  const isPending = Boolean(message.pending);
  const { answerText: withoutWebSearch, webSearchItems } = parseWebSearchContent(
    message.content || "",
  );
  const { hasThinkingBlock, thinkingText, answerText } = parseThinkingContent(
    withoutWebSearch,
  );

  const hasWebSearchItems = webSearchItems.length > 0;
  const hasThinkingText = Boolean((thinkingText || "").trim());
  const showDeepThinkingHeader = hasThinkingBlock && hasThinkingText;
  const messageContentForRender = hasThinkingBlock
    ? answerText || ""
    : withoutWebSearch || "";
  const showWebSearchHeader = hasWebSearchItems && !isPending;
  const showGenerating =
    isPending && !messageContentForRender && !showDeepThinkingHeader;
  const hasResolvedMessageId =
    message.rawId !== null &&
    message.rawId !== undefined &&
    String(message.rawId).trim() !== "";
  const showActions =
    !isUser &&
    !isPending &&
    hasResolvedMessageId &&
    message.content &&
    !readonly &&
    message.category !== "error";
  const readAloudText = useMemo(
    () => buildReadAloudText(messageContentForRender || ""),
    [messageContentForRender],
  );
  const showReadAloudAction =
    !isUser &&
    !isPending &&
    !readonly &&
    message.category !== "error" &&
    readAloudEnabled &&
    Boolean(readAloudText) &&
    typeof onReadAloudToggle === "function";
  const userInitial = useMemo(() => {
    return Array.from(userFallback)[0].toUpperCase() || "我";
  }, [userFallback]);

  useEffect(() => {
    setThinkingExpanded(true);
    setWebExpanded(false);
  }, [message.id]);

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-[84%] items-start gap-3">
          <div className="rounded-[10px] bg-[#E6F1FF] px-4 py-2">
            <span className="sr-only">{userInitial}</span>
            <p className="whitespace-pre-wrap break-all text-base leading-7">
              {message.content}
            </p>
            <MessageAttachments
              attachments={message.attachments}
              onPreview={onPreviewAttachment}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-chat-message-id={message.id}>
      <div className={cn("flex items-start gap-3 overflow-hidden")}>
        {/* {assistantAvatarUrl ? (
          <Avatar className="mt-1 size-8">
            <AvatarImage src={assistantAvatarUrl} />
          </Avatar>
        ) : null} */}
        <div className="w-full flex-1 overflow-hidden">
          <div>
            {showDeepThinkingHeader ? (
              <MessageCollapsibleCard
                expanded={thinkingExpanded}
                icon={<SvgIcon name="deep-seek" size={20} />}
                onToggle={() => setThinkingExpanded((prev) => !prev)}
                title="深度思考"
              >
                <p className="whitespace-pre-wrap break-all leading-7 text-[#344054]">
                  {thinkingText}
                </p>
              </MessageCollapsibleCard>
            ) : null}
          </div>

          <div>
            {showWebSearchHeader ? (
              <MessageCollapsibleCard
                expanded={webExpanded}
                icon={<SvgIcon name="global" size={20} />}
                onToggle={() => setWebExpanded((prev) => !prev)}
                title={`联网结果 ${webSearchItems.length} 条`}
              >
                <div className="space-y-3 leading-normal">
                  {webSearchItems.map((item, index) => (
                    <div key={`${item.url}-${index}`}
                      className={cn(
                        'border-border space-y-1 border-b pb-2',
                        index === webSearchItems.length - 1 &&
                        'border-b-0 pb-0'
                      )}>
                      <a
                        className="text-sm font-medium text-primary"
                        href={item.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {item.title}
                      </a>
                      {/* {item.siteName ? (
                        <div className="text-xs text-muted-foreground">{item.siteName}</div>
                      ) : null}
                      {item.snippet ? (
                        <div className="text-sm text-muted-foreground">{item.snippet}</div>
                      ) : null} */}
                    </div>
                  ))}
                </div>
              </MessageCollapsibleCard>
            ) : null}
          </div>

          {showGenerating ? (
            <div className="mt-[2px] flex items-center gap-2 py-2 text-sm text-muted-foreground">
              <Spinner className="size-4" />
              正在生成...
            </div>
          ) : (
            <div className="text-[16px] leading-7 text-foreground">
              <MarkdownRender content={messageContentForRender || ""} />
            </div>
          )}

          <MessageAttachments
            attachments={message.attachments}
            onPreview={onPreviewAttachment}
          />
          {!readonly && <div className={
            cn("mt-2 flex items-center gap-2 text-xs text-muted-foreground",
              !(showActions || showReadAloudAction) ? 'invisible' : 'visible' //占位
            )
          }>
            <div className="flex min-w-0 flex-wrap items-center gap-1 rounded-[4px] px-0 py-1">
              <MessageButtons
                data={message.liked}
                hideMessageButtons={showActions ? [] : ["copy", "create", "like", "unLike", "share"]}
                id={message.rawId}
                message={message}
                onCopy={() => {
                  void copyText(answerText);
                }}
                onReadAloud={showReadAloudAction
                  ? () => {
                    onReadAloudToggle?.(message.id, readAloudText);
                  }
                  : undefined}
                onRegenerate={() => {
                  onRegenerate?.(message.id);
                }}
                onShare={onShare}
                readAloudState={showReadAloudAction ? readAloudState : "idle"}
              />
            </div>
            <span className="ml-auto">
              {message.createdAt ? formatStrTime(message.createdAt, "MM-DD HH:mm") : ""}
            </span>
          </div>}
          {/* {showActions ? (
            <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
              <div className="flex min-w-0 flex-wrap items-center gap-1 rounded-[4px] px-0 py-1">
                <MessageButtons
                  data={message.liked}
                  hideMessageButtons={[]}
                  id={message.rawId}
                  onCopy={() => {
                    void copyText(answerText);
                  }}
                  onRegenerate={() => {
                    onRegenerate?.(message.id);
                  }}
                  onShare={onShare}
                />
              </div>
              <span className="ml-auto">
                {message.createdAt ? formatStrTime(message.createdAt, "MM-DD HH:mm") : ""}
              </span>
            </div>
          ) : null} */}
        </div>
      </div>
    </div>
  );
}
