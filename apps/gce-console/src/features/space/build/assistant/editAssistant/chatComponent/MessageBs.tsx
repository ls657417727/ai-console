import { useMemo, useRef, useState, type ReactNode } from 'react'
import { CheckCircleIcon } from '@phosphor-icons/react'
import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ChatChartCard } from '@/components/chat-chart'
import { formatStrTime, cn, copyText, downloadFile } from '@/lib/utils'
import { ToastIcon } from '@/components/bs-icons'
import { WordIcon } from '@/components/bs-icons/office'
import { LoadIcon } from '@/components/bs-icons/loading'
import ThinkLoad from '@/components/common/think-load'
import SourceEntry from '@/components/message/source-entry'
import MessageMarkDown from '@/features/space/build/flow/FlowChat/MessageMarkDown'
import {
  type ChatMessageType,
  type ChatSearchResultItem,
} from '@/features/space/build/flow/FlowChat/chat-type'
import MessageButtons from './MessageButtons'
import { useMessageStore } from './messageStore'
import { resolvePreviewMetaOrder } from './previewMessageAdapter'

const ReasoningLog = ({
  loading,
  msg = '',
}: {
  loading: boolean
  msg?: string
}) => {
  const [open, setOpen] = useState(true)
  const { t } = useTranslation('flow')
  if (!msg) return null

  return (
    <div className='py-1'>
      <div className='rounded-sm border'>
        <div
          className='flex cursor-pointer items-center justify-between px-4 py-2'
          onClick={() => setOpen(!open)}
        >
          {loading ? (
            <div className='flex items-center gap-2 text-sm font-bold'>
              <LoadIcon className='text-primary duration-300' />
              <span>{t('chat.reasoning')}</span>
            </div>
          ) : (
            <div className='flex items-center gap-2 text-sm font-bold'>
              <CheckCircleIcon size={18} color='#2b8604' weight='duotone' />
              <span>{t('chat.reasoned')}</span>
            </div>
          )}
          <ChevronDown className={open ? 'rotate-180' : undefined} />
        </div>
        <div
          className={cn(
            'overflow-hidden bg-layout px-4 py-2 text-sm',
            open ? 'h-auto' : 'h-0 p-0'
          )}
        >
          {msg.split('\n').map((line, index) => (
            <p className='text-md text-muted-foreground mb-1' key={index}>
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}

const SearchResultLog = ({
  results = [],
}: {
  results?: ChatSearchResultItem[]
}) => {
  const [open, setOpen] = useState(true)
  if (!results.length) return null
  return (
    <div className='py-1'>
      <div className='rounded-sm border'>
        <div
          className='flex cursor-pointer items-center justify-between px-4 py-2'
          onClick={() => setOpen(!open)}
        >
          <div className='flex items-center gap-2 text-sm font-bold'>
            <CheckCircleIcon size={18} color='#2b8604' weight='duotone' />
            <span>联网搜索结果</span>
          </div>
          <ChevronDown className={open ? 'rotate-180' : undefined} />
        </div>
        <div
          className={cn(
            'overflow-hidden bg-layout px-4 py-2 text-sm',
            open ? 'h-auto' : 'h-0 p-0'
          )}
        >
          <div className='space-y-2'>
            {results.map((item, index) => (
              <div
                key={`${item.url || item.title || 'result'}-${index}`}
                className='rounded-sm border border-border/60 bg-background-main-content/80 p-2'
              >
                <a
                  href={item.url}
                  target='_blank'
                  rel='noreferrer'
                  className='text-[12px] font-medium text-primary hover:underline'
                >
                  {item.title || item.url || `结果 ${index + 1}`}
                </a>
                {item.site_name && (
                  <p className='mt-1 text-[11px] text-text-hint'>
                    {item.site_name}
                  </p>
                )}
                {item.snippet && (
                  <p className='mt-1 whitespace-pre-wrap text-[11px] text-text-regular'>
                    {item.snippet}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export type MessageBsProps = {
  debug?: boolean
  start?: boolean
  mark?: boolean
  logo?: ReactNode
  data: ChatMessageType
  chat?: unknown
  onUnlike?: (id: number | string | null | undefined) => void
  onSource?: (payload: {
    chatId: string
    messageId: number | string | null
    message: string
  }) => void
  onMarkClick?: () => void
  version?: string
}

export default function MessageBs({
  debug,
  start,
  mark = false,
  logo,
  data,
  chat,
  onUnlike,
  onSource,
  onMarkClick,
  version,
}: MessageBsProps) {
  const { t } = useTranslation('flow')
  const message = useMemo(() => {
    if (typeof data.message === 'string') return data.message
    const payload = data.message as Record<string, unknown>
    if (data.chatKey && typeof payload[data.chatKey] === 'string') {
      return payload[data.chatKey] as string
    }
    if (typeof payload.msg === 'string') return payload.msg
    if (typeof payload.content === 'string') return payload.content
    if (typeof payload.output === 'string') return payload.output
    if (Array.isArray(payload.content)) {
      return payload.content
        .map((item) => {
          if (!item || typeof item !== 'object') return ''
          const contentItem = item as Record<string, unknown>
          if (typeof contentItem.text === 'string') return contentItem.text
          if (typeof contentItem.content === 'string')
            return contentItem.content
          if (typeof contentItem.msg === 'string') return contentItem.msg
          if (typeof contentItem.output === 'string') return contentItem.output
          return ''
        })
        .join('')
    }
    return ''
  }, [data.chatKey, data.message])
  const searchResults = Array.isArray(data.search_results)
    ? data.search_results
    : []
  const metaOrder = useMemo(() => resolvePreviewMetaOrder(data), [data])
  const hasFiles = (data.files?.length ?? 0) > 0
  const hasChart = Boolean(data.chart)
  const shouldHideMessageBubble =
    !message && !hasFiles && !hasChart && (!!data.reasoning_log || searchResults.length > 0)

  const messageRef = useRef<HTMLDivElement>(null)
  const handleCopyMessage = () => {
    if (!messageRef.current) return
    copyText(messageRef.current)
  }
  const files = Array.isArray(data.files) ? data.files : []
  const handleDownloadFile = (file?: { file_url?: string; file_name?: string; path?: string; name?: string }) => {
    if (!file) return
    const url = file.file_url || file.path
    const name = file.file_name || file.name || 'file'
    if (url) downloadFile(url, name)
  }
  const chatId = useMessageStore((state) => state.chatId)

  const hasBubbleLogo = Boolean(logo) && !shouldHideMessageBubble

  return (
    <div className='flex w-full min-w-0'>
      <div
        className={cn(
          'group min-w-0',
          hasBubbleLogo ? 'max-w-[calc(100%-56px)]' : 'max-w-[90%]'
        )}
      >
        {metaOrder.map((item) =>
          item === 'reasoning' ? (
            <ReasoningLog
              key='reasoning'
              loading={!data.end && !!data.reasoning_log}
              msg={data.reasoning_log}
            />
          ) : (
            <SearchResultLog key='searchResults' results={searchResults} />
          )
        )}
        {!shouldHideMessageBubble && (
          <>
            <div className='mb-1 flex items-center justify-between'>
              {data.sender ? (
                <p className='text-xs text-text-regular'>{data.sender}</p>
              ) : (
                <p />
              )}
              <div className='text-right opacity-0 group-hover:opacity-100'>
                <span className='text-sm text-text-hint'>
                  {formatStrTime(data.create_time ?? '', t('chat.timeFormat'))}
                </span>
              </div>
            </div>
            <div className='flex items-start gap-3'>
              {hasBubbleLogo && (
                <div className='mt-0.5 shrink-0 rounded-[16px] border border-border/60 bg-background-main-content p-2.5 shadow-[0_6px_18px_rgba(15,23,42,0.08)]'>
                  {logo}
                </div>
              )}
              <div className='min-h-8 max-w-full min-w-0 overflow-hidden rounded-2xl border border-border/60 bg-layout px-6 py-4'>
                {message ? (
                  <div
                    ref={messageRef}
                    className='max-w-full min-w-0 text-sm [overflow-wrap:anywhere]'
                  >
                    <MessageMarkDown message={message} />
                    {hasChart && <ChatChartCard chart={data.chart} />}
                    {files.length > 0 && (
                      <div className='space-y-2 pt-2'>
                        {files.map((file, index) => (
                          <button
                            type='button'
                            key={`${file.path ?? file.name ?? index}`}
                            className='flex w-52 items-center gap-2 rounded-sm border border-border bg-background-main-content px-4 py-2 text-left shadow-sm transition-colors hover:bg-muted/50'
                            onClick={() => handleDownloadFile(file)}
                          >
                            <div className='flex items-center'>
                              <WordIcon />
                            </div>
                            <div>
                              <h1 className='text-sm font-bold'>{file.file_name ?? file.name}</h1>
                              <p className='mt-1 text-xs text-text-hint'>{t('chat.clickDownload')}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                    {data.receiver && (
                      <p className='text-sm text-primary'>
                        @ {data.receiver.user_name}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className='w-full'>
                    {hasChart ? <ChatChartCard chart={data.chart} /> : (!data.end && <ThinkLoad></ThinkLoad>)}
                  </div>
                )}
                {/* <Loader className="size-4 mt-1 text-text-primary animate-spin" /> */}
              </div>
            </div>
            {start && (
              <div
                className={cn(
                  'mt-2 flex justify-end',
                  hasBubbleLogo && 'pl-[60px]'
                )}
              >
                <MessageButtons
                  mark={mark}
                  id={data.id ?? data.message_id}
                  data={data.liked}
                  onUnlike={onUnlike}
                  onCopy={handleCopyMessage}
                  onMarkClick={onMarkClick}
                  version={version}
                  debug={debug}
                />
              </div>
            )}
          </>
        )}
        {data.end && (
          <div
            className={cn(
              'mt-2 flex justify-between',
              hasBubbleLogo && 'pl-[60px]'
            )}
          >
            <SourceEntry
              extra={data.extra}
              end={data.end}
              source={data.source}
              className='pl-4'
              onSource={() =>
                onSource?.({
                  chatId,
                  messageId: data.id ?? data.message_id ?? null,
                  message,
                })
              }
            />
            {!debug && (
              <MessageButtons
                mark={mark}
                id={data.id ?? data.message_id}
                data={data.liked}
                onUnlike={onUnlike}
                onCopy={handleCopyMessage}
                onMarkClick={onMarkClick}
                version={version}
                debug={debug}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
