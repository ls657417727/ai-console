import { datasetFileUploadPost } from "@/servers";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  formatFileSize,
  normalizeFileType,
  type DatasetUploadedFile,
} from "./upload-options";

export type DatasetUploadStatus = "uploading" | "success" | "error";

export type DatasetUploadItem = {
  uid: string;
  name: string;
  size: number;
  status: DatasetUploadStatus;
  progress: number;
  fileId?: string;
  errorMessage?: string;
};

type NotifyVariant = "warning" | "error" | "success";

export function generateDatasetFilePathId() {
  return `${Date.now()}${Math.random().toString(36).slice(2)}${Math.random()
    .toString(36)
    .slice(2)}${Math.random().toString(36).slice(2)}`;
}

type UseDatasetFileUploadOptions = {
  maxFileCount: number;
  maxFileSize: number;
  filePathId?: string;
  acceptedFileTypes?: string[];
  beforeUpload?: () => string | undefined;
  onNotify: (variant: NotifyVariant, description: string) => void;
  messages: {
    maxCount: (count: number) => string;
    fileTooLarge: (fileName: string, maxSizeText: string) => string;
    invalidFormat: (fileName: string) => string;
    uploadFailed: (error: unknown) => string;
  };
};

function extractUploadFileId(data: unknown) {
  const objectData = data as { result?: string } | undefined;
  const fromObject = objectData?.result;
  if (fromObject) return String(fromObject);
  if (typeof data === "string") return data;
  return "";
}

export function useDatasetFileUpload(options: UseDatasetFileUploadOptions) {
  const {
    acceptedFileTypes = [],
    beforeUpload,
    filePathId,
    maxFileCount,
    maxFileSize,
    messages,
    onNotify,
  } = options;
  const [uploadItems, setUploadItems] = useState<DatasetUploadItem[]>([]);
  const fallbackFilePathIdRef = useRef(generateDatasetFilePathId());
  const currentFilePathId = filePathId || fallbackFilePathIdRef.current;

  const acceptedTypeSet = useMemo(
    () =>
      new Set(
        acceptedFileTypes.map((item) => normalizeFileType(item)).filter(Boolean)
      ),
    [acceptedFileTypes]
  );

  const maxFileSizeText = useMemo(
    () => formatFileSize(maxFileSize),
    [maxFileSize]
  );

  const updateUploadItem = useCallback(
    (uid: string, updater: (item: DatasetUploadItem) => DatasetUploadItem) => {
      setUploadItems((prev) =>
        prev.map((item) => (item.uid === uid ? updater(item) : item))
      );
    },
    []
  );

  const uploadSingleFile = useCallback(
    async (file: File) => {
      const uid = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setUploadItems((prev) => [
        ...prev,
        {
          uid,
          name: file.name,
          size: file.size,
          status: "uploading",
          progress: 0,
        },
      ]);

      const { data, error } = await datasetFileUploadPost(
        { file },
        { filePathId: currentFilePathId },
        {
          onUploadProgress(progressEvent) {
            const percent = progressEvent.total
              ? Math.min(
                100,
                Math.round((progressEvent.loaded / progressEvent.total) * 100)
              )
              : 0;
            updateUploadItem(uid, (item) => ({
              ...item,
              progress: percent,
            }));
          },
        }
      );

      const fileId = extractUploadFileId(data);
      if (error || !fileId) {
        const uploadErrorMessage = messages.uploadFailed(error);
        updateUploadItem(uid, (item) => ({
          ...item,
          status: "error",
          progress: 0,
          errorMessage: uploadErrorMessage,
        }));
        onNotify("error", uploadErrorMessage);
        return;
      }

      updateUploadItem(uid, (item) => ({
        ...item,
        status: "success",
        progress: 100,
        fileId,
      }));
    },
    [currentFilePathId, messages, onNotify, updateUploadItem]
  );

  const uploadFiles = useCallback(
    async (incomingFiles: FileList | File[]) => {
      const files = Array.from(incomingFiles);
      if (!files.length) return;

      const beforeError = beforeUpload?.();
      if (beforeError) {
        onNotify("warning", beforeError);
        return;
      }

      const remainCount = maxFileCount - uploadItems.length;
      if (remainCount <= 0) {
        onNotify("warning", messages.maxCount(maxFileCount));
        return;
      }

      let filesToUpload = files;
      if (files.length > remainCount) {
        filesToUpload = files.slice(0, remainCount);
        onNotify("warning", messages.maxCount(maxFileCount));
      }

      const validFiles = filesToUpload.filter((file) => {
        const fileType = normalizeFileType(file.name.split(".").pop());
        if (file.size > maxFileSize) {
          onNotify("error", messages.fileTooLarge(file.name, maxFileSizeText));
          return false;
        }
        if (acceptedTypeSet.size && !acceptedTypeSet.has(fileType)) {
          onNotify("error", messages.invalidFormat(file.name));
          return false;
        }
        return true;
      });

      for (const file of validFiles) {
        await uploadSingleFile(file);
      }
    },
    [
      acceptedTypeSet,
      beforeUpload,
      maxFileCount,
      maxFileSize,
      maxFileSizeText,
      messages,
      onNotify,
      uploadItems.length,
      uploadSingleFile,
    ]
  );

  const removeUploadItem = useCallback((uid: string) => {
    setUploadItems((prev) => prev.filter((item) => item.uid !== uid));
  }, []);

  const clearUploadItems = useCallback(() => {
    setUploadItems([]);
  }, []);

  const hasUploadingFile = useMemo(
    () => uploadItems.some((item) => item.status === "uploading"),
    [uploadItems]
  );

  const successFiles = useMemo<DatasetUploadedFile[]>(
    () =>
      uploadItems
        .filter((item) => item.status === "success" && item.fileId)
        .map((item) => ({
          fileId: item.fileId as string,
          fileName: item.name,
          fileSizeBytes: item.size,
        })),
    [uploadItems]
  );

  return {
    uploadItems,
    hasUploadingFile,
    successFiles,
    uploadFiles,
    removeUploadItem,
    clearUploadItems,
  };
}
