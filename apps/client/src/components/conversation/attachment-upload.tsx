import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Spinner } from '@gce/ui'
import { Paperclip, X } from 'lucide-react'
import {
  splitAttachmentFileName,
  WORKSPACE_ATTACHMENT_ACCEPT,
} from '@/features/workspace/attachment'
import type { WorkspaceAttachmentDraft } from '@/features/workspace/types'
import SvgIcon from '@/components/common/svg-icon'
import MediaPreviewModal, { type MediaPreviewState } from './media-preview-modal'
import { cn } from '@/lib/utils'
import TooltipComp from '@/components/common/tooltip'

type AttachmentDraftListProps = {
  attachmentDrafts: WorkspaceAttachmentDraft[]
  removeAttachmentDraft: (id: string) => void
  retryAttachmentDraft: (id: string) => void
  clearAttachmentDrafts: () => void
}

// AttachmentDraftList: 负责渲染 Attachment Draft List 相关界面与交互。
export function AttachmentDraftList({
  attachmentDrafts,
  removeAttachmentDraft,
  retryAttachmentDraft,
  clearAttachmentDrafts,
}: AttachmentDraftListProps) {
  const { t } = useTranslation()
  const [activePreview, setActivePreview] = useState<MediaPreviewState | null>(
    null
  )
  const mediaPreviewMap = useMemo(() => {
    const next = new Map<string, string>()
    attachmentDrafts.forEach((item) => {
      if (!item.type?.startsWith('image/') && !item.type?.startsWith('video/'))
        return
      next.set(item.id, URL.createObjectURL(item.file))
    })
    return next
  }, [attachmentDrafts])
  useEffect(() => {
    if (activePreview && !mediaPreviewMap.has(activePreview.id)) {
      setActivePreview(null)
    }
  }, [activePreview, mediaPreviewMap])
  useEffect(() => {
    return () => {
      mediaPreviewMap.forEach((url) => {
        URL.revokeObjectURL(url)
      })
    }
  }, [mediaPreviewMap])

  // openMediaPreview: 控制 open Media Preview 相关交互状态。
  const openMediaPreview = (id: string, isVideo: boolean, name: string) => {
    const previewUrl = mediaPreviewMap.get(id)
    if (!previewUrl) return
    setActivePreview({
      id: id,
      url: previewUrl,
      isVideo,
      name,
    })
  }

  if (!attachmentDrafts.length) return null

  return (
    <div className='mb-3'>
      <div className='max-h-[200px]  overflow-y-auto pr-1 flex flex-wrap gap-2'>
        {attachmentDrafts.map((item) => {
          const isImage = item.type?.startsWith('image/') || false
          const isVideo = item.type?.startsWith('video/') || false
          const isUploading = item.uploadStatus === 'uploading'
          const isUploadFailed = item.uploadStatus === 'failed'
          const uploadProgress = item.uploadProgress ?? 0
          const previewUrl = mediaPreviewMap.get(item.id)
          const { baseName, extension } = splitAttachmentFileName(item.name)
          const btnClassName = 'inline-flex z-10 size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-regular transition hover:bg-layout hover:text-foreground'
          const removeIcon = <span
            className={btnClassName}
            onClick={(e) => { e.stopPropagation(); removeAttachmentDraft(item.id) }}
            title={t('page.workspace.input.removeAttachment')}
          >
            <X className='size-4' />
          </span>
          const uploading = (className = '') => {
            return /* isUploading */ isUploading ? (
              <p
                className={cn('absolute bg-muted/70 top-1/2 left-1/2 translate-x-[-50%] translate-y-[-50%] inline-flex flex-col items-center justify-center gap-0.5 text-[10px] leading-none text-text-regular', className)}
              >
                <Spinner className='size-3.5' />
                <span className='tabular-nums text-[10px] mt-[1px]'>{uploadProgress}%</span>
              </p>
            ) : null
          }
          const uploadingFailed = (className = '') => {
            return <>
              {/* isUploadFailed */ isUploadFailed ? (
                <button
                  type='button'
                  className={btnClassName + ' ' + ' hover:bg-muted/70 h-full w-full absolute bg-muted/80 top-1/2 left-1/2 translate-x-[-50%] translate-y-[-50%]  ' + className}
                  onClick={(event) => {
                    event.stopPropagation()
                    retryAttachmentDraft(item.id)
                  }}
                  title={item.uploadError || t('page.workspace.input.retryUpload')}
                >
                  <SvgIcon name="rebuild" size={16}></SvgIcon>
                  {/* {t('page.workspace.input.retryUpload')} */}
                </button>
              ) : null}
            </>
          }
          if (isImage || isVideo) {
            return (
              <button
                key={item.id}
                type='button'
                className='inline-flex overflow-hidden h-9 relative items-center gap-1 shrink-0 cursor-pointer rounded-[4px]  transition '
                onClick={(e) => { e.stopPropagation(); openMediaPreview(item.id, isVideo, item.name || 'preview') }
                }
                title={t('page.workspace.input.previewMedia')}
              >
                {isVideo ? (
                  <video
                    src={previewUrl}
                    className='size-9 rounded-lg object-cover'
                    muted
                    playsInline
                    preload='metadata'
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt={item.name}
                    className='size-9 rounded-lg object-cover'
                  />
                )}
                {uploading('size-9 left-0! translate-0! top-0! rounded-lg')}
                {uploadingFailed('size-9! left-0! translate-0! top-0!')}
                {removeIcon}
              </button>
            )
          }
          return (
            <div
              key={item.id}
              className='group relative h-9 flex w-[180px] min-w-0 items-center gap-2 rounded-[4px] border border-border/70 bg-background/90 p-2 transition hover:border-primary/30'
            >
              <div className='inline-flex size-5 shrink-0 items-center justify-center bg-layout text-text-regular'>
                {/* <FileText className='size-5' /> */}
                <SvgIcon name="text" size={28}></SvgIcon>
              </div>

              <div className='min-w-0 flex-1'>
                <p
                  className='flex min-w-0 items-center gap-0.5 text-sm text-foreground'
                  title={item.name}
                >
                  <span className='truncate'>{baseName}</span>
                  {extension ? (
                    <span className='shrink-0'>
                      {extension}
                    </span>
                  ) : null}
                </p>
                {uploading('w-full h-full')}
              </div>
              {uploadingFailed()}
              {removeIcon}



            </div>
          )
        })}
      </div>
      <MediaPreviewModal
        preview={activePreview}
        onClose={() => setActivePreview(null)}
      />
    </div>
  )
}

type AttachmentUploadButtonProps = {
  addAttachmentFiles: (files: File[] | FileList) => void
  disabled?: boolean
}

// AttachmentUploadButton: 负责渲染 Attachment Upload Button 相关界面与交互。
export function AttachmentUploadButton({
  addAttachmentFiles,
  disabled = false,
}: AttachmentUploadButtonProps) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  return (
    <>
      <input
        ref={fileInputRef}
        type='file'
        className='hidden'
        multiple
        accept={WORKSPACE_ATTACHMENT_ACCEPT}
        onChange={(event) => {
          if (event.target.files?.length) {
            addAttachmentFiles(event.target.files)
          }
          event.target.value = ''
        }}
      />
      <TooltipComp content={t('page.workspace.input.attachFile')}>
        <button
          type='button'
          className='inline-flex cursor-pointer items-center justify-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-60'
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled}

        >
          {/* <Paperclip className='size-4' /> */}
          <SvgIcon name="fujian" className='size-5 text-text-regular hover:text-primary'></SvgIcon>
          {/* {t('page.workspace.input.attachment')} */}
        </button>
      </TooltipComp>

    </>
  )
}
