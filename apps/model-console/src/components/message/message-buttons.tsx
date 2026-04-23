import { useMemo, useState, type ReactNode } from "react";
import { portalChatCopiedPost, portalChatLikedPost } from "@/servers";
import MessageIcon from "./message-icon";

const enum ThumbsState {
  Default = 0,
  ThumbsUp,
  ThumbsDown
}

type MessageButtonsProps = {
  id: number | string | null | undefined;
  text?: string;
  onCopy?: () => void;
  data?: number | boolean;
  onUnlike?: (id: number | string | null | undefined) => void;
  children?: ReactNode;
};

const normalizeState = (value?: number | boolean) => {
  if (typeof value === "number") return value;
  return value ? ThumbsState.ThumbsUp : ThumbsState.Default;
};

export default function MessageButtons({
  id,
  onCopy,
  data,
  onUnlike,
  children = null,
}: MessageButtonsProps) {
  const [state, setState] = useState<ThumbsState>(normalizeState(data));
  const [copied, setCopied] = useState(false)
  const messageId = useMemo(() => {
    if (typeof id === "number") return id;
    const parsed = Number(id);
    return Number.isFinite(parsed) ? parsed : null;
  }, [id]);

  const handleClick = (type: ThumbsState) => {
    setState(_type => {
      const newType = type === _type ? ThumbsState.Default : type
      if (messageId !== null) {
        void portalChatLikedPost({ message_id: messageId, liked: newType });
      }
      return newType
    })
    if (state !== ThumbsState.ThumbsDown && type === ThumbsState.ThumbsDown) onUnlike?.(id)
  }

  const handleCopy = () => {
    setCopied(true)
    onCopy?.()
    setTimeout(() => {
      setCopied(false)
    }, 2000);

    if (messageId !== null) {
      void portalChatCopiedPost({ message_id: messageId });
    }
  }

  return <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
    {children}
    <MessageIcon
      type='copy'
      className={`cursor-pointer ${copied && 'text-primary hover:text-primary'}`}
      onClick={handleCopy}
    />
    <MessageIcon
      type='like'
      className={`cursor-pointer ${state === ThumbsState.ThumbsUp && 'text-primary hover:text-primary'}`}
      onClick={() => handleClick(ThumbsState.ThumbsUp)}
    />
    <MessageIcon
      type='unLike'
      className={`cursor-pointer ${state === ThumbsState.ThumbsDown && 'text-primary hover:text-primary'}`}
      onClick={() => handleClick(ThumbsState.ThumbsDown)}
    />
  </div>
};
