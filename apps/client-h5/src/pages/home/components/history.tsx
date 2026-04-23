import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {
  HOME_HISTORY_PREVIEW_LIMIT,
  HOME_HISTORY_RECORD_TYPE,
} from '@/pages/home/enums'
import { getHomeConversationPath } from '@/pages/home/shared'
import { getAgentConversationPath } from '@/pages/agent/conversation/shared'
import type { AgentHistoryItem } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { mobileApiPortalChatAgentUsageHistoryGet } from '@/servers/api/atai-agent-platform/portal/portal'
import { ChevronRight, Clock3, MessageCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { cn, formatStrTime, getImageUrlById } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useRequest } from '@/hooks/use-request'
import CreateChatButton from '@/components/common/create-chat-button'
import { Mask } from '@/components/ui/mask'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

type HistorySectionKey = keyof typeof HOME_HISTORY_RECORD_TYPE

export interface HistoryProps {
  visibility: boolean
  onVisibilityChange: (next: boolean) => void
  onNewConversation?: () => void
}

export interface HistoryRef {
  refresh: () => Promise<void>
}

/**
 * 将历史记录标题字段归一化为可展示文案。
 */
function resolveHistoryItemTitle(
  record: AgentHistoryItem,
  unnamedText: string
): string {
  return record.flow_name?.trim() || unnamedText
}

/**
 * 将接口返回时间格式化为抽屉右侧时间文本。
 */
function resolveHistoryItemTime(record: AgentHistoryItem): string {
  const targetTime = record.updated_time || record.created_time
  if (!targetTime) {
    return '--:--'
  }
  return formatStrTime(targetTime, 'HH:mm')
}

/**
 * 历史记录项中的头像单元，优先展示流程 logo，缺省回退首字母。
 */
function HistoryPreviewItemAvatar({
  item,
  unnamedText,
}: {
  item: AgentHistoryItem
  unnamedText: string
}) {
  const [logoUrl, setLogoUrl] = useState('')

  useEffect(() => {
    let cancelled = false
    setLogoUrl('')

    if (!item.flow_logo?.trim()) {
      return
    }

    void getImageUrlById(item.flow_logo).then((resolvedUrl) => {
      if (cancelled || !resolvedUrl) {
        return
      }
      setLogoUrl(resolvedUrl)
    })

    return () => {
      cancelled = true
    }
  }, [item.flow_logo])

  const title = resolveHistoryItemTitle(item, unnamedText)
  const fallbackText = Array.from(title)[0]?.toUpperCase() || 'A'

  return (
    <Avatar className='h-7 w-7 shrink-0 rounded-full bg-[#EEF2F8]'>
      {logoUrl ? <AvatarImage alt={title} src={logoUrl} /> : null}
      <AvatarFallback className='bg-[#EEF2F8] text-[11px] font-semibold text-[#5A6475]'>
        {fallbackText}
      </AvatarFallback>
    </Avatar>
  )
}

/**
 * 历史分组头部行，负责展示分组标题与展开/收起箭头状态。
 */
function MenuRow({
  title,
  icon,
  isOpen,
  onToggle,
}: {
  title: string
  icon: ReactNode
  isOpen: boolean
  onToggle: () => void
}) {
  return (
    <button
      type='button'
      className='flex h-14 w-full items-center justify-between px-4 text-left transition hover:bg-[#f3f6fb]'
      onClick={onToggle}
    >
      <div className='flex items-center gap-2'>
        {icon}
        <span className='text-[16px] leading-[22px] font-medium text-[#22262B]'>
          {title}
        </span>
      </div>
      <ChevronRight
        className={cn('h-5 w-5 text-[#8E95A2] transition', {
          'rotate-90': isOpen,
        })}
      />
    </button>
  )
}

/**
 * 抽屉中的历史记录列表，统一处理加载态、空态与查看更多跳转。
 */
function HistoryPreviewList({
  items,
  loading,
  animationNonce,
  visible,
  loadingText,
  emptyText,
  onOpenItem,
  onOpenFullPage,
  unnamedText,
  viewAllText,
}: {
  items: AgentHistoryItem[]
  loading: boolean
  animationNonce: number
  visible: boolean
  loadingText: string
  emptyText: string
  onOpenItem: (item: AgentHistoryItem) => void
  onOpenFullPage: () => void
  unnamedText: string
  viewAllText: string
}) {
  const rowHeight = 44
  const rowGap = 4
  const footerHeight = 40
  const footerMarginTop = 8
  const bottomPadding = 12
  const singleStateHeight = 44

  function getDelay(index: number): string {
    if (visible) {
      return `${index * 20}ms`
    }
    return `${(items.length - index - 1) * 45}ms`
  }

  const containerHeight =
    loading || items.length === 0
      ? singleStateHeight + bottomPadding
      : items.length * rowHeight +
      Math.max(items.length - 1, 0) * rowGap +
      footerHeight +
      footerMarginTop +
      bottomPadding

  return (
    <div
      className='overflow-hidden px-2 transition-[max-height,opacity,padding-bottom] duration-300 ease-out motion-reduce:transition-none'
      style={
        {
          maxHeight: visible ? `${containerHeight}px` : '0px',
          opacity: visible ? 1 : 0,
          paddingBottom: visible ? `${bottomPadding}px` : '0px',
          pointerEvents: visible ? 'auto' : 'none',
        } as CSSProperties
      }
    >
      {loading ? (
        <div className='px-2 py-3 text-[13px] leading-[18px] text-[#8E95A2]'>
          {loadingText}
        </div>
      ) : null}

      {!loading && items.length === 0 ? (
        <div className='px-2 py-3 text-[13px] leading-[18px] text-[#8E95A2]'>
          {emptyText}
        </div>
      ) : null}

      {!loading && items.length > 0 ? (
        <>
          <div>
            {items.map((item, index) => (
              <div
                key={`${item.chat_id}-${animationNonce}`}
                className='overflow-hidden transition-[max-height,opacity,transform,margin-bottom] duration-300 ease-out motion-reduce:transition-none'
                style={
                  {
                    maxHeight: visible ? `${rowHeight}px` : '0px',
                    opacity: visible ? 1 : 0,
                    transform: visible ? 'translateX(0)' : 'translateX(-8px)',
                    marginBottom:
                      index < items.length - 1 && visible
                        ? `${rowGap}px`
                        : '0px',
                    transitionDelay: getDelay(index),
                  } as CSSProperties
                }
              >
                <button
                  type='button'
                  className='flex h-11 w-full items-center gap-2 rounded-[10px] px-2 text-left transition hover:bg-[#F4F7FC]'
                  onClick={() => {
                    onOpenItem(item)
                  }}
                >
                  <HistoryPreviewItemAvatar item={item} unnamedText={unnamedText} />
                  <span className='line-clamp-1 flex-1 text-[14px] leading-5 text-[#22262B]'>
                    {resolveHistoryItemTitle(item, unnamedText)}
                  </span>
                  <span className='text-[12px] leading-[17px] text-[#8E95A2]'>
                    {resolveHistoryItemTime(item)}
                  </span>
                </button>
              </div>
            ))}
          </div>

          <div
            className='overflow-hidden transition-[max-height,opacity,transform,margin-top] duration-300 ease-out motion-reduce:transition-none'
            style={
              {
                maxHeight: visible ? `${footerHeight}px` : '0px',
                opacity: visible ? 1 : 0,
                transform: visible ? 'translateX(0)' : 'translateX(-8px)',
                marginTop: visible ? `${footerMarginTop}px` : '0px',
                transitionDelay: visible
                  ? `${items.length * 20 + 30}ms`
                  : '0ms',
              } as CSSProperties
            }
          >
            <button
              type='button'
              className='flex h-10 w-full items-center justify-center gap-1 rounded-[10px] text-[13px] leading-[18px] text-[#316DF2] transition hover:bg-[#EEF4FF]'
              onClick={onOpenFullPage}
            >
              {viewAllText}
              <ChevronRight className='h-4 w-4' />
            </button>
          </div>
        </>
      ) : null}
    </div>
  )
}

/**
 * 首页历史侧滑抽屉，接入历史接口并支持跳转到会话与完整历史页。
 */
const History = forwardRef<HistoryRef, HistoryProps>(function History(
  { visibility, onVisibilityChange, onNewConversation }: HistoryProps,
  ref
) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [expandedSections, setExpandedSections] = useState<
    HistorySectionKey | ''
  >('AGENT')
  const [animationNonce, setAnimationNonce] = useState(0)
  const { userInfo } = useAuth()
  useEffect(() => {
    if (!visibility) {
      return
    }
    setAnimationNonce((previous) => previous + 1)
  }, [visibility])

  const {
    data: agentRecordsData,
    loading: agentRecordsLoading,
    getData: fetchAgentRecords,
  } = useRequest({
    api: mobileApiPortalChatAgentUsageHistoryGet,
    params: useMemo(
      () => ({
        record_type: HOME_HISTORY_RECORD_TYPE.AGENT,
        size: HOME_HISTORY_PREVIEW_LIMIT,
      }),
      []
    ),
  })

  const {
    data: conversationRecordsData,
    loading: conversationRecordsLoading,
    getData: fetchConversationRecords,
  } = useRequest({
    api: mobileApiPortalChatAgentUsageHistoryGet,
    params: useMemo(
      () => ({
        record_type: HOME_HISTORY_RECORD_TYPE.CONVERSATION,
        size: HOME_HISTORY_PREVIEW_LIMIT,
      }),
      []
    ),
  })

  /**
   * 拉取抽屉中两个分组的最新数据。
   * 异常策略：失败时不抛出，保留当前 UI 状态，避免抽屉交互被中断。
   */
  async function refresh(): Promise<void> {
    try {
      await Promise.all([
        fetchAgentRecords({
          size: HOME_HISTORY_PREVIEW_LIMIT,
          current: 1,
          record_type: HOME_HISTORY_RECORD_TYPE.AGENT,
        }),
        fetchConversationRecords({
          size: HOME_HISTORY_PREVIEW_LIMIT,
          current: 1,
          record_type: HOME_HISTORY_RECORD_TYPE.CONVERSATION,
        }),
      ])
    } catch {
      return
    }
  }

  /**
   * 切换某个历史分组的展开状态。
   */
  function toggleSection(sectionKey: HistorySectionKey): void {
    if (expandedSections === sectionKey) {
      return setExpandedSections('')
    }
    setExpandedSections(sectionKey)
  }

  /**
   * 跳转到完整历史页并关闭抽屉。
   */
  function openHistoryPage(
    recordType:
      | typeof HOME_HISTORY_RECORD_TYPE.AGENT
      | typeof HOME_HISTORY_RECORD_TYPE.CONVERSATION
  ): void {
    onVisibilityChange(false)
    navigate(`/app/history?type=${recordType}`)
  }

  /**
   * 打开指定会话并关闭抽屉。
   */
  function openConversation(item: AgentHistoryItem): void {
    if (!item.chat_id?.trim()) {
      return
    }
    onVisibilityChange(false)
    navigate(getHomeConversationPath(item.chat_id))
  }

  /**
   * 最近使用分组需要回到智能体对话页，而不是首页通用会话页。
   */
  function openAgentConversation(item: AgentHistoryItem): void {
    if (!item.flow_id || !item.flow_type) {
      return
    }
    onVisibilityChange(false)
    navigate(
      getAgentConversationPath(item.flow_id, item.flow_type, item.chat_id)
    )
  }

  /**
   * 在抽屉内直接创建新对话，并同步关闭抽屉。
   */
  function handleNewConversation(): void {
    onVisibilityChange(false)
    onNewConversation?.()
  }

  /**
   * 暴露给父组件的刷新方法。
   */
  useImperativeHandle(
    ref,
    () => ({
      refresh,
    }),
    []
  )

  return (
    <DialogPrimitive.Root open={visibility} onOpenChange={onVisibilityChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay asChild>
          <Mask className='z-50' />
        </DialogPrimitive.Overlay>
        <DialogPrimitive.Content
          className={cn(
            'fixed inset-y-0 left-0 z-50 w-[321px] max-w-[calc(100vw-54px)]',
            'border-none p-0 shadow-none focus:outline-none',
            'bg-[linear-gradient(185.02deg,#F1F7FF_0.69%,#F5F4FF_8.01%,#FFFFFF_16.69%)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left',
            'data-[state=closed]:duration-250 data-[state=open]:duration-300'
          )}
        >
          <div className='relative h-full '>
            <div className='flex justify-center w-full mb-3 absolute top-3'>
              {onNewConversation ? (
                <CreateChatButton
                  className='justify-center w-full mx-3'
                  onClick={handleNewConversation}
                />
              ) : null}
            </div>
            <div className='flex h-full flex-col py-[70px]'>

              <div className='min-h-0 flex-1 overflow-y-auto'>
                <MenuRow
                  title={t('home.historyDrawer.recentUsed')}
                  icon={<Clock3 className='h-5 w-5 text-[#717A89]' />}
                  isOpen={expandedSections === 'AGENT'}
                  onToggle={() => {
                    toggleSection('AGENT')
                  }}
                />

                <HistoryPreviewList
                  items={agentRecordsData?.content || []}
                  loading={agentRecordsLoading}
                  animationNonce={animationNonce}
                  visible={expandedSections === 'AGENT'}
                  loadingText={t('home.historyDrawer.loading')}
                  emptyText={t('home.historyDrawer.empty')}
                  unnamedText={t('home.historyDrawer.unnamed')}
                  viewAllText={t('home.historyDrawer.viewAll')}
                  onOpenItem={openAgentConversation}
                  onOpenFullPage={() => {
                    openHistoryPage(HOME_HISTORY_RECORD_TYPE.AGENT)
                  }}
                />
                <div className='h-px w-full bg-[#E1E3EF]' />

                <MenuRow
                  title={t('home.historyDrawer.conversation')}
                  icon={<MessageCircle className='h-5 w-5 text-[#717A89]' />}
                  isOpen={expandedSections === 'CONVERSATION'}
                  onToggle={() => {
                    toggleSection('CONVERSATION')
                  }}
                />
                <HistoryPreviewList
                  items={conversationRecordsData?.content || []}
                  loading={conversationRecordsLoading}
                  animationNonce={animationNonce}
                  visible={expandedSections === 'CONVERSATION'}
                  loadingText={t('home.historyDrawer.loading')}
                  emptyText={t('home.historyDrawer.empty')}
                  unnamedText={t('home.historyDrawer.unnamed')}
                  viewAllText={t('home.historyDrawer.viewAll')}
                  onOpenItem={openConversation}
                  onOpenFullPage={() => {
                    openHistoryPage(HOME_HISTORY_RECORD_TYPE.CONVERSATION)
                  }}
                />
                <div className='h-px w-full bg-[#E1E3EF]' />
              </div>
            </div>

            <div className='absolute bottom-0 w-full border-t border-[#E1E3EF] bg-[white] px-4 py-4 pb-[calc(16px+env(safe-area-inset-bottom))]'>
              <button
                type='button'
                className='flex w-full items-center gap-3 rounded-[12px] text-left transition hover:bg-[#f3f6fb]'
                onClick={() => navigate('/app/my')}
              >
                <div className='flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white'>
                  {userInfo?.imageUrl ? (
                    <img
                      src={userInfo.imageUrl}
                      alt=''
                      aria-hidden='true'
                      className='h-10 w-10 rounded-full object-cover'
                    />
                  ) : (
                    <span
                      className={cn(
                        'flex h-10 w-10 items-center justify-center rounded-full text-[16px] leading-[22px] font-semibold',
                        'p-3px truncate bg-[#F5F4FF] text-[10px] text-[#415A80]'
                      )}
                    >
                      {userInfo?.username}
                    </span>
                  )}
                </div>

                <div className='min-w-0 flex-1'>
                  <p className='truncate text-[16px] leading-[22px] font-semibold text-[#22262B]'>
                    {userInfo?.username}
                  </p>
                  {userInfo?.email ? (
                    <p className='truncate text-[12px] leading-[17px] text-[#5F6873]'>
                      {userInfo.email}
                    </p>
                  ) : null}
                </div>
                <ChevronRight className='h-5 w-5 text-[#8E95A2]' />
              </button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
})

export default History
