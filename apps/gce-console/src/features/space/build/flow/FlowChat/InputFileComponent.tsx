import { locationContext } from "@/contexts/locationContext";
import { FileSearch2 } from "lucide-react";
import { useContext, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { workflowUploadPost } from "@/servers";
import { LoadIcon } from "@/components/bs-icons/loading";
import { Button } from "@gce/ui";
import { useToast } from "@/hooks/use-toast";

type InputFileComponentProps = {
  value?: string;
  onChange: (value: string | string[]) => void;
  onFileChange: (value: string | string[]) => void;
  disabled?: boolean;
  suffixes?: string[];
  fileTypes?: string[];
  placeholder?: string;
  editNode?: boolean;
  isSSO?: boolean;
  multiple?: boolean;
};

const uploadFileWithProgress = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<string> => {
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

  return shareFilePath;
};

export default function InputFileComponent({
  value = "",
  onChange,
  disabled,
  suffixes = [],
  fileTypes,
  placeholder = 'The current file is empty',
  onFileChange,
  editNode = false,
  multiple = false
}: InputFileComponentProps) {
  const [myValue, setMyValue] = useState(value);
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation("flow");
  useEffect(() => {
    if (disabled) {
      setMyValue("");
      onChange("");
      onFileChange("");
    }
  }, [disabled, onChange, onFileChange]);

  const normalizedSuffixes = suffixes.map((suffix) =>
    suffix.startsWith(".") ? suffix.toLowerCase() : `.${suffix.toLowerCase()}`
  );

  function checkFileType(fileName: string): boolean {
    if (!normalizedSuffixes.length) return true;
    return normalizedSuffixes.some((suffix) =>
      fileName.toLowerCase().endsWith(suffix)
    );
  }

  useEffect(() => {
    setMyValue(value);
  }, [value]);

  const { appConfig } = useContext(locationContext)
  const { message } = useToast()
  const checkFileSize = (file?: File) => {
    if (!file) return "";
    const maxSize = (appConfig.uploadFileMaxSize || 50) * 1024 * 1024;
    if (file.size > maxSize) {
      return `文件：${file.name} 超过 ${appConfig.uploadFileMaxSize} MB，已移除`
    }
    return ''
  }

  const handleButtonClick = () => {
    if (multiple) return batchUpload()
    // Create a file input element
    const input = document.createElement("input");
    input.type = "file";
    input.accept = normalizedSuffixes.join(",");
    input.style.display = "none"; // Hidden from view
    input.multiple = false; // Allow only one file selection

    input.onchange = (e: Event) => {
      setLoading(true);

      // Get the selected file
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        setLoading(false);
        return;
      }

      const errorMsg = checkFileSize(file)
      if (errorMsg) {
        message({
          variant: 'error',
          description: errorMsg
        })
        return setLoading(false);
      }
      if (!checkFileType(file.name)) {
        message({
          variant: 'error',
          description: t('chat.invalidFileType', {
            types: normalizedSuffixes.join(", ") || fileTypes?.join(", ") || "",
          }),
        })
        return setLoading(false);
      }
      // Check if the file type is correct
      // if (file && checkFileType(file.name)) {
      // Upload the file
      uploadFileWithProgress(file, () => { })
        .then((filePath) => {
          setMyValue(file.name);
          onChange(file.name);
          onFileChange(filePath);
        })
        .catch(() => {
          message({
            variant: 'error',
            description: t('chat.fileUploadFailed', { name: file.name }),
          })
        })
        .finally(() => setLoading(false));
      // } else {
      //   // Show an error if the file type is not allowed
      //   setErrorData({
      //     title:
      //       "请选择有效文件。只允许使用这些文件类型：",
      //     list: fileTypes,
      //   });
      //   setLoading(false);
      // }
    };

    // Trigger the file selection dialog
    input.click();
  };

  const batchUpload = () => {
    // Create a file input element
    const input = document.createElement("input");
    input.type = "file";
    input.accept = normalizedSuffixes.join(",");
    input.style.display = "none"; // Hidden from view
    input.multiple = true; // Allow multiple file selection

    input.onchange = (e: Event) => {
      setLoading(true);

      // Get the selected files
      const _files = (e.target as HTMLInputElement).files;

      if (_files && _files.length > 0) {
        const errorMsgs: string[] = []
        const files: File[] = []
        for (let i = 0; i < _files.length; i++) {
          const errorMsg = checkFileSize(_files[i])
          if (errorMsg) {
            errorMsgs.push(errorMsg)
            continue
          }
          if (!checkFileType(_files[i].name)) {
            errorMsgs.push(t('chat.fileTypeNotAllowed', { name: _files[i].name }))
            continue
          }
          files.push(_files[i])
        }

        if (errorMsgs.length) {
          message({
            variant: 'error',
            description: errorMsgs
          })
          // 文件都不符合要求 结束上传
          if (errorMsgs.length === _files.length) {
            return setLoading(false);
          }
        }

        const fileNames = Array.from(files).map(file => file.name); // Extract file names

        // Perform the upload for each file
        const uploadPromises = Array.from(files).map(file => {
          return uploadFileWithProgress(file, () => { })
        });

        // Wait for all file uploads to finish
        Promise.all(uploadPromises)
          .then((filePaths) => {
            // After all files are uploaded successfully, update the state
            setMyValue(fileNames.join(",")); // Join file names with commas
            onChange(fileNames); // Pass an array of file names
            onFileChange(filePaths); // Pass an array of file paths

            setLoading(false); // Hide loading state
          })
          .catch((error) => {
            console.error("Error occurred while uploading files", error);
            setLoading(false); // Hide loading state if an error occurs
          });
      } else {
        message({
          variant: 'error',
          description: t('chat.noFileSelected')
        })
        setLoading(false); // Hide loading state if no files were selected
      }
    };

    // Trigger the file selection dialog
    input.click();
  };



  return (
    <div className={disabled ? "input-component-div" : "w-full"}>
      <div className="input-file-component">
        <span
          onClick={handleButtonClick}
          className={
            editNode
              ? "input-edit-node input-dialog text-muted-foreground"
              : disabled
                ? "input-disable input-dialog input-primary"
                : "input-dialog input-primary text-muted-foreground"
          }
        >
          {myValue !== "" ? myValue : placeholder}
        </span>
        <Button size="icon" variant="ghost" onClick={handleButtonClick}>
          {!editNode && !loading && (
            <FileSearch2
              strokeWidth={1.5}
              className={
                (disabled ? " text-ring " : " hover:text-accent-foreground")
              }
            />
          )}
          {!editNode && loading && (<LoadIcon className="text-primary duration-300 pointer-events-none" />)}
        </Button>
      </div>
    </div>
  );
}
