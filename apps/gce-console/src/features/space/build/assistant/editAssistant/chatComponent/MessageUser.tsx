import { useContext, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog, DialogContent } from '@gce/ui'
import { locationContext } from '@/contexts/locationContext'
import { formatStrTime } from '@/lib/utils'
import { FlagIcon } from '@/components/bs-icons'
import { useMessageStore } from './messageStore'
import {
  isImageAttachment,
  resolveAttachmentName,
  resolveAttachmentPreviewUrl,
} from '@/features/space/build/assistant/attachment-utils'
import { type ChatMessageFile, type ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'

type MessageUserProps = {
  debug?: boolean
  mark?: boolean
  useName?: string
  data: ChatMessageType
  onMarkClick?: () => void
}

const getMessageText = (data: ChatMessageType): string => {
  if (typeof data.message === 'string') return data.message
  const payload = data.message as Record<string, unknown>
  if (data.chatKey && typeof payload[data.chatKey] === 'string') {
    return payload[data.chatKey] as string
  }
  if (typeof payload.msg === 'string') return payload.msg
  if (typeof payload.content === 'string') return payload.content
  return ''
}

type UserAttachmentItemProps = {
  file: ChatMessageFile
  fallbackName: string
}

const UserAttachmentItem = ({ file, fallbackName }: UserAttachmentItemProps) => {
  const fileName = resolveAttachmentName(file, fallbackName)
  const previewUrl = isImageAttachment(file) ? resolveAttachmentPreviewUrl(file) : ''
  const canPreviewImage = Boolean(previewUrl)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewLoadFailed, setPreviewLoadFailed] = useState(false)

  useEffect(() => {
    setPreviewLoadFailed(false)
    setPreviewOpen(false)
  }, [previewUrl])

  if (!canPreviewImage) {
    return (
      <div className="flex w-full min-w-56 items-center rounded-xl border border-black/10 bg-white/80 px-3 py-2 text-xs text-[#1F2937] dark:border-white/15 dark:bg-black/30 dark:text-white/80">
        <span className="truncate text-left">{fileName}</span>
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        disabled={previewLoadFailed}
        className="w-full min-w-56 rounded-xl border border-black/10 bg-white/80 p-2 text-left text-xs text-[#1F2937] disabled:cursor-default dark:border-white/15 dark:bg-black/30 dark:text-white/80"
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
              <div className="flex h-full items-center justify-center px-2 text-[11px] text-[#6B7280] dark:text-white/60">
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

export default function MessageUser({ debug, mark = false, useName = '', data, onMarkClick }: MessageUserProps) {
  const { t } = useTranslation('flow')
  const { appConfig } = useContext(locationContext)
  const running = useMessageStore((state) => state.running)
  const msg = getMessageText(data)
  const files = Array.isArray(data.files) ? data.files : []

  const handleSearch = () => {
    if (!appConfig.dialogQuickSearch) return
    window.open(appConfig.dialogQuickSearch + encodeURIComponent(msg))
  }

  const handleResend = (send: boolean) => {
    const myEvent = new CustomEvent('userResendMsgEvent', {
      detail: {
        send,
        message: msg,
      },
    })
    document.dispatchEvent(myEvent)
  }

  return (
    <div className="flex justify-end w-full">
      <div className="w-fit group min-h-8 max-w-[90%]">
        <div className="flex justify-end items-center mb-2 gap-2">
          <div className="text-right group-hover:opacity-100 opacity-0">
            <span className="text-sm text-text-hint">
              {formatStrTime(data.create_time ?? '', t('chat.timeFormat'))}
            </span>
          </div>
          {useName && <p className="text-sm text-text-regular">{useName}</p>}
        </div>
        <div className="rounded-2xl border border-primary/15 bg-primary/10 px-6 py-4">
          <div className="space-y-2 break-all whitespace-break-spaces text-sm text-foreground">
            {msg && (
              <div>{msg}</div>
            )}
            {files.length > 0 && (
              <div className="space-y-2">
                {files.map((file, index) => (
                  <UserAttachmentItem
                    key={`${file.path || file.file_name || file.name || index}_${index}`}
                    file={file}
                    fallbackName={t('chat.attachment')}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
        {mark ? (
          <div className="flex justify-between mt-2">
            <span></span>
            <div className="flex cursor-pointer gap-2 self-end text-text-hint">
              {data.category === 'question' && (
                <Button className="h-6 text-xs group-hover:opacity-100 opacity-0" onClick={onMarkClick}>
                  <FlagIcon className="size-3" />
                  <span>{t('addSimilarQuestion')}</span>
                </Button>
              )}
            </div>
          </div>
        ) : (
          !Array.isArray((data as { message?: unknown }).message) && (
            <div className="flex justify-between mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <span></span>
              {!debug && (
                <div className="flex cursor-pointer gap-0.5 self-end text-text-hint">
                  {!running && (
                    <Button className="h-6 text-xs" variant="outline" onClick={() => handleResend(false)}>
                      {t('edit')}
                    </Button>
                  )}
                  {!running && (
                    <Button className="h-6 text-xs" variant="outline" onClick={() => handleResend(true)}>
                      {t('chat.resend')}
                    </Button>
                  )}
                  {appConfig.dialogQuickSearch && (
                    <Button className="h-6 text-xs" variant="outline" onClick={handleSearch}>
                      {t('chat.search')}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  )
}
