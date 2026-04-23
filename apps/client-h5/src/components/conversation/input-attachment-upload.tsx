import { useRef } from "react";
import { Plus } from "lucide-react";
import { HOME_ATTACHMENT_ACCEPT } from "@/pages/home/attachment";

type InputAttachmentUploadProps = {
  disabled?: boolean;
  addAttachmentFiles: (files: File[] | FileList) => void;
};

export default function InputAttachmentUpload({
  disabled = false,
  addAttachmentFiles,
}: InputAttachmentUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <>
      <input
        accept={HOME_ATTACHMENT_ACCEPT}
        className="hidden"
        multiple
        onChange={(event) => {
          if (event.target.files?.length) {
            addAttachmentFiles(event.target.files);
          }
          event.target.value = "";
        }}
        ref={inputRef}
        type="file"
      />

      <button
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-sm text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        type="button"
      >
        {/* <Paperclip className="size-4" /> */}
        <Plus className="size-4" />
      </button>
    </>
  );
}
