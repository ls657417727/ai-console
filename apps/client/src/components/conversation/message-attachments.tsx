import { useCallback, useEffect, useMemo, useState } from 'react'
import { Download, FileText, Play } from 'lucide-react'
import appConfig from '@/config/app'
import { getApiBaseURL } from '@/lib/base-ur'
import { getToken } from '@/lib/token'
import { cn } from '@/lib/utils'
import type { WorkspaceAttachmentPreview } from '@/features/workspace/types'
import MediaPreviewModal, { type MediaPreviewState } from './media-preview-modal'
import SvgIcon from '@/components/common/svg-icon'
import { splitAttachmentFileName } from '@/features/workspace/attachment'
import { useTranslation } from 'react-i18next'

type MessageAttachmentsProps = {
  attachments?: WorkspaceAttachmentPreview[]
  alignRight?: boolean
}

// formatFileSize: 解析并规范化 format File Size 数据。
const formatFileSize = (size?: number) => {
  if (!size || size <= 0) return ''
  const units = ['B', 'KB', 'MB', 'GB']
  let next = size
  let unit = 0
  while (next >= 1024 && unit < units.length - 1) {
    next /= 1024
    unit += 1
  }
  return `${next.toFixed(next >= 100 || unit === 0 ? 0 : 1)} ${units[unit]}`
}

// getFileExtension: 读取并返回 get File Extension 结果。
const getFileExtension = (name?: string) => {
  if (!name) return 'FILE'
  const plainName = stripQueryHash(name)
  const segments = plainName.split('.')
  if (segments.length < 2) return 'FILE'
  const ext = (segments.pop() || '').trim()
  return ext ? ext.slice(0, 5).toUpperCase() : 'FILE'
}

const IMAGE_EXTENSION_PATTERN = /\.(png|jpe?g|gif|webp|bmp|svg|ico|heic|heif)$/i
const VIDEO_EXTENSION_PATTERN = /\.(mp4|mov|m4v|webm|ogg|ogv|avi|mkv|3gp)$/i

// resolveRawAttachmentUrl: 处理 resolve Raw Attachment Url 相关业务逻辑。
const resolveRawAttachmentUrl = (item: WorkspaceAttachmentPreview) =>
  item.url || item.path || ''

// isAbsoluteUrl: 判断 is Absolute Url 条件是否成立。
const isAbsoluteUrl = (value: string) => /^https?:\/\//i.test(value)
// stripQueryHash: 处理 strip Query Hash 相关业务逻辑。
const stripQueryHash = (value: string) => value.split('#')[0].split('?')[0]
// resolveExtensionTarget: 处理 resolve Extension Target 相关业务逻辑。
const resolveExtensionTarget = (value: string) => {
  if (!value) return ''
  const sanitized = stripQueryHash(value.trim())
  if (!sanitized) return ''
  if (isAbsoluteUrl(sanitized)) {
    try {
      return new URL(sanitized).pathname || sanitized
    } catch {
      return sanitized
    }
  }
  return sanitized
}
// hasMediaExtension: 判断 has Media Extension 条件是否成立。
const hasMediaExtension = (pattern: RegExp, value: string) => {
  const target = resolveExtensionTarget(value)
  return Boolean(target && pattern.test(target))
}

// isImageAttachment: 判断 is Image Attachment 条件是否成立。
const isImageAttachment = (item: WorkspaceAttachmentPreview, rawUrl: string) =>
  Boolean(
    item.type?.startsWith('image/') ||
    item.file?.type?.startsWith('image/') ||
    hasMediaExtension(IMAGE_EXTENSION_PATTERN, item.name || '') ||
    hasMediaExtension(IMAGE_EXTENSION_PATTERN, rawUrl)
  )

// isVideoAttachment: 判断 is Video Attachment 条件是否成立。
const isVideoAttachment = (item: WorkspaceAttachmentPreview, rawUrl: string) =>
  Boolean(
    item.type?.startsWith('video/') ||
    item.file?.type?.startsWith('video/') ||
    hasMediaExtension(VIDEO_EXTENSION_PATTERN, item.name || '') ||
    hasMediaExtension(VIDEO_EXTENSION_PATTERN, rawUrl)
  )

// resolveAttachmentUrl: 处理 resolve Attachment Url 相关业务逻辑。
const resolveAttachmentUrl = (rawUrl: string) => {
  if (!rawUrl) return ''
  if (
    rawUrl.startsWith('blob:') ||
    rawUrl.startsWith('data:') ||
    isAbsoluteUrl(rawUrl)
  ) {
    return rawUrl
  }

  const base = getApiBaseURL() || ''
  if (base && isAbsoluteUrl(base)) {
    return new URL(rawUrl, base).toString()
  }

  if (base.startsWith('/')) {
    if (rawUrl.startsWith('/')) return rawUrl
    return `${base.replace(/\/$/, '')}/${rawUrl.replace(/^\//, '')}`
  }

  if (rawUrl.startsWith('/')) return rawUrl
  return `/${rawUrl}`
}

// MessageAttachments: 负责渲染 Message Attachments 相关界面与交互。
export default function MessageAttachments({
  attachments,
  alignRight = false,
}: MessageAttachmentsProps) {
  const [previewMap, setPreviewMap] = useState<Record<string, string>>({})
  const [activePreview, setActivePreview] = useState<MediaPreviewState | null>(null)
  const {t} = useTranslation()
  const mediaCandidates = useMemo(
    () =>
      (attachments || []).filter((item) =>
        isImageAttachment(item, resolveRawAttachmentUrl(item)) ||
        isVideoAttachment(item, resolveRawAttachmentUrl(item))
      ),
    [attachments]
  )

  useEffect(() => {
    if (!attachments?.length) {
      setPreviewMap({})
      return
    }

    let disposed = false
    const createdObjectUrls: string[] = []

    // loadPreviews: 执行 load Previews 相关请求或数据操作。
    const loadPreviews = async () => {
      const nextEntries = await Promise.all(
        mediaCandidates.map(async (item) => {
          if (item.file) {
            const objectUrl = URL.createObjectURL(item.file)
            createdObjectUrls.push(objectUrl)
            return [item.id, objectUrl] as const
          }

          const resolved = resolveAttachmentUrl(resolveRawAttachmentUrl(item))
          if (!resolved) return [item.id, ''] as const
          if (resolved.startsWith('blob:') || resolved.startsWith('data:')) {
            return [item.id, resolved] as const
          }

          try {
            const token = getToken() || ''
            const response = await fetch(resolved, {
              headers: token
                ? {
                  [appConfig.localStorage.tokenKey]: token,
                }
                : undefined,
              credentials: 'include',
            })
            if (!response.ok) {
              return [item.id, resolved] as const
            }
            const blob = await response.blob()
            const objectUrl = URL.createObjectURL(blob)
            createdObjectUrls.push(objectUrl)
            return [item.id, objectUrl] as const
          } catch {
            return [item.id, resolved] as const
          }
        })
      )

      if (disposed) return
      setPreviewMap(Object.fromEntries(nextEntries))
    }

    void loadPreviews()

    return () => {
      disposed = true
      createdObjectUrls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [attachments, mediaCandidates])

  // triggerDownload: 处理 trigger Download 相关业务逻辑。
  const triggerDownload = (url: string, name: string) => {
    const link = document.createElement('a')
    link.href = url
    link.download = name || 'attachment'
    link.rel = 'noreferrer'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const downloadAttachment = useCallback(async (item: WorkspaceAttachmentPreview) => {
    const rawUrl = resolveRawAttachmentUrl(item)
    const resolved = resolveAttachmentUrl(rawUrl)
    if (!resolved) return

    if (item.file) {
      const objectUrl = URL.createObjectURL(item.file)
      triggerDownload(objectUrl, item.name || item.file.name || 'attachment')
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
      return
    }

    if (resolved.startsWith('blob:') || resolved.startsWith('data:')) {
      triggerDownload(resolved, item.name || 'attachment')
      return
    }

    try {
      const token = getToken() || ''
      const response = await fetch(resolved, {
        headers: token
          ? {
            [appConfig.localStorage.tokenKey]: token,
          }
          : undefined,
        credentials: 'include',
      })
      if (!response.ok) {
        triggerDownload(resolved, item.name || 'attachment')
        return
      }
      const blob = await response.blob()
      const objectUrl = URL.createObjectURL(blob)
      triggerDownload(objectUrl, item.name || 'attachment')
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch {
      triggerDownload(resolved, item.name || 'attachment')
    }
  }, [])

  if (!attachments?.length) return null

  return (
    <div className={cn('flex flex-wrap gap-2', alignRight && 'justify-start items-center')}>
      {attachments.map((item) => {
        const rawUrl = resolveRawAttachmentUrl(item)
        const mediaPreviewUrl = previewMap[item.id]
        const isVideo = isVideoAttachment(item, rawUrl)
        const { baseName, extension } = splitAttachmentFileName(item.name)
        if (isImageAttachment(item, rawUrl) || isVideo) {
          return (
            <button
              key={item.id}
              type='button'
              className='relative inline-flex h-12 w-12 shrink-0 overflow-hidden rounded-[4px] transition hover:bg-muted'
              onClick={(event) => {
                event.preventDefault()
                if (!mediaPreviewUrl) return
                setActivePreview({
                  id: item.id,
                  url: mediaPreviewUrl,
                  isVideo,
                  name: item.name || 'preview',
                })
              }}
              title={item.name}
            >
              {mediaPreviewUrl ? (
                isVideo ? (
                  <>
                    <video
                      src={mediaPreviewUrl}
                      className='h-full w-full rounded-[4px] object-cover'
                      muted
                      playsInline
                      preload='metadata'
                    />
                    <span className='pointer-events-none absolute inset-0 flex items-center justify-center'>
                      <span className='inline-flex size-8 items-center justify-center rounded-full bg-black/45 text-white'>
                        <Play className='size-4 fill-current' />
                      </span>
                    </span>
                  </>
                ) : (
                  <img
                    src={mediaPreviewUrl}
                    alt={item.name}
                    className='h-full w-full rounded-[4px] object-cover'
                  />
                )
              ) : (
                null
              )}
            </button>
          )
        }

        return (
          <button
            key={item.id}
            type='button'
            className='inline-flex w-[180px] items-center gap-2 rounded-[4px] border border-border/70 bg-background/70 px-2 py-2 text-left transition hover:bg-muted'
            onClick={() => {
              void downloadAttachment(item)
            }}
            title={item.name}
          >
            <span className='inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted/60 text-[10px] font-semibold text-muted-foreground'>
              {/* {getFileExtension(item.name)} */}
              <SvgIcon name="text" size={28}></SvgIcon>
            </span>
            <span className='min-w-0 flex-1 flex overflow-hidden'>
              <span className='truncate text-sm font-medium text-foreground'>
                {baseName || t('page.workspace.input.attachment')}
              </span>
              {extension && <span className='shrink-0'>{extension}</span>}

              {/* <span className='block truncate text-xs text-muted-foreground'>
                文件大小：{item.size ? formatFileSize(item.size) : '未知'}
              </span> */}
            </span>
            <span className='inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted/50 text-muted-foreground'>
              <Download className='size-3.5' />
            </span>
          </button>
        )
      })}

      <MediaPreviewModal
        preview={activePreview}
        onClose={() => setActivePreview(null)}
      />
    </div>
  )
}
