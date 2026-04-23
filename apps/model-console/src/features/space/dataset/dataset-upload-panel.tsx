import { CloudUpload, FileText, Loader2, X } from "lucide-react";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { formatFileSize } from "./upload-options";
import type { DatasetUploadItem } from "./use-dataset-file-upload";

type DatasetUploadPanelProps = {
  uploadItems: DatasetUploadItem[];
  maxFileCount: number;
  accept?: string;
  acceptedTypesText: string;
  onFilesSelected: (files: FileList | File[]) => void | Promise<void>;
  onRemoveItem: (uid: string) => void;
  texts: {
    dropOrClickPrefix: string;
    clickUpload: string;
    supportedTypes: string;
    maxFiles: string;
    uploadFailed: string;
  };
  extraContent?: ReactNode;
};

export default function DatasetUploadPanel(props: DatasetUploadPanelProps) {
  const {
    accept,
    acceptedTypesText,
    extraContent,
    maxFileCount,
    onFilesSelected,
    onRemoveItem,
    texts,
    uploadItems,
  } = props;
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelectFiles = useCallback(
    (files?: FileList | null) => {
      if (!files?.length) return;
      void onFilesSelected(files);
    },
    [onFilesSelected]
  );

  return (
    <div className="space-y-3">
      <div
        className={`rounded-[10px] border border-dashed bg-white p-4 text-center transition-colors ${dragActive
          ? "border-[#165dff] bg-[#f5f7fe]"
          : "border-[rgba(0,0,0,0.1)]"
          }`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          setDragActive(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          handleSelectFiles(event.dataTransfer.files);
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          accept={accept}
          onChange={(event) => {
            handleSelectFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <div className="mb-2 flex justify-center">
          <div className="flex size-12 items-center justify-center rounded-[10px] bg-[#edf3ff]">
            <CloudUpload className="size-6 text-[#165dff]"></CloudUpload>
          </div>
        </div>
        <div className="text-[14px] text-[#22262b]">
          {texts.dropOrClickPrefix}
          <button
            type="button"
            className="text-[#165dff]"
            onClick={() => fileInputRef.current?.click()}
          >
            {texts.clickUpload}
          </button>
          <span className="ml-1 text-[#86909c]">
            ({uploadItems.length}/{maxFileCount})
          </span>
        </div>
        <div className="mt-2 text-[12px] leading-[18px] text-[#5f6873]">
          <div title={acceptedTypesText}>{texts.supportedTypes}</div>
          <div>{texts.maxFiles}</div>
          {extraContent ? <div className="mt-1">{extraContent}</div> : null}
        </div>
      </div>

      {uploadItems.length ? (
        <div className="flex flex-wrap gap-2">
          {uploadItems.map((item) => (
            <div
              key={item.uid}
              className={`inline-flex h-[36px] max-w-full items-center gap-2 rounded-[4px] border bg-white px-2 text-[13px] shadow-[0px_2px_8px_0px_rgba(0,0,0,0.06)] ${item.status === "error"
                ? "border-[#f53f3f]/40"
                : "border-[rgba(0,0,0,0.1)]"
                }`}
            >
              {item.status === "uploading" ? (
                <Loader2 className="size-4 animate-spin text-[#165dff]"></Loader2>
              ) : (
                <FileText className="size-4 text-[#5f6873]"></FileText>
              )}
              <span className="max-w-[260px] truncate text-[#22262b]">{item.name}</span>
              {item.status === "uploading" ? (
                <span className="text-[#999]">{item.progress}%</span>
              ) : item.status === "error" ? (
                <span className="text-[#f53f3f]">
                  {item.errorMessage || texts.uploadFailed}
                </span>
              ) : (
                <span className="text-[#999]">{formatFileSize(item.size)}</span>
              )}
              <button
                type="button"
                className="rounded p-1 text-[#999] hover:bg-[#f6f8fa] hover:text-[#5f6873]"
                onClick={() => onRemoveItem(item.uid)}
              >
                <X className="size-3"></X>
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
