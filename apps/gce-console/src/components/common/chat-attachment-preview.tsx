import { useEffect, useMemo, useState } from 'react'
import { Button } from '@gce/ui'
import { FileText, LoaderCircle, Plus, Upload, X } from 'lucide-react'
import { cn, getFileExtension } from '@/lib/utils'
import {
  isImageAttachment,
  resolveAttachmentPreviewUrl,
} from '@/features/space/build/assistant/attachment-utils'

export type ChatAttachmentPreviewItem = {
  id: string
  name: string
  size: number
  progress: number
  isUploading: boolean
  type?: string
  file?: File
  path?: string
  filePath?: string
}

type ChatAttachmentPreviewProps = {
  open: boolean
  title: string
  files: ChatAttachmentPreviewItem[]
  className?: string
  parsingLabel: string
  uploadingLabel: string
  emptyHint: string
  onClose?: () => void
  onPick?: () => void
  onRemove?: (file: ChatAttachmentPreviewItem) => void
}

const formatFileSize = (size: number) => {
  let fileSize = size
  const units = ['B', 'KB', 'MB', 'GB']
  let index = 0

  while (fileSize >= 1024 && index < units.length - 1) {
    fileSize /= 1024
    index += 1
  }

  return `${fileSize.toFixed(2)} ${units[index]}`
}

function AttachmentPreviewCard({
  file,
  parsingLabel,
  uploadingLabel,
  onRemove,
}: {
  file: ChatAttachmentPreviewItem
  parsingLabel: string
  uploadingLabel: string
  onRemove?: (file: ChatAttachmentPreviewItem) => void
}) {
  const previewSource = useMemo(() => {
    if (file.file) return URL.createObjectURL(file.file)
    return resolveAttachmentPreviewUrl({
      name: file.name,
      type: file.type,
      path: file.path,
      filePath: file.filePath,
    })
  }, [file.file, file.filePath, file.name, file.path, file.type])
  const canPreviewImage = isImageAttachment({
    name: file.name,
    type: file.type,
    path: file.path,
    filePath: file.filePath,
  }) && Boolean(previewSource)
  const [previewUrl, setPreviewUrl] = useState('')

  useEffect(() => {
    if (!canPreviewImage) {
      setPreviewUrl('')
      return undefined
    }
    setPreviewUrl(previewSource)

    return () => {
      if (file.file && previewSource) {
        URL.revokeObjectURL(previewSource)
      }
    }
  }, [canPreviewImage, file.file, previewSource])

  return (
    <div className='group relative'>
      <div className='border-b1 bg-background dark:bg-layout flex h-[72px] max-w-[220px] min-w-[180px] items-center gap-2 rounded-[8px] border px-2 py-2'>
        <div className='bg-layout flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[6px]'>
          {canPreviewImage && previewUrl ? (
            <img
              src={previewUrl}
              alt={file.name}
              className='h-full w-full object-cover'
            />
          ) : (
            <FileText
              className='size-5 text-[#6b7280]'
              strokeWidth={2.1}
            />
          )}
        </div>
        <div className='text-text-primary min-w-0 flex-1 text-[13px]'>
          <p className='truncate'>{file.name}</p>
          <div className='text-text-hint mt-1 flex items-center gap-1 text-[12px]'>
            {file.isUploading ? (
              <>
                <LoaderCircle className='size-3 animate-spin' strokeWidth={2.2} />
                <span>
                  {file.progress === 100 ? parsingLabel : `${uploadingLabel} ${file.progress}%`}
                </span>
              </>
            ) : (
              <span>{`${getFileExtension(file.name)} ${formatFileSize(file.size)}`}</span>
            )}
          </div>
        </div>
      </div>
      {onRemove ? (
        <Button
          type='button'
          variant='outline'
          size='icon-sm'
          onClick={() => onRemove(file)}
          className='border-b1 bg-background dark:bg-layout text-text-regular absolute -top-2 -right-2 size-5 rounded-full border opacity-0 shadow-sm transition-opacity group-hover:opacity-100 dark:shadow-none'
        >
          <X className='size-3' strokeWidth={2.2} />
        </Button>
      ) : null}
    </div>
  )
}

export default function ChatAttachmentPreview({
  open,
  title,
  files,
  className,
  parsingLabel,
  uploadingLabel,
  emptyHint,
  onClose,
  onPick,
  onRemove,
}: ChatAttachmentPreviewProps) {
  const hasFiles = files.length > 0

  return (
    <div
      className={cn(
        'grid transition-all duration-300 ease-in-out',
        open
          ? 'mb-3 grid-rows-[1fr] opacity-100'
          : 'pointer-events-none mb-0 grid-rows-[0fr] opacity-0',
        className
      )}
    >
      <div className='overflow-hidden rounded-[24px] border border-border bg-background-main-content shadow-[0_8px_24px_rgba(15,23,42,0.06)]'>
        <div className='border-b1 text-text-primary flex items-center justify-between border-b px-3 py-2 text-[14px] font-medium'>
          <span>{title}</span>
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            onClick={onClose}
            className='text-text-regular hover:text-text-primary size-6 rounded-[4px] hover:bg-[#f2f5fb] dark:hover:bg-[#253252]'
          >
            <X className='size-3.5' strokeWidth={2.2} />
          </Button>
        </div>

        <div className='px-3 py-3'>
          {hasFiles ? (
            <div className='flex flex-wrap items-center gap-2'>
              {files.map((file) => (
                <AttachmentPreviewCard
                  key={file.id}
                  file={file}
                  parsingLabel={parsingLabel}
                  uploadingLabel={uploadingLabel}
                  onRemove={onRemove}
                />
              ))}

              <button
                type='button'
                onClick={onPick}
                className='border-b1 bg-background dark:bg-layout text-text-hint hover:text-text-regular flex h-[72px] w-[72px] cursor-pointer items-center justify-center rounded-[8px] border border-dashed transition-colors hover:border-[#b8c7e8]'
              >
                <Plus className='size-5' strokeWidth={2.1} />
              </button>
            </div>
          ) : (
            <button
              type='button'
              onClick={onPick}
              className='border-b1 bg-background dark:bg-layout text-text-regular flex h-[108px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed transition-colors hover:border-[#b8c7e8] hover:bg-[#fafcff] dark:hover:bg-[#202636]'
            >
              <Upload className='size-6' strokeWidth={2.1} />
              <div className='text-center text-[13px] leading-5'>
                <p className='text-text-primary font-medium'>{title}</p>
                <p className='text-text-hint'>{emptyHint}</p>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
