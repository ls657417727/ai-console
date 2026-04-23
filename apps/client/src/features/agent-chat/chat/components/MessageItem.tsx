import { useEffect, useMemo, useState } from 'react'
import { useLocation } from '@tanstack/react-router'
import { copyText, getImageUrlById } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { ChatChartCard } from '@/components/chat-chart'
import SvgIcon from '@/components/common/svg-icon'
import MessageButtons from '@/components/message/message-buttons'
import dashboardJsonIcon from '@/assets/imgs/dashboard-json.png'
import FileList from './FileList'
import MessageBubble from './MessageBubble'
import MessageChoose from './MessageChoose'
import MessageContent from './MessageContent'
import MessageMeta from './MessageMeta'
import MessageThinking from './MessageThinking'
import DashboardPannelDetailsDialog from './dashboard/dashboard-pannel-details-dialog'
import { MESSAGE_CATEGORY_ENUM } from './enums'
import type { MessageItemProps } from './type'
import { isChooseMessageCategory, resolveChooseMessageType } from './utils'
import { resolveFlowMessageId } from '../utils/message-id'

const parseDashboardDetailsValue = (value: unknown) => {
  if (typeof value !== 'string') return value
  const trimmed = value.trim()
  if (!trimmed) return value
  try {
    return JSON.parse(trimmed)
  } catch {
    return value
  }
}

/**
 * MessageItem: 渲染单条消息，兼容分隔符、思考中、选择/输入交互和普通内容。
 */
export default function MessageItem({
  message,
  flowLogo,
  hideChart = false,
}: MessageItemProps) {
  const { userInfo } = useAuth()
  const [logo, setLogo] = useState<string>()
  const [dashboardDetailsOpen, setDashboardDetailsOpen] = useState(false)
  const pathname = useLocation({ select: (location) => location.pathname })
  const isUser = message.role === 'user'
  const isShareRoute = pathname === '/share' || pathname.startsWith('/share/')
  const dashboardDetailsValue = useMemo(
    () => parseDashboardDetailsValue(message.raw?.extra),
    [message.raw?.extra]
  )
  const showDashboardDetailsCard =
    !isUser &&
    hideChart &&
    Boolean(message.chart) &&
    Boolean(message.isEnd) &&
    message.raw?.extra !== undefined &&
    message.raw?.extra !== null &&
    String(message.raw.extra).trim() !== ''
  const rawMessageId = message.raw ? resolveFlowMessageId(message.raw) : null
  const normalizedActionMessageId =
    typeof rawMessageId === 'number' ? rawMessageId : Number(rawMessageId)
  const hasActionMessageId =
    rawMessageId !== null &&
    rawMessageId !== undefined &&
    String(rawMessageId).trim() !== '' &&
    Number.isFinite(normalizedActionMessageId)
  const actionText = message.text || ''
  const showMessageActions =
    message.role === 'assistant' &&
    Boolean(message.isEnd) &&
    hasActionMessageId &&
    Boolean(actionText.trim()) &&
    message.category !== 'error'
  const avatarFallbackText = useMemo(() => {
    const seed = (userInfo?.name || userInfo?.username || '').trim()
    return seed ? Array.from(seed)[0].toUpperCase() : '?'
  }, [userInfo?.name, userInfo?.username])
  const assistantAvatarNode = logo ? (
    <div className='mt-[-1px] size-8'>
      <div className='flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-[#E8EFFD]'>
        <img src={logo} className='object-cover w-full h-full' alt='' />
      </div>
    </div>
  ) : <div className='size-8'></div>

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
  if (message.category === MESSAGE_CATEGORY_ENUM.separator) {
    return (
      <div className='my-1 flex w-full items-center gap-3 py-3 text-[12px] text-[#8B95A6] dark:text-white/45'>
        <span className='h-px flex-1 bg-black/10 dark:bg-white/15' />
        <span className='rounded-full bg-[#F6F8FC] px-3 py-0.5 whitespace-nowrap dark:bg-white/5'>
          {message.text}
        </span>
        <span className='h-px flex-1 bg-black/10 dark:bg-white/15' />
      </div>
    )
  }

  if (message.category === MESSAGE_CATEGORY_ENUM.thinking) {
    return (
      <div className='w-full py-3'>
        <div className='flex items-start gap-3 sm:max-w-full md:max-w-[100%]'>
          {assistantAvatarNode}
          <div className='group min-w-0 flex-1'>
            <MessageThinking text={message.text} pending={true} />
          </div>
        </div>
      </div>
    )
  }

  const dashboardDetailsCard = showDashboardDetailsCard ? (
    <button
      type='button'
      className='flex mt-2 w-full items-center justify-between gap-4 rounded-[6px] bg-[#EEF5FF] p-3 text-left transition-colors hover:bg-[#E8F1FF] dark:bg-[#13233F] dark:hover:bg-[#172A4A]'
        onClick={() => setDashboardDetailsOpen(true)}
      >
        <span className='flex min-w-0 items-center gap-1'>
          <img src={dashboardJsonIcon} className='size-5 shrink-0' alt='' />
          <span className='truncate text-sm font-normal leading-none text-[#1E6FFF]'>
            JSON
          </span>
      </span>
      {showMessageActions ? (
        <span
          className='bg-muted/70 flex shrink-0 flex-wrap items-center rounded-md px-2 py-1'
          onClick={(event) => event.stopPropagation()}
        >
          <MessageButtons
            id={rawMessageId}
            message={message}
            data={message.raw?.liked}
            hideMessageButtons={['create']}
            onCopy={() => {
              void copyText(actionText)
            }}
          />
        </span>
      ) : null}
    </button>
  ) : null

  const content = isChooseMessageCategory(message.category) ? (
    <MessageChoose
      message={message}
      type={resolveChooseMessageType(message.category)}
      hideChart={hideChart}
    />
  ) : (
    <MessageBubble role={message.role} category={message.category}>
      <MessageContent role={message.role} text={message.text} />
      {!hideChart && message.chart ? (
        <ChatChartCard chart={message.chart} />
      ) : null}
      {message.files.length > 0 ? (
        <FileList files={message.files} alignRight={isUser} />
      ) : null}
      {message.thought || message.reasoning ? (
        <MessageMeta thought={message.thought} reasoning={message.reasoning} />
      ) : null}
    </MessageBubble>
  )

  if (isUser) {
    return (
      <div className='flex w-full justify-end py-3'>
        <div className='flex items-start gap-3 sm:max-w-full md:max-w-[78%]'>
          <div className='group relative min-w-0 flex-1'>{content}</div>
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
      <div className='flex items-start gap-3 sm:max-w-full md:max-w-[100%]'>
        {assistantAvatarNode}
        <div className='group min-w-0 flex-1 rounded-lg'>
          {content}

          {!showDashboardDetailsCard && showMessageActions ? (
            <div className='text-muted-foreground mt-3 flex items-center gap-2 text-xs'>
              <div className='bg-muted/70 flex flex-wrap items-center rounded-md px-2 py-1'>
                <MessageButtons
                  id={rawMessageId}
                  message={message}
                  data={message.raw?.liked}
                  hideMessageButtons={['create']}
                  onCopy={() => {
                    void copyText(actionText)
                  }}
                />
              </div>
            </div>
          ) : null}
          {dashboardDetailsCard}
          {dashboardDetailsCard && <DashboardPannelDetailsDialog
            open={dashboardDetailsOpen}
            onOpenChange={setDashboardDetailsOpen}
            value={dashboardDetailsValue}
            title='查看详情'
            language='json'
            editable={false}
          />}

        </div>
      </div>
    </div>
  )
}
