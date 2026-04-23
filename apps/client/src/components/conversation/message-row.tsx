import { useEffect, useMemo, useState } from 'react'
import { useLocation } from '@tanstack/react-router'
import { Spinner } from '@gce/ui'
import { Check, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn, copyText, formatStrTime, getImageUrlById } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import SvgIcon from '@/components/common/svg-icon'
import MarkdownRender from '@/components/markdown/markdown-render'
import MessageButtons from '@/components/message/message-buttons'
import SourceEntry from '@/components/message/source-entry'
import type { WorkspaceMessage } from '@/features/workspace/types'
import MessageAttachments from './message-attachments'
import MessageCollapsibleCard from './message-collapsible-card'
import TooltipComp from '@/components/common/tooltip'

type MessageRowProps = {
  message: WorkspaceMessage
  onRegenerate?: (messageId: string) => void
  onEditUserMessage?: (messageId: string) => void
  readonly?: boolean
  /**是否是分享使用 */
  isShare?: boolean
  /**create,copy,like,unlike */
  hideMessageButtons?: string[]
  flowLogo?: string
  /**显示固定logo的DOM元素，防止页面跳动 */
  showFixedLogo?: boolean
  isAgent?: boolean
}

type WebSearchItem = {
  title: string
  url: string
  snippet?: string
  thumbnail?: string
  siteName?: string
}

// stripOuterCodeFence: 处理 strip Outer Code Fence 相关业务逻辑。
const stripOuterCodeFence = (content: string) => {
  const trimmed = content.trim()
  const match = trimmed.match(/^```[^\n]*\n([\s\S]*?)\n```$/)
  return match ? (match[1] || '').trim() : content
}

// normalizeWebSearchItem: 解析并规范化 normalize Web Search Item 数据。
const normalizeWebSearchItem = (value: unknown): WebSearchItem | null => {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  const title = typeof item.title === 'string' ? item.title.trim() : ''
  const url = typeof item.url === 'string' ? item.url.trim() : ''
  if (!title && !url) return null

  return {
    title: title || url,
    url,
    snippet: typeof item.snippet === 'string' ? item.snippet.trim() : undefined,
    thumbnail:
      typeof item.thumbnail === 'string' ? item.thumbnail.trim() : undefined,
    siteName:
      typeof item.site_name === 'string'
        ? item.site_name.trim()
        : typeof item.siteName === 'string'
          ? item.siteName.trim()
          : undefined,
  }
}

// parseWebSearchContent: 解析并规范化 parse Web Search Content 数据。
const parseWebSearchContent = (content: string) => {
  const normalized = stripOuterCodeFence(content || '')
  const webMatch = normalized.match(/:::web\s*\n?([\s\S]*?)\n?:::\s*/)
  if (!webMatch || webMatch.index === undefined) {
    return {
      answerText: normalized,
      webSearchItems: [] as WebSearchItem[],
    }
  }

  const webJsonText = (webMatch[1] || '').trim()
  const answerText = (
    normalized.slice(0, webMatch.index) +
    normalized.slice(webMatch.index + webMatch[0].length)
  ).trim()

  let parsed: unknown = []
  try {
    parsed = JSON.parse(webJsonText)
  } catch {
    parsed = []
  }

  const webSearchItems = Array.isArray(parsed)
    ? parsed
      .map(normalizeWebSearchItem)
      .filter((item): item is WebSearchItem => Boolean(item))
    : []

  return {
    answerText,
    webSearchItems,
  }
}

// formatTime: 解析并规范化 format Time 数据。
const formatTime = (value?: string) =>
  value ? formatStrTime(value, 'MM-DD HH:mm') : ''

// parseThinkingContent: 解析并规范化 parse Thinking Content 数据。
const parseThinkingContent = (content: string) => {
  const match = content.match(
    /^:::thinking\s*\n?([\s\S]*?)\n?:::\s*\n?([\s\S]*)$/m
  )
  if (!match) {
    return {
      hasThinkingBlock: false,
      thinkingText: '',
      answerText: content,
    }
  }

  return {
    hasThinkingBlock: true,
    thinkingText: (match[1] || '').trim(),
    answerText: (match[2] || '').trim(),
  }
}

// MessageRow: 负责渲染 Message Row 相关界面与交互。
export default function MessageRow({
  message,
  onRegenerate,
  onEditUserMessage,
  hideMessageButtons = [],
  readonly = false,
  isShare = false,
  flowLogo,
  isAgent = false,
  showFixedLogo = false,
}: MessageRowProps) {
  const { userInfo } = useAuth()
  const { t } = useTranslation()
  const [logo, setLogo] = useState<string>()
  const pathname = useLocation({ select: (location) => location.pathname })
  const [thinkingExpanded, setThinkingExpanded] = useState(true)
  const [webSearchExpanded, setWebSearchExpanded] = useState(false)
  const isUser = message.role === 'user'
  const isShareRoute =
    pathname === '/share' || pathname.startsWith('/share/') || isShare
  const avatarFallbackText = useMemo(() => {
    const seed = (userInfo?.name || userInfo?.username || '').trim()
    return seed ? Array.from(seed)[0].toUpperCase() : '?'
  }, [userInfo?.name, userInfo?.username])
  const isPending = Boolean(message.pending)
  const hasResolvedMessageId =
    message.rawId !== null &&
    message.rawId !== undefined &&
    String(message.rawId).trim() !== ''
  const showActions =
    !readonly &&
    !isUser &&
    !message.pending &&
    hasResolvedMessageId &&
    message.content &&
    message.category !== 'error'
  const { answerText: messageContentWithoutWeb, webSearchItems } =
    parseWebSearchContent(message.content || '')
  const { hasThinkingBlock, thinkingText, answerText } = parseThinkingContent(
    messageContentWithoutWeb
  )
  const hasWebSearchItems = webSearchItems.length > 0
  const hasThinkingText = Boolean((thinkingText || '').trim())
  const showDeepThinkingHeader = hasThinkingBlock && hasThinkingText
  const deepThinkingHeaderText = thinkingText
  const messageContentForRender = hasThinkingBlock
    ? answerText || ''
    : messageContentWithoutWeb || ''
  const isDeepThinkingProcessing =
    showDeepThinkingHeader && isPending && !(answerText || '').trim()
  const showWebSearchHeader = hasWebSearchItems && !isPending
  const showEditQuestionButton =
    isUser &&
    !readonly &&
    !isShareRoute &&
    !isPending && !isAgent &&
    Boolean(message.content?.trim())

  useEffect(() => {
    setThinkingExpanded(true)
    setWebSearchExpanded(false)
  }, [message.id])

  useEffect(() => {
    let canceled = false
    void getImageUrlById(flowLogo).then((url) => {
      if (canceled) flowLogo
      setLogo(url || undefined)
    })
    return () => {
      canceled = true
    }
  }, [flowLogo])
  if (isUser) {
    return (
      <div className='flex w-full justify-end py-3'>
        <div className='flex items-start gap-3 sm:max-w-full md:max-w-[78%]'>
          <div className='relative group' >
            <div
              className={cn(
                'dark:bg-muted relative rounded-lg bg-[#165DFF]  p-3 py-2',

              )}
            >

              <p className='text-[#fff] text-base leading-7 break-all whitespace-pre-wrap'>
                {message.content}
              </p>
              <MessageAttachments attachments={message.attachments} alignRight />
            </div>
            <div className='text-right mt-1 absolute bottom-[-24px] right-0'>
              {showEditQuestionButton ? (
                <TooltipComp content={t('page.workspace.message.actions.editQuestion')}>
                  <span
                    className='cursor-pointer transition-all text-muted-foreground hover:text-foreground inline-flex size-6 items-center justify-center opacity-0 group-hover:opacity-100'
                    onClick={() => onEditUserMessage?.(message.id)}

                    aria-label={t('page.workspace.message.actions.editQuestion')}
                  >
                    {/* <Pencil className='size-3.5' /> */}
                    <SvgIcon name='edit' className='size-3.5 text-text-regular hover:text-primary' />
                  </span>
                </TooltipComp>
              ) : null}
            </div>

          </div>

          <div className='dark:bg-layout mt-[6px] flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#E8EFFD]'>
            {isShareRoute ? (
              <SvgIcon name='avator' size={32} />
            ) : (
              <span className='text-primary font-medium'>
                {avatarFallbackText}
              </span>
            )}
          </div>
        </div>

      </div>
    )
  }

  return (
    <div className='w-full py-3'>
      <div
        className={cn('flex items-start gap-3 sm:max-w-full md:max-w-[100%]')}
      >
        {showFixedLogo && (
          <div className='mt-[1px] size-8'>
            {logo /* && message.content */ && (
              <div className='flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-[#E8EFFD]'>
                <img src={logo} width={'32px'}></img>
              </div>
            )}
          </div>
        )}
        <div className='group min-w-0 flex-1 rounded-lg'>
          {showDeepThinkingHeader && (
            <div className=''>
              <MessageCollapsibleCard
                icon={
                  <SvgIcon
                    name='deep-seek'
                    className='flex items-center'
                    size={20}
                  />
                }
                title={
                  isDeepThinkingProcessing ? (
                    <div className='flex items-center gap-2'>
                      {t('page.workspace.message.deepThinking1')}
                      {isDeepThinkingProcessing ? (
                        <span className='text-muted-foreground inline-flex items-center gap-1'>
                          <Spinner className='size-4' />
                          {/* {t('page.workspace.message.processing')} */}
                        </span>
                      ) : (
                        <span className='text-success inline-flex items-center gap-1'>
                          <Check className='size-4' />
                          {/* {t('page.label.completed')} */}
                        </span>
                      )}
                    </div>
                  ) : (
                    t('page.workspace.message.deepThinking')
                  )
                }
                expanded={thinkingExpanded}
                onToggle={() => setThinkingExpanded((prev) => !prev)}
                rightMeta={<></>}
              >
                {deepThinkingHeaderText}
              </MessageCollapsibleCard>
            </div>
          )}

          {showWebSearchHeader && (
            <div>
              <MessageCollapsibleCard
                // icon={<Globe className='size-5 shrink-0 text-text-regular' />}
                // icon={<SvgIcon name='deep-seek' className='size-5 shrink-0' />}
                icon={
                  <SvgIcon
                    name='global'
                    className='flex items-center'
                    size={20}
                  />
                }
                title={
                  <>
                    {t('page.workspace.message.webSearchFound', {
                      count: webSearchItems.length,
                    })}
                  </>
                }
                expanded={webSearchExpanded}
                onToggle={() => setWebSearchExpanded((prev) => !prev)}
              >
                <div className='space-y-2 text-sm'>
                  {webSearchItems.map((item, index) => {
                    const key = `${item.url || item.title}-${index}`
                    return (
                      <div
                        key={key}
                        className={cn(
                          'border-border space-y-1 border-b pb-2 line-clamp-2',
                          index === webSearchItems.length - 1 &&
                          'border-b-0 pb-0'
                        )}
                      >
                        {item.url ? (
                          <a
                            href={item.url}
                            target='_blank'
                            rel='noreferrer'
                            className='text-primary/80 hover:text-primary line-clamp-2 break-all'
                          >
                            {item.title}
                          </a>
                        ) : (
                          <p className='text-foreground line-clamp-2'>
                            {item.title}
                          </p>
                        )}
                        {/* {item.siteName ? (
                          <p className='text-muted-foreground'>
                            {item.siteName}
                          </p>
                        ) : null}
                        {item.snippet ? (
                          <p className='text-muted-foreground line-clamp-2'>
                            {item.snippet}
                          </p>
                        ) : null} */}
                      </div>
                    )
                  })}
                </div>
              </MessageCollapsibleCard>
            </div>
          )}

          {(message.pending &&
            !messageContentForRender &&
            !showDeepThinkingHeader) ||
            !message.content ? (
            !message.content && !message.pending && !showDeepThinkingHeader ? (
              <div>
                <div className='text-text-regular h-[36px]'>
                  {t('common.noData')}
                </div>
              </div>
            ) : (<div className='text-muted-foreground relative flex h-[36px] items-center gap-2 overflow-hidden text-sm leading-0'>
              <Spinner className='size-4' />
              {t('page.workspace.message.generating')}
            </div>
            )
          ) : (
            <div className='text-foreground text-base leading-7'>
              <MarkdownRender content={messageContentForRender} />
            </div>
          )}

          <MessageAttachments attachments={message.attachments} />
          {!readonly && (
            <div
              className={cn(
                'text-muted-foreground mt-3 flex items-center gap-2 text-xs',
                !showActions ? 'invisible' : 'visible' //占位
              )}
            >
              <div className='bg-muted/70 flex flex-wrap items-center rounded-md px-2 py-1'>
                <SourceEntry
                  source={message.source}
                  extra={message.extra}
                  end={!message.pending}
                />
                <MessageButtons
                  id={message.rawId}
                  message={message}
                  data={message.liked}
                  hideMessageButtons={hideMessageButtons}
                  onCopy={() => {
                    void copyText(answerText)
                  }}
                  onRegenerate={() => {
                    onRegenerate?.(message.id)
                  }}
                />
              </div>
              <span className='ml-auto'>{formatTime(message.createdAt)}</span>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
