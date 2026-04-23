import { useState } from "react";
import { Plus, Share2 } from "lucide-react";
import CollectButton from "@/components/common/collect-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import ChatShare from "@/components/conversation/chat-share";

type ChatTopActionsProps = {
  showCollect?: boolean;
  collected?: boolean;
  onCollectSubmit?: (nextAction: boolean) => Promise<boolean | void>;
  showShare?: boolean;
  onShare?: () => void;
  shareConversationTitle?: string;
  shareConversationId?: string | null;
  shareFlowId?: number;
  onShareSubmit?: (messageIds: number[]) => Promise<{ shareId: string; url: string } | null>;
  showNewConversation?: boolean;
  onNewConversation?: () => void;
  className?: string;
};

export default function ChatTopActions({
  showCollect = false,
  collected = false,
  onCollectSubmit,
  showShare = false,
  onShare,
  shareConversationTitle,
  shareConversationId,
  shareFlowId,
  onShareSubmit,
  showNewConversation = false,
  onNewConversation,
  className,
}: ChatTopActionsProps) {
  const [shareOpen, setShareOpen] = useState(false);
  const [collectSubmitting, setCollectSubmitting] = useState(false);

  if (!showCollect && !showShare && !showNewConversation) {
    return null;
  }

  return (
    <>
      <div className={cn("flex items-center gap-2 px-4 pb-2", className)}>
        {showCollect ? (
          <CollectButton
            className="h-9 rounded-lg border border-input px-3 text-sm hover:bg-accent hover:text-accent-foreground"
            collected={collected}
            collectedLabel="取消收藏"
            disabled={collectSubmitting}
            idleLabel="收藏"
            onClick={async () => {
              if (!onCollectSubmit || collectSubmitting) return;
              setCollectSubmitting(true);
              try {
                await onCollectSubmit(!collected);
              } finally {
                setCollectSubmitting(false);
              }
            }}
          />
        ) : null}

        {showShare ? (
          <Button
            className="h-9 rounded-lg px-3"
            onClick={() => {
              if (onShareSubmit && shareConversationId) {
                setShareOpen(true);
                return;
              }
              onShare?.();
            }}
            type="button"
            variant="outline"
          >
            <Share2 className="size-4" />
            分享
          </Button>
        ) : null}

        {showNewConversation ? (
          <Button
            className="ml-auto h-9 rounded-lg px-3"
            onClick={onNewConversation}
            type="button"
            variant="outline"
          >
            <Plus className="size-4" />
            新对话
          </Button>
        ) : null}
      </div>

      {showShare && onShareSubmit ? (
        <ChatShare
          conversationId={shareConversationId}
          conversationTitle={shareConversationTitle}
          flowId={shareFlowId}
          onOpenChange={setShareOpen}
          onSubmit={onShareSubmit}
          open={shareOpen}
        />
      ) : null}
    </>
  );
}
