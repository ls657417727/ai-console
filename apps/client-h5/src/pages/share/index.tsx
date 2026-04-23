import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, Share2 } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Loading from "@/components/common/loading";
import MessageRow from "@/components/conversation/message-row";
import PreviewAttachmentModal from "@/components/conversation/preview-attachment-modal";
import { Button } from "@/components/ui/button";
import { getImageUrlById } from "@/lib/utils";
import { tryExtractHistoryContent } from "@/pages/agent/conversation/shared";
import {
  fetchHomePortalConfig,
  parseHomeMessage,
} from "@/pages/home/services/home-chat-api";
import type { HomeAttachmentPreview, HomeMessage } from "@/pages/home/types";
import { mobileApiPortalChatConversationShareByShareIdGet, portalChatInfoGet } from "@/servers";
import { routerBack } from "@/lib/history";


const normalizeSearchShareId = (value: string | null) => value?.trim() || "";

export default function SharePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const shareId = useMemo(
    () => normalizeSearchShareId(searchParams.get("shareId")),
    [searchParams],
  );
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [conversationTitle, setConversationTitle] = useState("");
  const [messages, setMessages] = useState<HomeMessage[]>([]);
  const [portalTitle, setPortalTitle] = useState("分享预览");
  const [assistantAvatarUrl, setAssistantAvatarUrl] = useState("");
  const [previewAttachment, setPreviewAttachment] =
    useState<HomeAttachmentPreview | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const config = await fetchHomePortalConfig();
      if (cancelled) return;
      if (config.topTitle?.trim()) {
        setPortalTitle(config.topTitle.trim());
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!shareId) {
      setMessages([]);
      setConversationTitle("");
      setAssistantAvatarUrl("");
      setLoadError("缺少分享标识");
      return () => {
        cancelled = true;
      };
    }

    setLoading(true);
    setLoadError("");

    void (async () => {
      // 分享
      const { error, data } = await mobileApiPortalChatConversationShareByShareIdGet(shareId, {
        hideToast: true,
      });

      if (cancelled) return;
      if (error || !data?.conversationId) {
        setMessages([]);
        setConversationTitle("");
        setAssistantAvatarUrl("");
        setLoadError("分享已失效或不存在");
        return;
      }

      const conversationId = data.conversationId;
      const { error: infoError, data: infoData } = await portalChatInfoGet(
        { chat_id: conversationId },
        { hideToast: true },
      );

      if (cancelled) return;
      if (infoError || !infoData) {
        setMessages([]);
        setConversationTitle("");
        setAssistantAvatarUrl("");
        setLoadError("分享内容加载失败");
        return;
      }

      const previewMessages = (data.messages || [])
        .sort((a, b) => a.id - b.id)
        .map((item) => {
          const parsedMessage = parseHomeMessage(item);
          if (!parsedMessage) return null;

          return {
            ...parsedMessage,
            content: tryExtractHistoryContent(parsedMessage.content || ""),
          } satisfies HomeMessage;
        })
        .filter((item): item is HomeMessage => Boolean(item));
      const flowLogo = typeof infoData.flowLogo === "string" ? infoData.flowLogo.trim() : "";

      setConversationTitle(
        (typeof infoData.flowName === "string" && infoData.flowName.trim()) ||
        "分享预览",
      );
      setMessages(previewMessages);

      if (flowLogo) {
        const nextAvatarUrl = await getImageUrlById(flowLogo);
        if (!cancelled) {
          setAssistantAvatarUrl(nextAvatarUrl || "");
        }
      } else {
        setAssistantAvatarUrl("");
      }
    })()
      .catch(() => {
        if (cancelled) return;
        setMessages([]);
        setConversationTitle("");
        setAssistantAvatarUrl("");
        setLoadError("分享内容加载失败");
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [shareId]);

  return (
    <div className="flex h-screen flex-col bg-[linear-gradient(180deg,#F8FAFF_0%,#FFFFFF_48%,#F8FAFF_100%)]">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/92 px-3 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur">
        <div className="flex  items-center gap-3">
          <button
            className="inline-flex size-10 items-center justify-center rounded-full text-foreground"
            onClick={() => {
              // navigate("/app/home");
              routerBack(navigate,'/app/home')
            }}
            type="button"
          >
            <ChevronLeft className="size-5" />
          </button>

          <div className="min-w-0 flex-1 text-left">
            <div className="truncate text-base font-semibold text-foreground">
              {conversationTitle || portalTitle}
            </div>
            <div className="mt-1 truncate text-xs text-muted-foreground">
              内容由AI生成仅供参考
            </div>
          </div>
          {/*
          <div className="flex justify-end">
            <span className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground">
              <Share2 className="size-4" />
            </span>
          </div> */}
        </div>
      </header>

      <main className="flex overflow-auto flex-1 flex-col px-4 py-4 ">
        {loading ? (
          <div className="flex min-h-[40vh] flex-1 items-center justify-center">
            <Loading className="!bg-transparent !backdrop-blur-0" loading />
          </div>
        ) : loadError ? (
          <div className="flex min-h-[40vh] flex-1 flex-col items-center justify-center gap-4 text-center">
            <p className="text-sm text-muted-foreground">{loadError}</p>
            <Button
              onClick={() => {
                navigate("/app/home");
              }}
              type="button"
              variant="outline"
            >
              返回首页
            </Button>
          </div>
        ) : messages.length ? (
          <div className="mx-auto flex w-full max-w-3xl min-w-0 flex-1 flex-col gap-4">
            {messages.map((message) => (
              <MessageRow
                assistantAvatarUrl={assistantAvatarUrl}
                key={message.id}
                message={message}
                onPreviewAttachment={(attachment) => {
                  setPreviewAttachment(attachment);
                }}
                readonly
                userFallback="我"
              />
            ))}
          </div>
        ) : (
          <div className="flex min-h-[40vh] flex-1 items-center justify-center text-sm text-muted-foreground">
            暂无可预览的分享消息
          </div>
        )}
      </main>
      {/* <div className="text-xs text-text-regular">
        内容由AI生成，请注意鉴别
      </div> */}
      <PreviewAttachmentModal
        attachment={previewAttachment}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewAttachment(null);
          }
        }}
        open={Boolean(previewAttachment)}
      />
    </div>
  );
}
