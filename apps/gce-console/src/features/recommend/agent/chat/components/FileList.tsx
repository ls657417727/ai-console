import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Dialog, DialogContent } from '@gce/ui'
import {
  isImageAttachment,
  resolveAttachmentName,
  resolveAttachmentPreviewUrl,
} from '@/features/space/build/assistant/attachment-utils'
import type { AttachmentRef } from '../types'
import { FileIcon, FileTextIcon } from '@phosphor-icons/react'

type FileListProps = {
  files: AttachmentRef[]
}

type FileItemProps = {
  file: AttachmentRef
  fallbackName: string
}

const FileItem = ({ file, fallbackName }: FileItemProps) => {
  const fileName = resolveAttachmentName(file.raw ?? file, fallbackName)
  const previewUrl = isImageAttachment(file.raw ?? file)
    ? resolveAttachmentPreviewUrl(file.raw ?? file)
    : ''
  const canPreviewImage = Boolean(previewUrl)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewLoadFailed, setPreviewLoadFailed] = useState(false)

  useEffect(() => {
    setPreviewLoadFailed(false)
    setPreviewOpen(false)
  }, [previewUrl])

  if (!canPreviewImage) {
    return (
      <div className="flex items-center py-1 text-xs text-layout ">
        <FileTextIcon size={16} weight="fill" className='text-layout' />
        <span className="truncate ml-1">{fileName}</span>
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        disabled={previewLoadFailed}
        className="w-full py-1 text-left text-xs text-layout disabled:cursor-default "
        onClick={() => {
          if (previewLoadFailed) return
          setPreviewOpen(true)
        }}
      >
        <div className="mb-2 h-28 overflow-hidden rounded-sm bg-black/5 dark:bg-white/10">
          {!previewLoadFailed
            ? (
              <img
                src={previewUrl}
                alt={fileName}
                className="h-full w-full object-cover"
                onError={() => setPreviewLoadFailed(true)}
              />
            ) : (
              <div className="flex h-full items-center justify-center px-2 text-[11px] text-[#9CA3AF] dark:text-white/50">
                {fileName}
              </div>
            )}
        </div>
        <span className="block truncate">{fileName}</span>
      </button>
      {previewUrl && !previewLoadFailed && (
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="max-w-[90vw] border-none bg-transparent p-0 shadow-none sm:max-w-[90vw]">
            <img
              src={previewUrl}
              alt={fileName}
              className="max-h-[80vh] w-full rounded-sm object-contain"
              onError={() => setPreviewLoadFailed(true)}
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

export default function FileList({ files }: FileListProps) {
  const { t } = useTranslation('flow')
  if (!files.length) return null
  return (
    <div className="space-y-2">
      {files.map((file, index) => (
        <FileItem
          key={`${file.name || file.path || index}_${index}`}
          file={file}
          fallbackName={t('chat.attachment')}
        />
      ))}
    </div>
  )
}
