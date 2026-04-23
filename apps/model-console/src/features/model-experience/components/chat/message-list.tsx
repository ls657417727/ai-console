import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  PixelImage,
} from '@gce/ui'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { ChatErrorMessage } from './error-message'
import { ThinkingPanel } from './thinking-panel'
import type { ChatPlaygroundMessage } from './types'

function LoadingDots() {
  return (
    <div className='inline-flex items-center gap-1 py-1'>
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className='inline-block size-1.5 animate-pulse rounded-full bg-[var(--text-hint)]'
          style={{ animationDelay: `${index * 160}ms` }}
        />
      ))}
    </div>
  )
}

function MessageSkeleton() {
  return (
    <div className='animate-in fade-in-0 space-y-6 duration-200'>
      <div className='flex justify-end'>
        <div className='bg-layout h-[46px] w-[220px] rounded-[8px]' />
      </div>
      <div className='space-y-3'>
        <div className='bg-layout h-4 w-28 rounded' />
        <div className='bg-background h-4 w-full rounded dark:bg-[#262d3d]' />
        <div className='bg-background h-4 w-[82%] rounded dark:bg-[#262d3d]' />
        <div className='bg-background h-4 w-[68%] rounded dark:bg-[#262d3d]' />
      </div>
      <div className='border-b1 bg-background dark:bg-layout space-y-3 rounded-[10px] border px-4 py-4'>
        <div className='bg-layout h-4 w-24 rounded' />
        <div className='bg-background h-4 w-[88%] rounded dark:bg-[#262d3d]' />
        <div className='bg-background h-4 w-[72%] rounded dark:bg-[#262d3d]' />
      </div>
    </div>
  )
}

function isEmptyAssistantLoading(message: ChatPlaygroundMessage) {
  if (message.role !== 'assistant' || !message.loading) return false
  if (typeof message.content === 'string') {
    return !message.content.trim()
  }
  return !message.content
}

function isImageUrl(value: string) {
  try {
    const url = new URL(value)
    return /\.(png|jpe?g|gif|webp|bmp|svg|avif)$/i.test(url.pathname)
  } catch {
    return false
  }
}

function extractImageUrls(content: ReactNode) {
  if (typeof content !== 'string') return []

  const segments = content
    .split(/\s+/)
    .map((item) => item.trim())
    .filter(Boolean)

  if (segments.length === 0) return []
  if (!segments.every(isImageUrl)) return []

  return segments
}

function MessageImageGallery({ imageUrls }: { imageUrls: string[] }) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)

  const currentPreviewUrl =
    previewIndex === null ? '' : (imageUrls[previewIndex] ?? imageUrls[0] ?? '')

  return (
    <>
      <div className='flex flex-wrap gap-3'>
        {imageUrls.map((imageUrl, index) => (
          <button
            key={`${imageUrl}-${index}`}
            type='button'
            onClick={() => setPreviewIndex(index)}
            aria-label={`预览生成图片 ${index + 1}`}
            className='group border-b1 bg-background dark:bg-layout block overflow-hidden rounded-[12px] border p-2 text-left transition hover:border-[#b6c3d9] focus-visible:ring-2 focus-visible:ring-[#637082]/25 focus-visible:outline-none'
          >
            <div className='relative'>
              <PixelImage
                src={imageUrl}
                alt={`生成图片 ${index + 1}`}
                grid='6x4'
                className='h-[220px] w-[220px] md:h-[280px] md:w-[280px]'
                imageClassName='rounded-[10px]'
                grayscaleAnimation={false}
                pixelFadeInDuration={400}
                maxAnimationDelay={300}
                colorRevealDelay={0}
              />
              <div className='pointer-events-none absolute inset-0 flex items-end justify-end rounded-[10px] bg-gradient-to-t from-black/35 via-black/0 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100'>
                <span className='mr-2 mb-2 rounded-full bg-black/55 px-2 py-1 text-[12px] text-white'>
                  预览
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      <Dialog
        open={previewIndex !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPreviewIndex(null)
          }
        }}
      >
        <DialogContent
          close={false}
          className='max-w-[min(94vw,1200px)] border-none bg-transparent p-0 shadow-none'
        >
          <DialogTitle className='sr-only'>生成图片预览</DialogTitle>
          <div className='relative overflow-hidden rounded-[20px] bg-transparent p-4 md:p-6'>
            <DialogClose asChild>
              <button
                type='button'
                className='absolute top-3 right-3 inline-flex size-9 items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none'
                aria-label='关闭图片预览'
              >
                <X className='h-4 w-4' />
              </button>
            </DialogClose>

            <div className='flex min-h-[320px] items-center justify-center md:min-h-[420px]'>
              {currentPreviewUrl ? (
                <img
                  src={currentPreviewUrl}
                  alt='生成图片预览'
                  className='max-h-[78vh] max-w-full rounded-[16px] object-contain'
                />
              ) : null}
            </div>

            {imageUrls.length > 1 ? (
              <div className='mt-4 space-y-3'>
                <div className='text-center text-[12px] text-white/70'>
                  {previewIndex === null ? 0 : previewIndex + 1} /{' '}
                  {imageUrls.length}
                </div>
                <div className='flex max-w-full justify-center gap-2 overflow-x-auto pb-1'>
                  {imageUrls.map((imageUrl, index) => {
                    const active = index === previewIndex

                    return (
                      <button
                        key={`preview-${imageUrl}-${index}`}
                        type='button'
                        onClick={() => setPreviewIndex(index)}
                        aria-label={`查看第 ${index + 1} 张生成图片`}
                        className={cn(
                          'shrink-0 overflow-hidden rounded-[10px] border border-transparent transition focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none',
                          active
                            ? 'border-white shadow-[0_0_0_1px_rgba(255,255,255,0.35)]'
                            : 'opacity-70 hover:opacity-100'
                        )}
                      >
                        <img
                          src={imageUrl}
                          alt={`生成图片缩略图 ${index + 1}`}
                          className='h-14 w-14 object-cover md:h-16 md:w-16'
                        />
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

function DefaultMessage({ message }: { message: ChatPlaygroundMessage }) {
  if (message.role === 'user') {
    return (
      <div
        className={cn(
          'flex justify-end',
          message.animate
            ? 'animate-in fade-in-0 slide-in-from-right-3 duration-200'
            : ''
        )}
      >
        <div className='flex max-w-[320px] items-center gap-3'>
          <div className='bg-layout text-text-primary rounded-[8px] px-4 py-3 text-[14px] leading-5 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] dark:shadow-none'>
            {message.content}
          </div>
          {message.avatar ? (
            <div className='shrink-0'>{message.avatar}</div>
          ) : null}
        </div>
      </div>
    )
  }

  if (message.role === 'panel') {
    return (
      <ThinkingPanel
        title={message.title}
        trailing={message.trailing}
        content={message.content}
        loading={message.loading}
        animate={message.animate}
        collapsible={message.collapsible}
        defaultCollapsed={message.defaultCollapsed}
        autoCollapseOnComplete={message.autoCollapseOnComplete}
      />
    )
  }

  if (message.role === 'assistant' && message.loading) {
    const hasText =
      typeof message.content === 'string'
        ? Boolean(message.content.trim())
        : Boolean(message.content)

    if (!hasText) {
      return null
    }
  }

  if (message.status === 'error') {
    return (
      <ChatErrorMessage
        description={
          typeof message.content === 'string' ? message.content : undefined
        }
        animate={message.animate}
      />
    )
  }

  if (message.role === 'event') {
    return (
      <div
        className={cn(
          'my-4 flex justify-center',
          message.animate ? 'animate-in fade-in-0 duration-200' : ''
        )}
      >
        <div className='text-text-regular inline-flex items-center gap-1 rounded-[6px] px-3 py-1.5 text-[12px]'>
          {message.content}
        </div>
      </div>
    )
  }

  const imageUrls = extractImageUrls(message.content)

  return (
    <div
      className={cn(
        'flex justify-start',
        message.animate
          ? 'animate-in fade-in-0 slide-in-from-bottom-3 duration-200'
          : ''
      )}
    >
      <div className='bg-layout max-w-[min(100%,960px)] rounded-[8px] px-4 py-3 shadow-[0px_1px_2px_0px_rgba(0,0,0,0.03)] dark:shadow-none'>
        <div className='space-y-3'>
          {message.title ? (
            <div className='text-text-primary text-[14px] font-medium'>
              {message.title}
            </div>
          ) : null}
          {imageUrls.length > 0 ? (
            <MessageImageGallery imageUrls={imageUrls} />
          ) : (
            <div className='text-text-primary text-[14px] leading-6'>
              {message.content}
            </div>
          )}
          {message.actions && message.actions.length > 0 ? (
            <div className='text-text-hint flex items-center gap-1'>
              {message.actions.map((action) => (
                <Button
                  key={action.id}
                  type='button'
                  variant='ghost'
                  size='icon-sm'
                  disabled={action.disabled}
                  onClick={action.onClick}
                  className={cn(
                    'text-text-hint hover:bg-background hover:text-text-regular size-6 rounded-[4px] dark:hover:bg-[#253252]',
                    action.active
                      ? 'bg-background text-text-regular dark:bg-[#253252]'
                      : ''
                  )}
                >
                  {action.icon}
                </Button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export function ChatMessageList({
  messages,
  renderMessage,
  messageRenderers,
  viewportRef,
  hasMoreMessages = false,
  loadingMoreMessages = false,
  onLoadMore,
  gap,
  className,
  sessionSwitching = false,
  modelSwitching = false,
}: {
  messages: ChatPlaygroundMessage[]
  renderMessage?: (message: ChatPlaygroundMessage) => ReactNode
  messageRenderers?: Partial<
    Record<
      ChatPlaygroundMessage['role'],
      (message: ChatPlaygroundMessage) => ReactNode
    >
  >
  viewportRef?: RefObject<HTMLDivElement | null>
  hasMoreMessages?: boolean
  loadingMoreMessages?: boolean
  onLoadMore?: () => void
  gap?: number | string
  className?: string
  sessionSwitching?: boolean
  modelSwitching?: boolean
}) {
  const { t } = useTranslation()
  const hasAssistantLoading = messages.some((message) =>
    isEmptyAssistantLoading(message)
  )
  const renderMessages = messages.filter(
    (message) => !isEmptyAssistantLoading(message)
  )

  useEffect(() => {
    const node = viewportRef?.current
    if (!node) return

    const onScroll = () => {
      if (!hasMoreMessages || loadingMoreMessages) return
      if (node.scrollTop > 80) return

      const previousScrollHeight = node.scrollHeight
      const previousScrollTop = node.scrollTop

      Promise.resolve(onLoadMore?.()).finally(() => {
        requestAnimationFrame(() => {
          const nextScrollHeight = node.scrollHeight
          const heightDiff = nextScrollHeight - previousScrollHeight
          if (heightDiff > 0) {
            node.scrollTop = previousScrollTop + heightDiff
          }
        })
      })
    }

    node.addEventListener('scroll', onScroll)
    return () => node.removeEventListener('scroll', onScroll)
  }, [hasMoreMessages, loadingMoreMessages, onLoadMore, viewportRef])

  return (
    <div
      ref={viewportRef}
      className={cn(
        'relative min-h-0 flex-1 overflow-y-auto px-3 py-4',
        className
      )}
    >
      {loadingMoreMessages ? (
        <div className='text-text-hint mb-3 text-center text-[12px]'>
          {t('page.modelExperience.message.loading')}...
        </div>
      ) : null}
      <div
        className={cn(
          'space-y-6 transition-opacity duration-200',
          sessionSwitching
            ? 'opacity-30'
            : modelSwitching
              ? 'opacity-60'
              : 'opacity-100'
        )}
        style={gap ? { gap, display: 'grid' } : undefined}
      >
        {renderMessages.map((message) => {
          const node = renderMessage ? (
            renderMessage(message)
          ) : messageRenderers?.[message.role] ? (
            messageRenderers[message.role]?.(message)
          ) : (
            <DefaultMessage message={message} />
          )

          return <div key={message.id}>{node}</div>
        })}
        {hasAssistantLoading ? (
          <div className='animate-in fade-in-0 slide-in-from-bottom-3 space-y-3 duration-200'>
            <LoadingDots />
          </div>
        ) : null}
      </div>

      {sessionSwitching ? (
        <div className='pointer-events-none absolute inset-x-3 top-4 z-10'>
          <div className='text-text-regular mb-4 text-[12px]'>
            {t('page.modelExperience.message.sessionSwitching')}
          </div>
          <MessageSkeleton />
        </div>
      ) : null}

      {modelSwitching ? (
        <div className='bg-background/35 dark:bg-background/55 pointer-events-none absolute inset-0 z-10 flex items-center justify-center backdrop-blur-[1px]'>
          <div className='border-b1 bg-background/95 dark:bg-layout/95 text-text-regular rounded-full border px-3 py-1 text-[12px] shadow-sm dark:shadow-none'>
            {t('page.modelExperience.message.modelSwitching')}
          </div>
        </div>
      ) : null}
    </div>
  )
}
