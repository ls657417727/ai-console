import {
  type RefObject,
  startTransition,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from 'react'
import type {
  AgentCategory,
  AgentItem,
  PageDataAgentItem,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { ChevronRight } from 'lucide-react'
import agentCreator from '@/assets/imgs/agentSquare/agentCreator.svg'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import agentSquareLogo from '@/assets/imgs/agentSquare/agentSquareLogo.png'
import clock from '@/assets/imgs/agentSquare/clock.svg'
import hot from '@/assets/imgs/agentSquare/hot.svg'
import defaultAgentPng from '@/assets/imgs/home/default-agent.png'
import { AgentEmptyState } from '@/components/agent-empty-state'
import { cn, getImageUrlById } from '@/lib/utils'
import { getHomeAgentPath } from '@/pages/home/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CreateDialog } from './components/create-dialog'
import { mobileApiPortalAgentAgentCreateAgentPost } from '@/servers'
import { useAuth } from '@/context/auth-provider'
import { createAgentSetValue } from './cache/create-agent'

export const HOT_COMMON_TAB = 'hot-common' as const
export const SELECTED_TAB = 'selected' as const
export const MY_TAB = 'my' as const
export const OTHER = 'other' as const
export const AGENT_PAGE_SIZE = 10

export type AgentTabKey =
  | typeof HOT_COMMON_TAB
  | typeof SELECTED_TAB
  | typeof MY_TAB
  | typeof OTHER
  | number
export type AgentListScope = 'recent' | 'hot' | 'selected' | 'tag'

export type AgentPresetTab = {
  key: AgentTabKey
  label: string
}

export type AgentListCardProps = {
  agent: AgentItem
  className?: string
  compact?: boolean
  isMyList?: boolean
}

export function buildAgentTabs(
  tags: AgentCategory[] | undefined,
  hotCommonLabel: string,
  selectedLabel: string,
  myLabel: string,
  other: string
): AgentPresetTab[] {
  const dynamicTabs =
    tags?.map((tag) => ({
      key: tag.id,
      label: tag.name,
    })) ?? []

  return [
    {
      key: HOT_COMMON_TAB,
      label: hotCommonLabel,
    },
    {
      key: SELECTED_TAB,
      label: selectedLabel,
    },
    {
      key: MY_TAB,
      label: myLabel,
    },
    ...dynamicTabs,
    {
      key: OTHER,
      label: other,
    },
  ]
}

export function createEmptyAgentPage(
  size = AGENT_PAGE_SIZE
): PageDataAgentItem {
  return {
    page: {
      total: 0,
      size,
    },
    content: [],
  }
}

export function getNextPageParam(
  allPages: PageDataAgentItem[]
): number | undefined {
  const lastPage = allPages.at(-1)
  const total = lastPage?.page.total ?? 0
  const loaded = allPages.reduce(
    (sum, current) => sum + current.content.length,
    0
  )

  if (loaded >= total) {
    return undefined
  }

  return allPages.length + 1
}

export function flattenAgentPages(pages: PageDataAgentItem[] | undefined) {
  if (!pages) {
    return []
  }

  const mergedAgents = pages.flatMap((page) => page.content)
  const seenAgentIds = new Set<number>()

  return mergedAgents.filter((agent) => {
    if (seenAgentIds.has(agent.id)) {
      return false
    }

    seenAgentIds.add(agent.id)
    return true
  })
}

export function getAgentChatPath(agent: AgentItem) {
  return getHomeAgentPath(agent.id, agent.flowType)
}

export function getAgentCreator(agent: AgentItem) {
  return agent.creatorName?.trim() || agent.creatorId || '--'
}

export function formatAgentMetric(value?: number) {
  return new Intl.NumberFormat('zh-CN').format(value ?? 0)
}

// 智能体发布状态枚举
export const AgentReleaseStatus = {
  ONLINE: 2, // 已发布
  UNRELEASED: 3, // 未发布
  MODIFIED: 4, // 已发布有修改
  OFFLINE: 5, // 已下架
  BUILTIN: 6, // 内置应用
} as const

export const SUBSCRIBE_AGENT_ID = -100001

export const SUBSCRIBE_AGENT: AgentItem = {
  id: SUBSCRIBE_AGENT_ID,
  name: 'AI问数订阅',
  description: '订阅系统开放的问数结果',
  flowType: 3,
  releaseStatus: AgentReleaseStatus.BUILTIN,
  visitCount: 0,
  creatorName: '系统',
}

export function prependSubscribeAgent(agents: AgentItem[]) {
  return [
    SUBSCRIBE_AGENT,
    ...agents.filter((agent) => agent.id !== SUBSCRIBE_AGENT_ID),
  ]
}

// 获取智能体发布状态文本
export function getAgentReleaseStatusText(status: number, t: (key: string, fallback: string) => string): string {
  switch (status) {
    case AgentReleaseStatus.ONLINE:
      return '' // 已发布时显示浏览量，不返回状态文本
    case AgentReleaseStatus.UNRELEASED:
      return t('agent.unreleased', '未发布')
    case AgentReleaseStatus.MODIFIED:
      return t('agent.modified', '已发布有修改')
    case AgentReleaseStatus.OFFLINE:
      return t('agent.offline', '已下架')
    case AgentReleaseStatus.BUILTIN:
      return t('agent.builtin', '内置应用')
    default:
      return t('agent.unreleased', '未发布')
  }
}

export function getAgentInitial(name: string) {
  return name.trim().charAt(0).toUpperCase() || 'A'
}

export function getAtaiAppDomain() {
  return window.serverConfig?.ATAI_DOMAIN || ''
}

export function createAgentEntry() {
  const ataiDomain = getAtaiAppDomain()
  const target = ataiDomain
    ? `${ataiDomain}/recommend/agent`
    : '/recommend/agent'
  window.location.href = target
}

export function useOpenAgent() {
  const navigate = useNavigate()

  return function openAgent(agent: AgentItem, options?: { isMyList?: boolean, customOpen?: (agent: AgentItem) => void }) {
    const isMyList = options?.isMyList ?? false
    if (agent.id === SUBSCRIBE_AGENT_ID) {
      navigate('/app/subscribe')
      return
    }

    // 我的列表中，flowType=3 且非已发布状态才跳转创建页面，其他情况直接进入对话
    const shouldNavigateToCreate = isMyList && agent.flowType === 3 && agent.releaseStatus !== AgentReleaseStatus.ONLINE

    if (shouldNavigateToCreate) {
      navigate(`/app/agent/create?id=${agent.id}`)
      return
    }

    if (options?.customOpen) {
      options.customOpen(agent)
      return
    }

    navigate(getAgentChatPath(agent))
  }
}


export function useInfiniteScrollTrigger(
  enabled: boolean,
  onReachBottom: () => void
): RefObject<HTMLDivElement | null> {
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const handleReachBottom = useEffectEvent(onReachBottom)

  useEffect(() => {
    if (!enabled || !sentinelRef.current) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleReachBottom()
        }
      },
      {
        rootMargin: '180px 0px',
      }
    )

    observer.observe(sentinelRef.current)

    return () => {
      observer.disconnect()
    }
  }, [enabled, handleReachBottom])

  return sentinelRef
}

export function AgentTabBar({
  activeTab,
  allowDeselect = false,
  className = 'relative',
  onDeselect,
  onTabChange,
  tabs,
}: {
  activeTab?: AgentTabKey | null
  allowDeselect?: boolean
  className?: string
  onDeselect?: () => void
  onTabChange: (tab: AgentTabKey) => void
  tabs: AgentPresetTab[]
}) {
  const activeTabValue =
    activeTab !== null && activeTab !== undefined ? String(activeTab) : ''
  const tabTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  useEffect(() => {
    if (!activeTabValue) {
      return
    }

    tabTriggerRefs.current[activeTabValue]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
      inline: 'center',
    })
  }, [activeTabValue, tabs])

  return (
    <Tabs
      className={className}
      onValueChange={(value) => {
        const nextTab = tabs.find((tab) => String(tab.key) === value)

        if (!nextTab) {
          return
        }

        if (allowDeselect && activeTab === nextTab.key) {
          return
        }

        startTransition(() => {
          onTabChange(nextTab.key)
        })
      }}
      value={activeTabValue}
    >
      <div className='no-scrollbar overflow-x-auto'>
        <TabsList className='h-auto min-w-max items-start gap-6 rounded-none bg-transparent p-0 text-inherit'>
          {tabs.map((tab) => {
            const active = activeTab === tab.key
            return (
              <TabsTrigger
                className={cn(
                  'relative h-auto shrink-0 rounded-none bg-transparent px-0 py-0 text-sm shadow-none ring-0 ring-offset-0 transition-colors',
                  'focus-visible:ring-0 focus-visible:ring-offset-0',
                  'data-[state=active]:bg-transparent data-[state=active]:shadow-none',
                  active
                    ? 'font-bold text-[#22262B]'
                    : 'font-medium text-[#5F6873]'
                )}
                key={String(tab.key)}
                onClick={() => {
                  if (allowDeselect && active) {
                    startTransition(() => {
                      onDeselect?.()
                    })
                  }
                }}
                ref={(node) => {
                  tabTriggerRefs.current[String(tab.key)] = node
                }}
                value={String(tab.key)}
              >
                <span className='flex flex-col items-center gap-2'>
                  <span>{tab.label}</span>
                  <span
                    className={cn(
                      'h-[2px] w-4 rounded-full bg-[#22262B] transition-opacity',
                      active ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                </span>
              </TabsTrigger>
            )
          })}
        </TabsList>
      </div>
    </Tabs>
  )
}

export function AgentScaffold({
  children,
  tabs,
  activeTab,
  onTabChange,
  showCreateButton = true,
  className = ''
}: {
  children: React.ReactNode
  tabs?: AgentPresetTab[]
  activeTab?: AgentTabKey
  onTabChange?: (tab: AgentTabKey) => void
  showCreateButton?: boolean
  className?: string
}) {
  return (
    <div className={cn('relative min-h-full bg-[linear-gradient(180deg,#f5f6fc_0%,#eef1f8_100%)] text-[#20242d]', className)}>
      <div className='relative overflow-hidden px-4 pt-[calc(var(--mobile-header-offset,0px)+1rem)] pb-2'>
        <img
          alt=''
          className='pointer-events-none absolute top-0 right-0 h-[120px] w-[120px] opacity-95'
          src={agentSquareLogo}
        />
        {tabs && activeTab !== undefined && onTabChange ? (
          <AgentTabBar
            activeTab={activeTab}
            onTabChange={onTabChange}
            tabs={tabs}
          />
        ) : null}
      </div>

      <div className='relative min-h-[calc(100svh-112px)] rounded-t-[32px] bg-white px-4 pt-4  shadow-[0_-18px_48px_rgba(15,23,42,0.05)]'>
        {children}
      </div>

      {showCreateButton ? <CreateAgentButton /> : null}
    </div>
  )
}

export function SectionHeader({
  actionLabel,
  icon,
  onAction,
  title,
}: {
  actionLabel?: string
  icon?: React.ReactNode
  onAction?: () => void
  title: string
}) {
  return (
    <div className='mb-4 flex items-center justify-between'>
      <div className='flex items-center gap-2'>
        <span className='h-5 w-5'>{icon}</span>
        <span className='text-base font-semibold text-[#20242d]'>{title}</span>
      </div>
      {actionLabel && onAction ? (
        <button
          className='flex items-center gap-1 text-xs text-[#999999] transition active:opacity-70'
          onClick={onAction}
          type='button'
        >
          <span>{actionLabel}</span>
          <ChevronRight className='h-4 w-4' />
        </button>
      ) : null}
    </div>
  )
}

export function SectionHeaderSkeleton() {
  return (
    <div className='mb-4 flex items-center justify-between'>
      <div className='flex items-center gap-2'>
        <div className='h-5 w-5 animate-pulse rounded-[4px] bg-[#edf1f7]' />
        <div className='h-6 w-24 animate-pulse rounded-md bg-[#edf1f7]' />
      </div>
      <div className='flex items-center gap-1'>
        <div className='h-4 w-8 animate-pulse rounded-full bg-[#edf1f7]' />
        <div className='h-4 w-4 animate-pulse rounded-full bg-[#edf1f7]' />
      </div>
    </div>
  )
}

export function RecentUsageSection({
  actionLabel,
  agents,
  emptyText,
  onAction,
}: {
  actionLabel: string
  agents: AgentItem[]
  emptyText: string
  onAction: () => void
}) {
  const { t } = useTranslation()

  return (
    <section>
      <SectionHeader
        actionLabel={actionLabel}
        icon={<img src={clock} alt='clock' />}
        onAction={onAction}
        title={t('agent.recentUsed')}
      />
      {agents.length > 0 ? (
        <div className='grid grid-cols-3 gap-3'>
          {agents.map((agent) => (
            <AgentQuickCard
              agent={agent}
              key={agent.id}
            />
          ))}
        </div>
      ) : (
        <AgentEmptyState description={emptyText} />
      )}
    </section>
  )
}

export function HotRankingSection({
  actionLabel,
  agents,
  emptyText,
  onAction,
}: {
  actionLabel: string
  agents: AgentItem[]
  emptyText?: string
  onAction: () => void
}) {
  const { t } = useTranslation()
  return (
    <section className='mt-8'>
      <SectionHeader
        actionLabel={actionLabel}
        icon={<img src={hot} alt='hot' />}
        onAction={onAction}
        title={t('agent.hotRanking')}
      />
      {agents.length === 0 ? (
        <AgentEmptyState description={emptyText ?? t('agent.emptyHot')} />
      ) : (
        <AgentCardList agents={agents} />
      )}
    </section>
  )
}

export function AgentCardList({
  agents,
  emptyText,
  isLoading,
  loadMoreRef,
  loadingMore,
  isMyList,
}: {
  agents: AgentItem[]
  emptyText?: string
  isLoading?: boolean
  loadMoreRef?: RefObject<HTMLDivElement | null>
  loadingMore?: boolean
  isMyList?: boolean
}) {
  if (isLoading) {
    return (
      <div>
        {Array.from({ length: 4 }).map((_, index) => (
          <AgentListCardSkeleton
            className={cn(index !== 3 && 'border-b border-[#edf0f5]')}
            key={`skeleton-${index}`}
          />
        ))}
      </div>
    )
  }

  if (agents.length === 0) {
    return <AgentEmptyState description={emptyText ?? '暂无智能体'} />
  }

  return (
    <div>
      {agents.map((agent, index) => (
        <AgentListCard
          agent={agent}
          className={cn(
            index !== agents.length - 1 && 'border-b border-[#edf0f5]'
          )}
          key={agent.id}
          isMyList={isMyList}
        />
      ))}
      {loadMoreRef ? <div className='h-2' ref={loadMoreRef} /> : null}
      {loadingMore ? (
        <div className='pt-2'>
          {Array.from({ length: 2 }).map((_, index) => (
            <AgentListCardSkeleton
              className={cn(index !== 1 && 'border-b border-[#edf0f5]')}
              key={`loading-more-${index}`}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

// AgentListCard 组件用于显示智能体列表卡片
export function AgentListCard({
  agent,
  className,
  compact = false,
  isMyList,
}: AgentListCardProps) {
  const { t } = useTranslation()
  const open = useOpenAgent()
  const isSubscribeAgent = agent.id === SUBSCRIBE_AGENT_ID

  function handleOpen() {
    open(agent, { isMyList })
  }

  // 获取状态文本或浏览量
  const getStatusOrVisitCount = () => {
    if (!isMyList) {
      return `${t('agent.visitCount')}: ${formatAgentMetric(agent.visitCount)}`
    }
    // 我的列表中，已发布状态显示浏览量，其他状态显示对应状态文本
    if (agent.releaseStatus === AgentReleaseStatus.ONLINE) {
      return `${t('agent.visitCount')}: ${formatAgentMetric(agent.visitCount)}`
    }
    return getAgentReleaseStatusText(agent.releaseStatus ?? AgentReleaseStatus.UNRELEASED, t)
  }

  return (
    <button
      className={cn(
        'flex w-full items-start gap-4 py-5 text-left transition active:opacity-85',
        compact && 'py-4',
        className
      )}
      onClick={handleOpen}
      type='button'
    >
      <AgentAvatar
        agent={agent}
        className='h-14 w-14'
        fallbackClassName='bg-[linear-gradient(135deg,#d8e8ff_0%,#eef3ff_100%)] text-[#4b5a75]'
      />
      <div className='flex min-w-0 flex-col gap-2'>
        <div className='flex flex-col gap-1'>
          <div className='line-clamp-1 text-base font-semibold text-[#22262B] truncate'>
            {agent.name}
          </div>
          <p className='line-clamp-2 h-8 text-xs leading-4 text-[#22262B]'>
            {agent.description || '--'}
          </p>
        </div>
        {!isSubscribeAgent ? (
          <div className='flex items-center gap-8 text-xs text-[#5F6873]'>
            <span>
              {getStatusOrVisitCount()}
            </span>
            <span>
              {t('agent.creator')}: {getAgentCreator(agent)}
            </span>
          </div>
        ) : null}
      </div>
    </button>
  )
}

export function AgentQuickCard({
  agent,
}: {
  agent: AgentItem
}) {
  const open = useOpenAgent()

  function handleOpen() {
    open(agent)
  }

  return (
    <div
      className='flex w-full flex-col items-center gap-2 rounded-[6px] bg-[#f7f8fb] p-2 text-center transition active:opacity-85'
      onClick={handleOpen}
    >
      <AgentAvatar
        agent={agent}
        className='h-14 w-14'
        fallbackClassName='bg-[linear-gradient(135deg,#d8e8ff_0%,#eef3ff_100%)] text-[#4b5a75]'
      />
      <div className='w-full overflow-hidden'>
        <div className='line-clamp-1 text-[14px] leading-6 font-medium text-[#20242d]'>
          {agent.name}
        </div>
      </div>
    </div>
  )
}

export function AgentAvatar({
  agent,
  className,
  fallbackClassName,
}: {
  agent: AgentItem
  className?: string
  fallbackClassName?: string
}) {
  const [logoUrl, setLogoUrl] = useState(defaultAgentPng)

  useEffect(() => {
    let cancelled = false
    setLogoUrl(defaultAgentPng)

    if (!agent.logo?.trim()) {
      return
    }

    void getImageUrlById(agent.logo).then((resolvedUrl) => {
      if (cancelled || !resolvedUrl) return
      setLogoUrl(resolvedUrl)
    })

    return () => {
      cancelled = true
    }
  }, [agent.logo])

  return (
    <Avatar className={cn('rounded-full', className)}>
      <AvatarImage alt={agent.name} src={logoUrl} />
      <AvatarFallback
        className={cn('text-base font-semibold uppercase', fallbackClassName)}
      >
        {getAgentInitial(agent.name)}
      </AvatarFallback>
    </Avatar>
  )
}
export function CreateAgentButton() {
  const { ownSpaceInfo } = useAuth()
  const nav = useNavigate()
  const { t } = useTranslation()
  const [showDialog, setShowDialog] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const onSubmit = async (desc: string) => {
    setSubmitting(true)
    const { error, data } = await mobileApiPortalAgentAgentCreateAgentPost({
      space_id: ownSpaceInfo?.id as number,
      description: desc
    });
    setSubmitting(false);
    if (!error) {
      data && createAgentSetValue(data.id, {
        ...data,
        spaceId: ownSpaceInfo?.id as number
      })
      nav(
        `/app/agent/create?id=${data?.id}`
      )
    }
  }
  return (
    <div className='pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+86px)] z-50 flex justify-center'>
      <Button
        className='pointer-events-auto flex h-12 w-[152px] flex-row items-center gap-2 rounded-[60px] bg-[linear-gradient(90deg,#3388FF_0%,#B168FF_100%)] px-4 py-2 text-[16px] font-semibold text-white shadow-[0px_4px_16px_rgba(19,70,182,0.12)] hover:opacity-95'
        onClick={() => setShowDialog(true)}
        type='button'
      >
        <img src={agentCreator} alt="" className='w-6 h-6' />
        {/* <Sparkles className='h-5 w-5' /> */}
        <span>{t('agent.createAgent')}</span>
      </Button>
      <CreateDialog open={showDialog} onOpenChange={setShowDialog} onSubmit={onSubmit} submitting={submitting} />
    </div>
  )
}

export function AgentListCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-start gap-4 py-5', className)}>
      <div className='h-14 w-14 shrink-0 animate-pulse rounded-full bg-[#edf1f7]' />
      <div className='flex min-w-0 flex-1 flex-col gap-2'>
        <div className='flex flex-col gap-1'>
          <div className='h-6 w-2/5 max-w-[160px] animate-pulse rounded-md bg-[#edf1f7]' />
          <div className='space-y-1'>
            <div className='h-3.5 w-full animate-pulse rounded-full bg-[#edf1f7]' />
            <div className='h-3.5 w-5/6 animate-pulse rounded-full bg-[#edf1f7]' />
          </div>
        </div>
        <div className='flex items-center gap-8'>
          <div className='h-4 w-24 animate-pulse rounded-full bg-[#edf1f7]' />
          <div className='h-4 w-28 animate-pulse rounded-full bg-[#edf1f7]' />
        </div>
      </div>
    </div>
  )
}

export function AgentSectionSkeleton() {
  return (
    <div>
      <SectionHeaderSkeleton />
      <div className='grid grid-cols-3 gap-3'>
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            className='flex flex-col items-center gap-2 rounded-[6px] bg-[#f7f8fb] p-2'
            key={index}
          >
            <div className='h-14 w-14 animate-pulse rounded-full bg-[#e8edf6]' />
            <div className='w-full pt-1'>
              <div className='mx-auto h-6 w-4/5 animate-pulse rounded-md bg-[#e8edf6]' />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
