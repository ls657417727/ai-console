import { FileText, Image as ImageIcon, Paperclip, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { splitAttachmentFileName } from "@/pages/home/attachment";
import type { HomeAttachmentPreview } from "@/pages/home/types";
import SvgIcon from "../common/svg-icon";

type MessageAttachmentsProps = {
  attachments?: HomeAttachmentPreview[];
  alignRight?: boolean;
  onPreview?: (attachment: HomeAttachmentPreview) => void;
};

const getAttachmentIcon = (type?: string) => {
  if (type?.startsWith("image/")) return ImageIcon;
  if (type?.startsWith("video/")) return Video;
  if (type?.includes("pdf") || type?.includes("word") || type?.includes("sheet")) {
    return FileText;
  }
  return Paperclip;
};

export default function MessageAttachments({
  attachments,
  alignRight = false,
  onPreview,
}: MessageAttachmentsProps) {
  if (!attachments?.length) return null;

  return (
    <div
      className={cn(
        "flex flex-wrap gap-2",
        alignRight && "justify-end",
      )}
    >
      {attachments.map((attachment) => {
        const Icon = getAttachmentIcon(attachment.type);
        const previewable =
          attachment.type?.startsWith("image/") ||
          attachment.type?.startsWith("video/");
        const isImage = attachment.type?.startsWith("image/");
        const isVideo = attachment.type?.startsWith("video/");
        const hideFileName = isImage || isVideo;
        const { baseName, extension } = splitAttachmentFileName(attachment.name);

        return (
          <button
            className={
              cn("inline-flex max-w-[180px] items-center gap-2 rounded-[4px] border border-border/80 bg-background p-1 px-2 text-left text-sm",
                 (isImage || isVideo) && "bg-transparent border-none px-0"
              )
            }
            key={attachment.id}
            onClick={() => {
              if (previewable && onPreview) {
                onPreview(attachment);
                return;
              }

              const targetUrl = attachment.url || attachment.path;
              if (targetUrl) {
                const link = document.createElement("a");
                link.href = targetUrl;
                link.download = attachment.name || "";
                link.rel = "noopener noreferrer";
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }
            }}
            type="button"
          >
            <span className="inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-muted">
              {isImage && attachment.url ? (
                <img
                  alt={attachment.name}
                  className="size-full object-cover"
                  src={attachment.url}
                />
              ) : (
                // <Icon className="size-4" />
                <SvgIcon name="text" className="size-7"></SvgIcon>
              )}
            </span>
            {!hideFileName ? (
              <span className="min-w-0 max-w-[180px]">
                <span className="flex min-w-0 items-baseline text-sm text-foreground">
                  <span className="truncate">{baseName || attachment.name}</span>
                  {extension ? (
                    <span className="shrink-0">{extension}</span>
                  ) : null}
                </span>
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
