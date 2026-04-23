import { useDropzone } from "react-dropzone";
import { useTranslation } from "react-i18next";
import { useToast } from "@/hooks/use-toast";
import { cn as cname } from "@/lib/utils";
import { axiosInstance as axios } from "@/servers/request/request";
import { CircleMinus, CloudUpload } from "lucide-react";
import { useEffect, useState } from "react";

const formatLimitSize = (limitSize: number) => {
  if (limitSize >= 1024) {
    const sizeInG = limitSize / 1024;
    return `${Number.isInteger(sizeInG) ? sizeInG : sizeInG.toFixed(1)}G`;
  }

  return `${limitSize}M`;
};

type Props = {
  filekey: string,
  fileList?: any[],
  limitSize?: number,
  /**__APP_ENV__.BASE_URL + '/api/v1/knowledge/upload' */
  uploadUrl?: string,
  multiple?: boolean,
  accept?: string[],
  className?: string,
  fileNameClassName?: string,
  hideFileList?: boolean,
  preCheck?: Function,
  onUpload?: Function,
  onProgress?: Function,
  onError?: Function,
  onSuccess?: Function
}
//上传模型的组件，维护模型文件后续可能分片上传
export default function UploadModel({ filekey, fileList = undefined, limitSize = 50, uploadUrl, multiple = false, accept = ['xlsx'], className = '', fileNameClassName = 'text-green-500 dark:text-white', hideFileList = false, preCheck = undefined, onUpload = undefined, onProgress = undefined, onError = undefined, onSuccess = undefined }: Props) {
  const { t } = useTranslation();
  const { toast, message } = useToast()
  const accepts = accept.map(ele => '.' + ele).join(',')
  const limitSizeText = formatLimitSize(limitSize)
  const [successFiles, setSuccessFiles] = useState<any[]>([])
  const onDrop = async (acceptedFiles: any[]) => {
    const sizeLimit = limitSize * 1024 * 1024;
    const errorFile: any[] = [];
    const files: any[] = []
    // 校验大小
    acceptedFiles.forEach(file => {
      file.size < sizeLimit ?
        files.push(file) :
        errorFile.push({
          name: file.name,
          type: 'size'
        });
      const fileSuffix = file.name.substring(file.name.lastIndexOf('.') + 1)
      if (!accept.includes(fileSuffix)) {
        errorFile.push({
          name: file.name,
          type: 'fileSuffix'
        });
      }
    });
    errorFile.length && message({
      // variant:'warning',
      // title: t('common.tip'),
      description: errorFile.map(ele => {
        if (ele.type === 'size') {
          return `${t('uploadFile.file')}: ${ele.name} ${t('uploadFile.sizeExceedsLimit')} ${limitSizeText}`
        } else if (ele.type === 'fileSuffix') {
          return `${t('uploadFile.file')}: ${ele.name} ${t('uploadFile.fileNoMatched')} ${accept.map((item) => '.' + item).join(', ')}`
        }
      }) as string[]
    });
    if (!files.length || errorFile.length) return
    // 执行预校验（如果提供了preCheck函数）
    if (preCheck) {
      try {
        const checkResult = await preCheck(files[0]);
        if (checkResult?.valid === false) {
          message({
            // title: t('common.tip'),
            description: checkResult.message || t('uploadFile.preCheckFailed'),
          });
          return;
        }
      } catch (error: any) {
        message({
          // title: t('common.tip'),
          description: error.message || t('uploadFile.preCheckError'),
        });
        return;
      }
    }

    const formData = new FormData();
    files.forEach((file) => {
      formData.append(filekey, file);
    })

    if (uploadUrl) {
      const res: any = await axios.post(uploadUrl, formData);
      onSuccess?.(res.file_path, files[0].name, files)
      setSuccessFiles([files])
    } else {
      onSuccess?.('', files[0].name, files)
      setSuccessFiles(files)
    }
  }
  useEffect(() => {
    if (fileList !== undefined) {
      setSuccessFiles(fileList)
    }
  }, [fileList])
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    // accept: {
    //     'application/*': accept.map(str => `.${str}`)
    // },
    multiple: multiple,
    useFsAccessApi: false,
    onDrop
  });

  const removeFile = (removeFile: any) => {
    successFiles.some((file, index) => {
      if (removeFile.name === file.name && removeFile.size === file.size && removeFile.lastModified === file.lastModified) {
        successFiles.splice(index, 1);
        return true
      }
    })
    onSuccess?.('', '', successFiles)
    setSuccessFiles([...successFiles])

  }
  return (
    <>
      <div {...getRootProps()} className={cname('group min-h-[220px] border border-dashed rounded-md flex flex-col justify-center items-center cursor-pointer gap-3 hover:border-primary', className)}>
        <input {...getInputProps()} accept={accepts} />
        <div className="text-gray-500 dark:text-white group-hover:text-primary">
          <CloudUpload size={60} className="text-gray-500 dark:text-white"></CloudUpload>
        </div>
        <div className="text-center text-gray-400 text-sm dark:text-white">
          {isDragActive ? <p>{t('uploadFile.dropFileHere')}</p> : <p >{t('uploadFile.clickOrDragHere')}</p>}
          <p>
            {t('common.surport')}{accept.map((ele) => '.' + ele).join(', ')}{t('uploadFile.suffiexFile')}
          </p>
          <p>
            {t('uploadFile.singleFileNoMore')} {limitSizeText}
          </p>
        </div>
      </div>
      {!hideFileList && (successFiles.length > 0 ? successFiles.map((file, index) => {
        return <div key={index} className="flex justify-between items-center my-2 px-6 w-full text-gray-700 text-sm dark:text-white">
          <div className={cname("whitespace-nowrap overflow-hidden p-0 text-ellipsis w-[calc(100%-30px)]", fileNameClassName)}>{file.name}</div>
          <CircleMinus size={14} onClick={(e) => {
            e.stopPropagation()
            removeFile(file)
          }}></CircleMinus>
        </div>
      }) : '')}
    </>
  )
};
