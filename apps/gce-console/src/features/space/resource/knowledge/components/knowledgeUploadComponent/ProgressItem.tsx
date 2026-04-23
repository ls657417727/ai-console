// @ts-nocheck
import { FileIcon } from "@/components/bs-icons/file";
import { Button, QuestionTooltip } from "@gce/ui";
import { uploadFileApi } from "../../api";
import { cn } from "@/lib/utils";
import { CheckCircle2Icon, RefreshCw, RotateCw, XCircle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Progress, ProgressStatus } from ".";

export default function ProgressItem({ analysis = false, item, onResulte, onDelete }: {
  analysis: boolean,
  item: Progress,
  onResulte?: (id: string, res: any) => void
  onDelete?: (id: string) => void
}) {
  const [progress, setProgress] = useState(analysis ? 100 : 0)
  const [retrying, setRetrying] = useState(false)
  const abortControllerRef = useRef(null)

  const pickFirstNonEmptyString = (...candidates: any[]) => {
    for (const val of candidates) {
      if (typeof val === 'string' && val.length > 0) return val
    }
    return ''
  }

  // 上传接口返回字段在不同环境可能是 file_path / filePath / object_name 等，做一次兼容归一。
  const resolveUploadFilePath = (res: any) => {
    if (!res) return ''
    if (typeof res === 'string') return res
    return pickFirstNonEmptyString(
      res?.shareFilePath,
      res?.sharefilepath,
      res?.data?.shareFilePath,
      res?.data?.sharefilepath,
      res?.share_file_path,
      res?.data?.share_file_path,
      res?.file_path,
      res?.filePath,
      res?.data?.file_path,
      res?.data?.filePath,
      res?.object_name,
      res?.objectName,
      res?.data?.object_name,
      res?.data?.objectName,
    )
  }

  const resolveUploadFileName = (res: any, fallback?: string) => {
    if (!res || typeof res === 'string') return fallback || ''
    return pickFirstNonEmptyString(
      res?.fileName,
      res?.file_name,
      res?.filename,
      res?.data?.fileName,
      res?.data?.file_name,
      res?.data?.filename,
      fallback
    )
  }

  const uploadApi = async (item) => {
    // 如果已有未完成的请求，先取消
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    uploadFileApi({
      fileKey: 'file',
      file: item.file,
      onProgress: (progress) => {
        setProgress(progress)
      },
      onFinish: (res) => {
        console.log('上传结果 :>> ', item.fileName, res);
        const filePath = resolveUploadFilePath(res)
        const uploadFileName = resolveUploadFileName(res, item.fileName)
        setProgress(100)
        onResulte(item.id, {
          id: item.id,
          fileName: item.fileName,
          uploadFileName,
          shareFilePath: filePath,
          file_path: filePath,
        })
        setRetrying(false)
      },
      onFail: (err) => {
        console.log('上传失败 :>> ', item.fileName);
        setProgress(100)
        onResulte(item.id, {
          id: item.id,
          fileName: item.fileName,
          uploadFileName: '',
          shareFilePath: '',
          file_path: '',
        })
        setRetrying(false)
      },
      onAbort: (abort) => {
        abortControllerRef.current = abort
      }
    })
  }

  useEffect(() => {
    if (item.progress === ProgressStatus.Uploading) {
      console.log('开始上传 :>> ', item.fileName, item.id);
      uploadApi(item)
    }
  }, [item.progress])

  const extension = useMemo(() => {
    return item.fileName.split('.').pop().toLowerCase() || 'txt';
  }, [item.fileName])

  const handleCancel = () => {
    if (abortControllerRef.current) {
      console.log('取消上传 :>> ', item.id);
      abortControllerRef.current.abort();
    }
    onDelete(item.id)
  }

  const analysisStatusIcon = (item) => {
    if (!analysis) return
    if (item.progress === ProgressStatus.Await) {
      return <RotateCw size={18} className=" text-primary animate-spin" />
    } else if (item.reason) {
      return <QuestionTooltip error content={item.reason} />
    } else {
      return <CheckCircle2Icon size={18} className=" text-primary" />
    }
  }

  return (
    <div className={cn(
      "border border-primary/20 rounded-xl cursor-pointer hover:border-primary/80 hover:shadow-lg relative overflow-hidden",
      // { "border-[#A8A8A8]/40": item.error && !retrying },
      { "border-red-500": item.reason },
      { "hover:border-red-500": item.error && !retrying }
    )}>
      <div className={cn(
        "absolute h-full",
        {
          "bg-primary/20": (!item.error || retrying) && progress !== 100,
          "animate-pulse": progress !== 100 && !item.error,
          "bg-red-500/10": item.reason || (item.error && !retrying)
        }
      )} style={{ width: `${progress}%` }}></div>
      <div className="group flex gap-2 p-2 items-center relative z-10">
        <FileIcon type={extension} className="size-[30px] min-w-[30px]" />
        <div className="progress-item__title flex-grow min-w-0">
          <span className="progress-item__title__name truncate block w-full pr-4">{item.fileName}</span>
        </div>
        <div className="ml-auto flex opacity-0 group-hover:opacity-100">
          {item.error && !analysis &&
            <Button
              size="icon"
              className="size-8"
              variant="ghost"
              onClick={() => {
                uploadApi(item);
                setRetrying(true);
              }}
            ><RefreshCw size={16} /></Button>
          }
          {onDelete && <Button
            size="icon"
            className="size-8"
            variant="ghost"
            onClick={handleCancel}
          ><XCircle size={16} /></Button>}
        </div>
        {analysisStatusIcon(item)}
      </div>
    </div>
  )
};
