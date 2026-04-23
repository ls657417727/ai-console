import { generateUUID } from "@/lib/flowCompatible";
import { locationContext } from "@/contexts/locationContext";
import { PaperclipIcon } from "lucide-react";
import { useContext, useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import ChatAttachmentPreview from "@/components/common/chat-attachment-preview";
import { useToast } from "@/hooks/use-toast";
import { knowledgeKnowledgeUploadPost } from "@/servers";

// @accepts '.png,.jpg'
type UploadResult = {
  filePath: string;
};

export type UploadedFileRef = {
  path: string;
  name: string;
};

type UploadingFile = {
  id: string;
  name: string;
  size: number;
  type: string;
  isUploading: boolean;
  progress: number;
  file: File;
  filePath?: string;
};

type ChatFilesProps = {
  v?: string;
  accepts?: string;
  disabled?: boolean;
  onChange: (files: UploadedFileRef[] | null) => void;
};

const uploadChatFile = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<UploadResult> => {
  const { data, error } = await knowledgeKnowledgeUploadPost(
    { file } as Parameters<typeof knowledgeKnowledgeUploadPost>[0],
    {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        const total = event.total ?? file.size;
        const progress = total ? Math.round((event.loaded / total) * 100) : 0;
        onProgress(progress);
      },
    }
  );

  const filePath = resolveUploadedFilePath(data);
  if (error || !filePath) {
    throw new Error("Chat file upload failed");
  }

  return { filePath };
};

const resolveUploadedFilePath = (data: unknown): string => {
  if (!data || typeof data !== "object") return "";
  const payload = data as Record<string, unknown>;
  const candidates = [
    payload.shareFilePath,
    payload.share_file_path,
    payload.filePath,
    payload.file_path,
    payload.objectName,
    payload.object_name,
  ];
  const path = candidates.find((item) => typeof item === "string");
  return typeof path === "string" ? path : "";
};

export default function ChatFiles({
  v: _v,
  accepts = "*",
  disabled = false,
  onChange,
}: ChatFilesProps) {
  const { t } = useTranslation('flow');
  const [files, setFiles] = useState<UploadingFile[]>([]);
  const [panelOpen, setPanelOpen] = useState(false);
  const filesRef = useRef<UploadingFile[]>([]);
  const remainingUploadsRef = useRef<number>(0);
  const { appConfig } = useContext(locationContext);
  // const fileAccepts = useMemo(() => appConfig.libAccepts.map((ext) => `.${ext}`), [appConfig.libAccepts]);
  const { message } = useToast();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fileSizeLimit = appConfig.uploadFileMaxSize * 1024 * 1024; // File size limit in bytes

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    const validFiles: Array<{ id: string; file: File }> = [];
    const invalidFiles: Array<{ id: string; file: File }> = [];

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    // Validate files based on file extensions
    selectedFiles.forEach((file) => {
      if (file.size <= fileSizeLimit) {
        validFiles.push({ id: generateUUID(6), file });
      } else {
        invalidFiles.push({ id: generateUUID(6), file });
      }
    });

    // Show invalid file toast
    if (invalidFiles.length > 0) {
      message({
        variant: 'info',
        description: invalidFiles.map((file) => t('chat.fileExceedRemoved', { name: file.file.name, size: appConfig.uploadFileMaxSize })),
      });
    }

    if (!validFiles.length) return;

    // Trigger onChange with null to indicate uploading state
    onChange(null);

    // Add valid files to state with initial progress
    const filesWithProgress: UploadingFile[] = validFiles.map(({ file, id }) => ({
      name: file.name,
      size: file.size,
      type: file.type,
      isUploading: true,
      progress: 0,
      id,
      file,
    }));

    setFiles(prevFiles => {
      const res = [...prevFiles, ...filesWithProgress];
      filesRef.current = res;
      return res;
    });
    setPanelOpen(true);

    // Keep track of the number of remaining uploads
    remainingUploadsRef.current = validFiles.length;

    // Create an array of promises to handle multiple file uploads concurrently
    const uploadPromises = validFiles.map(({ file, id }) => {
      return uploadChatFile(file, (progress) => {
        // Update progress for each file individually
        setFiles((prevFiles) => {
          const updatedFiles = prevFiles.map(f => {
            if (f.id === id) {
              return { ...f, progress }; // Update progress for the specific file
            }
            return f;
          });
          filesRef.current = updatedFiles;
          return updatedFiles;
        });
      }).then(response => {
        const filePath = response.filePath;
        filesRef.current = filesRef.current.map(f => {
          if (f.id === id) {
            return { ...f, isUploading: false, filePath, progress: 100 }; // Set progress to 100 when uploaded
          }
          return f;
        });
        setFiles(filesRef.current);

        remainingUploadsRef.current -= 1; // Decrease the remaining uploads count
        if (remainingUploadsRef.current === 0) {
          // Once all files are uploaded, trigger onChange with the file IDs
          const uploadedFileIds = filesRef.current
            .filter((file): file is UploadingFile & { filePath: string } => !!file.filePath)
            .map((file) => ({ path: file.filePath, name: file.name }));
          onChange(uploadedFileIds); // Pass the file IDs to onChange
        }
      }).catch(() => {
        // Handle upload failure
        message({
          variant: 'error',
          description: t('chat.fileUploadFailed', { name: file.name }),
        });
        handleFileRemove(file.name);
        remainingUploadsRef.current -= 1; // Decrease the remaining uploads count
        if (remainingUploadsRef.current === 0) {
          // If no files remain, trigger onChange immediately
          const uploadedFileIds = filesRef.current
            .filter((file): file is UploadingFile & { filePath: string } => !!file.filePath)
            .map((file) => ({ path: file.filePath, name: file.name }));
          onChange(uploadedFileIds);
        }
      });
    });

    // Wait for all files to finish uploading
    Promise.all(uploadPromises).then(() => {
      // Once all files are uploaded, trigger onChange with the file IDs
      const uploadedFileIds = filesRef.current
        .filter((file): file is UploadingFile & { filePath: string } => !!file.filePath)
        .map((file) => ({ path: file.filePath, name: file.name }));
      onChange(uploadedFileIds); // Pass the file IDs to onChange
    });
  };

  const handleFileRemove = (fileName: string) => {
    const res = filesRef.current.filter(file => file.name !== fileName);
    filesRef.current = res
    setFiles(res);

    // If we manually remove a file during upload, we decrease the remaining upload counter
    remainingUploadsRef.current = Math.max(remainingUploadsRef.current - 1, 0);

    if (remainingUploadsRef.current === 0) {
      // If no files remain, trigger onChange immediately
      const uploadedFileIds = filesRef.current
        .filter((file): file is UploadingFile & { filePath: string } => !!file.filePath)
        .map((file) => ({ path: file.filePath, name: file.name }));
      onChange(uploadedFileIds); // Trigger onChange with uploaded file IDs
    }
  };

  return (
    <div className=" z-10">
      {(
        <ChatAttachmentPreview
          open={panelOpen}
          title={t('chat.uploadAttachment')}
          files={files}
          parsingLabel={t('chat.fileParsingShort')}
          uploadingLabel={t('chat.uploadingShort')}
          emptyHint={t('chat.uploadAttachmentHint')}
          onClose={() => setPanelOpen(false)}
          onPick={!disabled ? () => fileInputRef.current?.click() : undefined}
          onRemove={(file) => handleFileRemove(file.name)}
          className="absolute bottom-full left-0 right-0 z-20"
        />
      )}

      {/* File Upload Button */}
      <button
        type="button"
        className={`absolute right-12 top-[calc(50%-16px)] inline-flex h-8 items-center gap-1 rounded-full border px-3 text-xs transition-colors ${disabled ? 'cursor-not-allowed border-border text-gray-400' : 'border-border bg-background-main-content text-foreground hover:border-[#b9c8ff] hover:bg-[#eef3ff] hover:text-[#1F6CFF]'}`}
        onClick={() => !disabled && setPanelOpen(true)}
      >
        <PaperclipIcon size={18} />
        <span>{t('chat.attachment')}</span>
      </button>

      {/* File Input */}
      <input
        type="file"
        ref={fileInputRef}
        multiple
        accept={accepts}
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
}
