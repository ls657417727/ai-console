"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { X, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { axiosInstance as axios } from "@/servers/request/request";
import { cn } from "@/lib/utils";
import { GDropzone } from "@gce/ui";

// 引入 GDropzone 组件及其子组件

type Props = {
  filekey: string;
  value?: string;
  fileType?: string;
  limitSize?: number; // 字节, 默认 50MB
  uploadUrl?: string;
  accept?: string[];
  className?: string;
  preCheck?: (file: File) => Promise<{ valid: boolean; message?: string }>;
  onUpload?: (file: File) => void;
  onProgress?: (event: any) => void;
  onError?: (error: Error) => void;
  onSuccess?: (url: string, fileName: string, files: File[]) => void;
};

export default function UploadImage({
  value,
  filekey,
  uploadUrl,
  accept,
  limitSize = 50 * 1024 * 1024,
  className,
  preCheck,
  onSuccess,
  onError,
}: Props) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [url, setUrl] = useState<string | undefined>(value);

  // 用于同步给 GDropzone 内部 Context 的文件对象（主要用于 UI 状态同步）
  const [files, setFiles] = useState<File[]>([]);

  const normalizedAccept = useMemo(() => {
    if (!accept) return [];
    return accept
      .map((ext) => ext.replace(".", "").toLowerCase())
      .filter(Boolean);
  }, [accept]);

  const acceptLabel = useMemo(() => {
    if (!normalizedAccept.length) return "";
    return normalizedAccept.map((ext) => `.${ext}`).join(", ");
  }, [normalizedAccept]);

  useEffect(() => {
    setUrl(value);
  }, [value]);

  const getRejectedFile = (rejections?: unknown[]) => {
    if (!Array.isArray(rejections) || !rejections.length) return undefined;
    const first = rejections[0] as any;
    if (first instanceof File) return first;
    if (first?.file instanceof File) return first.file;
    return undefined;
  };

  const isFileTypeAllowed = (file: File) => {
    if (!normalizedAccept.length) return true;
    const suffix = file.name.split(".").pop()?.toLowerCase() || "";
    return suffix ? normalizedAccept.includes(suffix) : false;
  };

  // 处理文件上传逻辑
  const handleDrop = async (acceptedFiles: File[], rejections?: unknown[]) => {
    const rejectedFile = getRejectedFile(rejections);
    const file = acceptedFiles[0] ?? rejectedFile;
    if (!file) return;

    if (!isFileTypeAllowed(file)) {
      toast.error(`${file.name} ${t("uploadFile.fileNoMatched")} ${acceptLabel}`);
      return;
    }

    // 1. 大小校验 (也可以利用 GDropzone 的 maxSize)
    if (file.size > limitSize) {
      toast.error(`${file.name} ${t("uploadFile.sizeExceedsLimit")}`);
      return;
    }

    if (!acceptedFiles.length) return;

    // 2. 预校验
    if (preCheck) {
      try {
        const checkResult = await preCheck(file);
        if (checkResult?.valid === false) {
          toast.error(checkResult.message || t("uploadFile.preCheckFailed"));
          return;
        }
      } catch (err: any) {
        toast.error(err.message || t("uploadFile.preCheckError"));
        return;
      }
    }

    // 3. 上传逻辑
    const formData = new FormData();
    formData.append(filekey, file);

    try {
      if (uploadUrl) {
        const res: any = await axios.post(uploadUrl, formData);
        const newUrl = res.file_path;
        setUrl(newUrl);
        setFiles(acceptedFiles);
        onSuccess?.(newUrl, file.name, acceptedFiles);
      } else {
        // 无上传地址时生成本地预览
        const localUrl = URL.createObjectURL(file);
        setUrl(localUrl);
        setFiles(acceptedFiles);
        onSuccess?.("", file.name, acceptedFiles);
      }
    } catch (err: any) {
      onError?.(err);
      toast.error(t("uploadFile.uploadFailed"));
    }
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation(); // 阻止触发 Dropzone 的点击选择文件
    setUrl("");
    setFiles([]);
    onSuccess?.("", "", []);
  };

  // 格式化 accept 给 react-dropzone
  // 例如: ['png', 'jpg'] -> { 'image/*': ['.png', '.jpg'] }
  const dropzoneAccept = useMemo(() => {
    if (!accept) return { "image/*": [] };
    return { "image/*": accept.map((ext) => `.${ext.replace(".", "")}`) };
  }, [accept]);

  return (
    <GDropzone
      accept={dropzoneAccept}
      maxFiles={1}
      maxSize={limitSize}
      onDrop={handleDrop}
      src={files}
      className={cn(
        "group h-[100px] w-[100px] p-0 border-dashed hover:border-primary overflow-visible block",
        className
      )}
    >
      {/* 1. 已上传/预览状态 */}
      {url ? (
        <div className="relative w-full h-full group/preview">
          <img
            src={url}
            alt="preview"
            className="w-full h-full object-cover rounded-md"
          />
          {/* 删除按钮 */}
          <div
            className="absolute -top-2 -right-2 bg-background dark:text-gray-300 rounded-full p-1 cursor-pointer border border-border shadow-sm hover:bg-destructive hover:text-destructive-foreground transition-colors z-50"
            onClick={handleClear}
          >
            <X size={14} />
          </div>
        </div>
      ) : (
        /* 2. 未上传状态：复用 GDropzone 的 EmptyState 逻辑，或者自定义 */
        <div className="flex flex-col items-center justify-center gap-1">
          <Plus size={24} className="group-hover:text-primary transition-colors" />
          <p className="text-[12px] text-muted-foreground">
            {t("uploadFile.imageUpload")}
          </p>
        </div>
      )}
    </GDropzone>
  );
}
