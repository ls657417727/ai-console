import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { ChatChartCard } from "@/components/chat-chart";
import MessageAttachments from "@/components/conversation/message-attachments";
import MessageCollapsibleCard from "@/components/conversation/message-collapsible-card";
import type { MessageReadAloudStatus } from "@/components/conversation/use-message-read-aloud";
import MarkdownRender from "@/components/markdown/markdown-render";
import MessageButtons from "@/components/message/message-buttons";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { copyText } from "@/lib/utils";
import type { HomeAttachmentPreview } from "@/pages/home/types";
import { resolveFlowMessageId } from "../chat/utils/message-id";
import type { StandardMessage } from "../chat/types";
import WorkflowMessageChoose from "./workflow-message-choose";
import {
  buildWorkflowPreviewAttachments,
  parseWorkflowMessagePayload,
  WORKFLOW_MESSAGE_CATEGORY,
} from "./workflow-message-utils";

type WorkflowMessageItemProps = {
  message: StandardMessage;
  assistantAvatarUrl?: string;
  userFallback?: string;
  onPreviewAttachment?: (attachment: HomeAttachmentPreview) => void;
  readAloudEnabled?: boolean;
  readAloudState?: MessageReadAloudStatus;
  onReadAloudToggle?: (messageId: string, text: string) => void;
};

export default function WorkflowMessageItem({
  message,
  assistantAvatarUrl,
  userFallback = "我",
  onPreviewAttachment,
  readAloudEnabled = false,
  readAloudState = "idle",
  onReadAloudToggle,
}: WorkflowMessageItemProps) {
  const [thinkingExpanded, setThinkingExpanded] = useState(true);
  const previewAttachments = useMemo(
    () => buildWorkflowPreviewAttachments(message.files),
    [message.files],
  );
  const payload = parseWorkflowMessagePayload(message);
  const isUser = message.role === "user";
  const isSystem = message.role === "system";
  const userInitial = Array.from(userFallback)[0]?.toUpperCase() || "我";
  const isChooseMessage =
    message.category === WORKFLOW_MESSAGE_CATEGORY.outputWithChooseMsg;
  const isInputMessage =
    message.category === WORKFLOW_MESSAGE_CATEGORY.outputWithInputMsg;
  const metaText = [message.thought, message.reasoning]
    .map((item) => (item || "").trim())
    .filter(Boolean)
    .join("\n\n");
  const rawMessageId = message.raw ? resolveFlowMessageId(message.raw) : null;
  const normalizedActionMessageId =
    typeof rawMessageId === "number" ? rawMessageId : Number(rawMessageId);
  const hasActionMessageId =
    rawMessageId !== null &&
    rawMessageId !== undefined &&
    String(rawMessageId).trim() !== "" &&
    Number.isFinite(normalizedActionMessageId);
  const actionText = message.text || "";
  console.log('message',message)
  const showMessageActions =
    message.role === "assistant" &&
    Boolean(message.isEnd) &&
    hasActionMessageId &&
    Boolean(actionText.trim()) &&
    message.category !== "error";
  const showReadAloudAction =
    message.role === "assistant" &&
    Boolean(message.isEnd) &&
    Boolean(actionText.trim()) &&
    message.category !== "error" &&
    readAloudEnabled &&
    typeof onReadAloudToggle === "function";
  const actionNode =
    showMessageActions || showReadAloudAction ? (
      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
        <div className="flex min-w-0 flex-wrap items-center gap-1 rounded-[4px] px-0 py-1">
          <MessageButtons
            data={message.raw?.liked}
            hideMessageButtons={
              showMessageActions
                ? ["create", "share"]
                : ["copy", "create", "like", "unLike", "share"]
            }
            id={rawMessageId}
            message={message}
            onCopy={() => {
              void copyText(actionText);
            }}
            onReadAloud={showReadAloudAction
              ? () => {
                onReadAloudToggle?.(message.id, actionText);
              }
              : undefined}
            readAloudState={showReadAloudAction ? readAloudState : "idle"}
          />
        </div>
      </div>
    ) : null;

  if (message.category === WORKFLOW_MESSAGE_CATEGORY.separator) {
    return (
      <div className="my-1 flex w-full items-center gap-3 py-3 text-[12px] text-[#8B95A6]">
        <span className="h-px flex-1 bg-black/10" />
        <span className="rounded-full bg-[#F6F8FC] px-3 py-0.5 whitespace-nowrap">
          {message.text}
        </span>
        <span className="h-px flex-1 bg-black/10" />
      </div>
    );
  }

  if (message.category === WORKFLOW_MESSAGE_CATEGORY.thinking) {
    return (
      <div className="py-1">
        <MessageCollapsibleCard
          expanded={thinkingExpanded}
          icon={<Loader2 className="size-4 animate-spin" />}
          onToggle={() => {
            setThinkingExpanded((prev) => !prev);
          }}
          title="工作流处理中"
        >
          <p className="whitespace-pre-wrap break-all leading-7 text-[#344054]">
            {message.text ||
              message.reasoning ||
              message.thought ||
              "思考中..."}
          </p>
        </MessageCollapsibleCard>
      </div>
    );
  }

  const contentNode = (
    <div className="rounded-[10px] py-2">
      {message.text.trim() ? (
        <div className="text-[16px] leading-7 text-foreground">
          <MarkdownRender content={message.text} />
        </div>
      ) : null}

      {message.chart ? <ChatChartCard chart={message.chart} /> : null}

      <MessageAttachments
        alignRight={isUser}
        attachments={previewAttachments}
        onPreview={onPreviewAttachment}
      />

      {metaText ? (
        <div className="mt-3 rounded-lg bg-[#F7F8FC] px-3 py-2 text-sm leading-6 text-muted-foreground">
          <div className="whitespace-pre-wrap break-all">{metaText}</div>
        </div>
      ) : null}

      {isChooseMessage && payload ? (
        <WorkflowMessageChoose message={message} type="choose" />
      ) : null}

      {isInputMessage && payload ? (
        <WorkflowMessageChoose message={message} type="input" />
      ) : null}
    </div>
  );
  const AvatarRender = () => {
    // return assistantAvatarUrl ? (
    //   <Avatar className="size-8">
    //     <AvatarImage src={assistantAvatarUrl} />
    //   </Avatar>
    // ) : null
    return null
  }
  if (isSystem) {
    return (
      <div className="flex justify-center py-2 gap-3">

        {AvatarRender()}
        <div className="flex-1 rounded-[4px]  px-0 text-base text-text-primary">
          {message.text.trim() ? (
            <div className="whitespace-pre-wrap break-all">{message.text}</div>
          ) : null}
          <MessageAttachments
            attachments={previewAttachments}
            onPreview={onPreviewAttachment}
          />
        </div>
      </div>
    );
  }

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-[84%] items-start gap-3">
          <div className="rounded-[10px] bg-[#E6F1FF] px-4 py-2">
            {message.text.trim() ? (
              <div className="text-[16px] leading-7 text-foreground">
                <MarkdownRender content={message.text} />
              </div>
            ) : null}
            <MessageAttachments
              alignRight
              attachments={previewAttachments}
              onPreview={onPreviewAttachment}
            />
          </div>
          {/* <Avatar className="mt-1 size-8 bg-[#EEF1FF]">
            <span className="flex size-full items-center justify-center text-sm font-medium text-[#5365FF]">
              {userInitial}
            </span>
          </Avatar> */}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      {AvatarRender()}
      <div className="flex-1 overflow-hidden">
        {contentNode}
        {actionNode}
      </div>
    </div>
  );
}
