import { useEffect, useState } from "react";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import type { HomeAttachmentPreview } from "@/pages/home/types";

type PreviewAttachmentModalProps = {
  open: boolean;
  attachment: HomeAttachmentPreview | null;
  onOpenChange: (open: boolean) => void;
};

export default function PreviewAttachmentModal({
  open,
  attachment,
  onOpenChange,
}: PreviewAttachmentModalProps) {
  const [imageExpanded, setImageExpanded] = useState(false);
  const previewUrl = attachment?.url || attachment?.path || "";
  const isImage = attachment?.type?.startsWith("image/");
  const isVideo = attachment?.type?.startsWith("video/");

  useEffect(() => {
    if (!open) {
      setImageExpanded(false);
    }
  }, [open, attachment?.id]);

  return (
    <>
      <Drawer onOpenChange={onOpenChange} open={open}>
        <DrawerContent className="max-h-[88vh] rounded-t-2xl px-4 pb-6">
          <div className="min-h-0 flex-1 overflow-auto rounded-lg bg-muted/40 p-3">
            {isImage && previewUrl ? (
              <img
                alt={attachment?.name || "attachment"}
                className="mx-auto max-h-[56vh] cursor-zoom-in rounded-lg object-contain"
                onClick={() => {
                  setImageExpanded(true);
                }}
                src={previewUrl}
              />
            ) : null}

            {isVideo && previewUrl ? (
              <video
                className="mx-auto max-h-[56vh] rounded-lg"
                controls
                preload="metadata"
                src={previewUrl}
              />
            ) : null}

            {!isImage && !isVideo ? (
              <div className="flex min-h-40 items-center justify-center text-center text-sm text-muted-foreground">
                鏃犳硶棰勮姝ゆ枃浠?
              </div>
            ) : null}
          </div>
        </DrawerContent>
      </Drawer>

      {imageExpanded && isImage && previewUrl ? (
        <button
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4"
          onClick={() => {
            setImageExpanded(false);
          }}
          type="button"
        >
          <img
            alt={attachment?.name || "attachment"}
            className="max-h-full max-w-full object-contain"
            src={previewUrl}
          />
        </button>
      ) : null}
    </>
  );
}
