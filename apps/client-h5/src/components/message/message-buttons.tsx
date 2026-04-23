import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Pause, Volume2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  mobileApiPortalChatLikedPost,
  mobileApiPortalChatCommentPost,
} from "@/servers";
import type { ChatInput } from "@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas";
import type { MessageReadAloudStatus } from "@/components/conversation/use-message-read-aloud";
import { useToast } from "@/hooks/use-toast";
import { copyText } from "@/lib/utils";
import MessageIcon from "./message-icon";

const MESSAGE_BUTTON_STATE_EVENT = "message-buttons:state-change";

type MessageButtonStateDetail = {
  messageId: number;
  liked: ThumbsState;
};

const enum ThumbsState {
  Default = 0,
  ThumbsUp,
  ThumbsDown,
}

type MessageButtonsProps = {
  id: number | string | null | undefined;
  message?: unknown;
  text?: string;
  onCopy?: () => void;
  onShare?: (id: number | string | null | undefined) => void;
  data?: number | boolean;
  onUnlike?: (id: number | string | null | undefined) => void;
  onRegenerate?: (id: number | string | null | undefined) => void;
  onReadAloud?: () => void;
  readAloudState?: MessageReadAloudStatus;
  children?: ReactNode;
  hideMessageButtons?: string[];
};

const DISLIKE_REASON_KEYS = [
  "page.workspace.feedback.reasons.generatedContentError",
  "page.workspace.feedback.reasons.expressionUnclear",
  "page.workspace.feedback.reasons.intentMisunderstood",
  "page.workspace.feedback.reasons.noContextAssociation",
  "page.workspace.feedback.reasons.tooVerbose",
  "page.workspace.feedback.reasons.tooConcise",
  "page.workspace.feedback.reasons.tooSlow",
] as const;

const normalizeState = (value?: number | boolean) => {
  if (typeof value === "number") return value;
  return value ? ThumbsState.ThumbsUp : ThumbsState.Default;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseExtra = (value: unknown) => {
  if (isRecord(value)) return value;
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const parsed = JSON.parse(value);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

const getLikedVisualizationParams = (messageObj?: any) => {
  console.log('messageObj', messageObj)
  const is_success = messageObj.raw?.extra?.visualization
  const is_sql = messageObj.raw?.extra?.visualization?.tabs.sql

  return {
    is_success: is_success ? 1 : 0,
    is_sql: is_sql ? 1 : 0,
  };
};

export default function MessageButtons({
  id,
  message: messageObj,
  text,
  onCopy,
  onShare,
  data,
  onUnlike,
  onRegenerate,
  onReadAloud,
  readAloudState = "idle",
  children = null,
  hideMessageButtons = [],
}: MessageButtonsProps) {
  const { t } = useTranslation();
  const { message } = useToast();
  const [state, setState] = useState<ThumbsState>(normalizeState(data));
  const [copied, setCopied] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackReasonKeys, setFeedbackReasonKeys] = useState<string[]>([]);
  const [feedbackExtra, setFeedbackExtra] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const messageId = useMemo(() => {
    if (typeof id === "number") return id;
    const parsed = Number(id);
    return Number.isFinite(parsed) ? parsed : null;
  }, [id]);

  useEffect(() => {
    setState(normalizeState(data));
  }, [data]);

  useEffect(() => {
    if (typeof window === "undefined" || messageId === null) return;

    const handleStateChange = (event: Event) => {
      const customEvent = event as CustomEvent<MessageButtonStateDetail>;
      if (!customEvent.detail) return;
      if (customEvent.detail.messageId !== messageId) return;
      setState(customEvent.detail.liked);
    };

    window.addEventListener(MESSAGE_BUTTON_STATE_EVENT, handleStateChange as EventListener);

    return () => {
      window.removeEventListener(MESSAGE_BUTTON_STATE_EVENT, handleStateChange as EventListener);
    };
  }, [messageId]);

  const syncState = (nextState: ThumbsState) => {
    setState(nextState);
    if (messageId !== null && typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent<MessageButtonStateDetail>(MESSAGE_BUTTON_STATE_EVENT, {
          detail: {
            messageId,
            liked: nextState,
          },
        })
      );
    }
  };

  const resetFeedbackForm = () => {
    setFeedbackReasonKeys([]);
    setFeedbackExtra("");
  };

  const buildLikedPayload = (liked: ThumbsState) =>
    ({
      message_id: messageId,
      liked,
      ...getLikedVisualizationParams(messageObj),
    }) as ChatInput & { is_success: number; is_sql: number };

  const handleLikeClick = () => {
    if (messageId === null) return;
    const nextState =
      state === ThumbsState.ThumbsUp ? ThumbsState.Default : ThumbsState.ThumbsUp;
    syncState(nextState);
    void mobileApiPortalChatLikedPost(buildLikedPayload(nextState));
  };

  const handleUnlikeClick = () => {
    if (messageId === null) return;
    if (state === ThumbsState.ThumbsDown) {
      syncState(ThumbsState.Default);
      void mobileApiPortalChatLikedPost(buildLikedPayload(ThumbsState.Default));
      return;
    }

    setFeedbackOpen(true);
  };

  const toggleFeedbackReason = (reasonKey: string, checked: boolean) => {
    setFeedbackReasonKeys((prev) => {
      if (checked) {
        if (prev.includes(reasonKey)) return prev;
        return [...prev, reasonKey];
      }

      return prev.filter((item) => item !== reasonKey);
    });
  };

  const handleSubmitUnlike = async () => {
    if (messageId === null) return;
    const extraReason = feedbackExtra.trim();
    const hasReason = feedbackReasonKeys.length > 0 || Boolean(extraReason);
    if (!hasReason) {
      message({
        variant: "error",
        description: '请选择或输入反馈原因',
      });
      return;
    }

    const reasonText = feedbackReasonKeys.map((key) => t(key));
    const comment = [...reasonText, extraReason].filter(Boolean).join("; ");
    setSubmittingFeedback(true);

    const { error: commentError } = await mobileApiPortalChatCommentPost({
      message_id: messageId,
      liked: ThumbsState.ThumbsDown,
      comment,
    });

    const { error: likedError } = await mobileApiPortalChatLikedPost({
      ...buildLikedPayload(ThumbsState.ThumbsDown),
    });
    setSubmittingFeedback(false);

    if (!commentError && !likedError) {
      syncState(ThumbsState.ThumbsDown);
      onUnlike?.(id);
      setFeedbackOpen(false);
      resetFeedbackForm();
      message({
        variant: "success",
        description: t("common.submitSuccess"),
      });
    }
  };

  const handleCopy = () => {
    setCopied(true);
    if (onCopy) {
      onCopy();
    } else if (text?.trim()) {
      void copyText(text);
    }

    window.setTimeout(() => {
      setCopied(false);
    }, 500);
  };

  return (
    <>
      <div className="flex gap-1 opacity-100 transition-opacity group-hover:opacity-100">
        {children}

        {!hideMessageButtons.includes("copy") ? (
          <MessageIcon
            className={copied ? "text-primary hover:text-primary" : ""}
            onClick={handleCopy}
            type="copy"
          />
        ) : null}

        {!hideMessageButtons.includes("create") ? (
          <MessageIcon className="cursor-pointer" onClick={() => onRegenerate?.(id)} type="create" />
        ) : null}
        {!hideMessageButtons.includes("readAloud") && onReadAloud ? (
          <button
            className={
              readAloudState === "idle"
                ? "flex cursor-pointer items-center justify-center rounded-sm text-gray-400 transition hover:text-gray-600"
                : "flex cursor-pointer items-center justify-center rounded-sm text-primary transition hover:text-primary"
            }
            onClick={(event) => {
              event.stopPropagation();
              onReadAloud();
            }}
            title={readAloudState === "speaking" ? "暂停朗读" : "朗读正文"}
            type="button"
          >
            {readAloudState === "speaking" ? (
              <Pause className="size-5" />
            ) : (
              <Volume2 className="size-5" />
            )}
          </button>
        ) : null}
        {!hideMessageButtons.includes("like") ? (
          <MessageIcon
            className={state === ThumbsState.ThumbsUp ? "text-primary hover:text-primary fill-primary" : "fill-none"}
            onClick={handleLikeClick}
            type="like"
          />
        ) : null}
        {!hideMessageButtons.includes("unLike") ? (
          <MessageIcon
            className={state === ThumbsState.ThumbsDown ? "text-primary hover:text-primary  fill-primary" : " fill-none"}
            onClick={handleUnlikeClick}
            type="unLike"
          />
        ) : null}

        {!hideMessageButtons.includes("share") && onShare ? (
          <MessageIcon
            onClick={() => onShare(id)}
            type="share"
          />
        ) : null}
      </div>

      <AlertDialog
        onOpenChange={(open) => {
          if (submittingFeedback) return;
          setFeedbackOpen(open);
          if (!open) resetFeedbackForm();
        }}
        open={feedbackOpen}
      >
        <AlertDialogContent className="rounded-xl max-w-[450px]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>
              反馈原因
            </AlertDialogTitle>
            <AlertDialogDescription>
              请选择问题原因，帮助我们改进回答质量。
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-3">
            {DISLIKE_REASON_KEYS.map((reasonKey) => (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground" key={reasonKey}>
                <input
                  checked={feedbackReasonKeys.includes(reasonKey)}
                  className="h-4 w-4 rounded border-border accent-primary"
                  onChange={(event) => {
                    toggleFeedbackReason(reasonKey, event.target.checked);
                  }}
                  type="checkbox"
                />
                <span>{t(reasonKey)}</span>
              </label>
            ))}
          </div>

          <Textarea
            className="border-b1 border shadow-none focus:border-b1 focus:outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
            onChange={(event) => setFeedbackExtra(event.target.value)}
            placeholder={"补充说明（选填）"}
            rows={3}
            value={feedbackExtra}
          />

          <AlertDialogFooter className="flex-row gap-3 sm:space-x-0">
            <AlertDialogCancel asChild>
              <Button className="flex-1" type="button" variant="outline">
                {t("common.cancel")}
              </Button>
            </AlertDialogCancel>
            {/* <AlertDialogAction asChild> */}
            <Button className="flex-1" disabled={submittingFeedback} onClick={handleSubmitUnlike} type="button">
              {submittingFeedback
                ? '提交中...'
                : t("common.submit")}
            </Button>
            {/* </AlertDialogAction> */}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
