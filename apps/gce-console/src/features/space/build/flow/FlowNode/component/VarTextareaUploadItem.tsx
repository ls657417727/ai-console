import { Button, Label, Badge } from "@gce/ui";
import { File, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import VarInput from "./VarInput";
import { workflowUploadPost } from "@/servers";
import type { NodeParamWithValue, ValidateRegistrar, VarLabelMap, VarValidateRegistrar } from "./types";

type UploadFile = {
  name: string;
  path: string;
  id?: string;
};

type VarTextareaUploadValue = {
  msg?: string;
  files: UploadFile[];
};

type VarTextareaUploadParam = NodeParamWithValue<VarTextareaUploadValue> & {
  varZh?: VarLabelMap;
};

type VarTextareaUploadProps = {
  nodeId: string;
  data: VarTextareaUploadParam;
  onChange: (value: VarTextareaUploadValue) => void;
  onValidate: ValidateRegistrar;
  onVarEvent?: VarValidateRegistrar;
};

export default function VarTextareaUploadItem({ nodeId, data, onChange, onValidate, onVarEvent }: VarTextareaUploadProps) {
  // console.log('data.value :>> ', data.value);
  const handleInputChange = (msg: string) => {
    onChange({ msg, files })
  }
  // Handle file upload
  const handleFilesChange = (updatedFiles: UploadFile[]) => {
    onChange({ msg: data.value?.msg, files: updatedFiles })
  };
  const { files, handleFileUpload, handleFileRemove } = useFileUpload(data.value?.files || [], handleFilesChange);

  const [error, setError] = useState(false)
  const { t } = useTranslation('flow')
  useEffect(() => {
    data.required && onValidate(() => {
      const filesCount = data.value?.files?.length ?? 0;
      if (!data.value?.msg?.trim() && filesCount === 0) {
        setError(true)
        return data.label + ' ' + t('required')
      }
      setError(false)
      return false
    })
    return () => onValidate(() => false)
  }, [data.value])

  return (
    <div className='node-item mb-4 nodrag' data-key={data.key}>
      <div className="flex justify-between items-center">
        <Label className="flex items-center atai-label">
          消息内容变量
        </Label>
        <Badge variant="outline" className="bg-[#E6ECF6] text-[#2B53A0]">{data.key}</Badge>
      </div>
      <VarInput
        error={error}
        placeholder={data.placeholder}
        itemKey={data.key}
        nodeId={nodeId}
        flowNode={data}
        value={data.value?.msg}
        onUpload={handleFileUpload}
        onChange={handleInputChange}
        onVarEvent={onVarEvent}
      >
        {/* Display uploaded images */}
        <div className="flex flex-wrap gap-4 p-2">
          {
            files.map((file, index) => (
              // /\.(jpg|jpeg|png|gif|bmp|webp)$/i.test(file.name.toLocaleLowerCase()) ?
              //     <div key={index} className="relative border rounded-sm size-12 my-2">
              //         <img src={file.path} alt="" className="object-cover w-12 h-12 rounded-sm" />
              //         <Button
              //             size="icon"
              //             variant="outline"
              //             className="p-0 size-5 rounded-full absolute right-[-10px] top-[-10px] bg-background"
              //             onClick={() => handleFileRemove(file.path)}
              //         >
              //             <X size={14} />
              //         </Button>
              //     </div> :
              <div className="max-w-56 relative flex rounded-sm border px-2 py-1 items-center gap-2 bg-muted">
                <File className="min-w-5" />
                <div className="max-w-full flex-1 pr-4">
                  <p className="w-full font-bold truncate">{file.name}</p>
                  {/* <span>{file.path.split('.')[1]}</span> */}
                </div>
                <Button
                  size="icon"
                  variant="outline"
                  className="p-0 size-5 rounded-full absolute right-[-10px] top-[-10px] bg-background"
                  onClick={() => handleFileRemove(file.path)}><X size={14} /></Button>
              </div>
            ))
          }
        </div>
      </VarInput>
    </div>
  );
}

export const useFileUpload = (_files: UploadFile[], onFilesChange?: (files: UploadFile[]) => void) => {
  const [files, setFiles] = useState<UploadFile[]>(_files);
  const [loading, setLoading] = useState(false);

  const releaseObjectUrl = (path: string) => {
    if (typeof path === 'string' && path.startsWith('blob:')) {
      URL.revokeObjectURL(path);
    }
  };

  // Handle file upload
  const handleFileUpload = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/markdown,text/html,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/msword,application/vnd.ms-powerpoint,.png,.jpg,.jpeg"; // Restrict to images
    input.style.display = "none";
    input.multiple = false;

    input.onchange = (e: Event) => {
      setLoading(true);

      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        uploadFileWithProgress(file, (progress) => {
          console.log("Upload Progress:", progress);
        }).then(res => {
          setLoading(false);
          const newFiles = [...files, { name: file.name, path: res.fileUrl, id: res.fileId }];
          setFiles(newFiles);
          onFilesChange?.(newFiles);
        }).catch(err => {
          setLoading(false);
          console.error("Upload error:", err);
        });
      }
    };

    input.click(); // Trigger file input
  };

  // Handle file removal
  const handleFileRemove = (filePath: string) => {
    const removedFile = files.find(file => file.path === filePath);
    if (removedFile) {
      releaseObjectUrl(removedFile.path);
    }
    const newFiles = files.filter(file => file.path !== filePath);
    setFiles(newFiles);
    onFilesChange?.(newFiles);
  };

  return {
    files,
    loading,
    handleFileUpload,
    handleFileRemove,
  };
};

const uploadFileWithProgress = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<{ fileId: string; fileUrl: string }> => {
  const { data, error } = await workflowUploadPost(
    { file } as Parameters<typeof workflowUploadPost>[0],
    {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        const total = event.total ?? file.size;
        const progress = total ? Math.round((event.loaded / total) * 100) : 0;
        onProgress(progress);
      },
    }
  );

  const payload = data as Record<string, unknown> | undefined;
  const nestedPayload = payload?.data as Record<string, unknown> | undefined;
  const shareFilePath = [payload?.shareFilePath, nestedPayload?.shareFilePath].find(
    (item): item is string => typeof item === "string" && item.length > 0
  );

  if (error || !shareFilePath) {
    throw new Error("File upload failed");
  }
  return { fileId: "", fileUrl: shareFilePath };
};
