import { useMemo, useState } from "react";
import { FileText, Image as ImageIcon, RefreshCw, Video, X } from "lucide-react";
import { splitAttachmentFileName } from "@/pages/home/attachment";
import type { HomeAttachmentDraft } from "@/pages/home/types";
import InputAttachmentUpload from "./input-attachment-upload";
import PreviewAttachmentModal from "./preview-attachment-modal";
import Loading from "../common/loading";
import { Spinner } from "../ui/spinner";
import SvgIcon from "../common/svg-icon";

type InputAttachmentListProps = {
  attachmentDrafts: HomeAttachmentDraft[];
  disabled?: boolean;
  addAttachmentFiles: (files: File[] | FileList) => void;
  removeAttachmentDraft: (draftId: string) => void;
  retryAttachmentDraft: (draftId: string) => void;
};

const getDraftIcon = (type?: string) => {
  if (type?.startsWith("image/")) return ImageIcon;
  if (type?.startsWith("video/")) return Video;
  return FileText;
};



export default function InputAttachmentList({
  attachmentDrafts,
  disabled = false,
  addAttachmentFiles,
  removeAttachmentDraft,
  retryAttachmentDraft,
}: InputAttachmentListProps) {
  const [previewId, setPreviewId] = useState<string | null>(null);

  const previewAttachment = useMemo(
    () => attachmentDrafts.find((item) => item.id === previewId) || null,
    [attachmentDrafts, previewId],
  );
  const getAttachmentStatusText = (item: HomeAttachmentDraft) => {
    if (item.uploadStatus === "uploading") {
      return <div className="flex items-center gap-1">
        <Spinner className="size-3"></Spinner>  <span>{`${item.uploadProgress || 0}%`}</span>
      </div>;
    }

    if (item.uploadStatus === "failed") {
      return <button
        className="inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
        onClick={() => retryAttachmentDraft(item.id)}
        type="button"
      >
        <RefreshCw className="size-3.5" />
      </button>
    }

    return "";
  };
  if (!attachmentDrafts.length) return null;

  return (
    <>
      <div className="space-y-3 ">
        <div className="no-scrollbar flex max-w-full flex-nowrap items-center gap-2 overflow-x-auto">
          {attachmentDrafts.map((item) => {
            const Icon = getDraftIcon(item.type);
            const canPreview =
              item.type?.startsWith("image/") || item.type?.startsWith("video/");
            const isImage = item.type?.startsWith("image/");
            const isVideo = item.type?.startsWith("video/");
            const hideFileName = isImage || isVideo;
            const uploading = item.uploadStatus === "uploading";
            const failding = item.uploadStatus === "failed";
            const statusText = getAttachmentStatusText(item);
            const { baseName, extension } = splitAttachmentFileName(item.name);

            return (
              <div
                className="group bg-layout/30 relative flex shrink-0 min-w-0 max-w-full flex-col rounded-md px-2"
                key={item.id}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    className="flex min-w-0 items-center gap-2"
                    onClick={() => {
                      if (canPreview) {
                        setPreviewId(item.id);
                      }
                    }}
                    title={item.name}
                    type="button"
                  >
                    <span className="inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                      {isImage && item.url ? (
                        <img
                          alt={item.name}
                          className="size-full object-cover"
                          src={item.url}
                        />
                      ) : (
                        <SvgIcon name="text" className="size-7"></SvgIcon>
                      )}
                    </span>

                    {!hideFileName && <span className="min-w-0 max-w-24">
                      <span className="flex min-w-0 items-baseline text-sm text-foreground">
                        <span className="truncate">{baseName || item.name}</span>
                        {extension ? (
                          <span className="shrink-0">{extension}</span>
                        ) : null}
                      </span>
                    </span>}

                  </button>
                </div>


                {statusText ? (
                  <div className="absolute bg-muted/80 left-0 top-0 h-full flex items-center justify-center overflow-hidden w-full pt-1 text-xs text-center text-muted-foreground">
                    <div className="truncate">
                      {statusText}
                    </div>
                  </div>
                ) : null}
                {!uploading && <button
                  className="absolute right-[-6px] top-[-4px] inline-flex size-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  onClick={() => removeAttachmentDraft(item.id)}
                  type="button"
                >
                  <X className="size-3.5" />
                </button>}

              </div>
            );
          })}
          <InputAttachmentUpload
            addAttachmentFiles={addAttachmentFiles}
            disabled={disabled}
          />
        </div>
        {/*
        <div className="flex justify-end">
          <button
            className="text-sm text-muted-foreground transition hover:text-foreground"
            onClick={clearAttachmentDrafts}
            type="button"
          >
            X
          </button>
        </div> */}
      </div>

      <PreviewAttachmentModal
        attachment={previewAttachment}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewId(null);
          }
        }}
        open={Boolean(previewAttachment)}
      />
    </>
  );
}
