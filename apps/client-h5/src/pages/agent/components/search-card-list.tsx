import type { RefObject } from 'react'
import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import type { AgentItem, WorkStationItem } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  mobileApiPortalWorkStationAddPost,
  mobileApiPortalWorkStationListGet,
  mobileApiPortalWorkStationRemovePost,
} from '@/servers/api/atai-agent-platform/portal/portal'
import { useTranslation } from 'react-i18next'
import collectIcon from '@/assets/imgs/agentSquare/collect.svg'
import confirmCollectIcon from '@/assets/imgs/agentSquare/confirmCollect.svg'
import { cn } from '@/lib/utils'
import { toast } from '@/components/ui/sonner'
import { AgentEmptyState } from '@/components/agent-empty-state'
import { AgentAvatar, formatAgentMetric, getAgentCreator, useOpenAgent } from '../shared'

export type SearchAgentCardItem = AgentItem & {
  isCollected?: boolean;
  isInWorkStation?: boolean;
}

type SearchCardListProps = {
  agents: SearchAgentCardItem[]
  emptyText?: string
  isLoading?: boolean
  loadMoreRef?: RefObject<HTMLDivElement | null>
  loadingMore?: boolean
}

function SearchCardSkeleton() {
  return (
    <div className='flex items-center gap-3 py-4'>
      <div className='h-9 w-9 shrink-0 animate-pulse rounded-full bg-[#eef1f6]' />
      <div className='min-w-0 flex-1 space-y-2'>
        <div className='h-4 w-28 animate-pulse rounded-full bg-[#eef1f6]' />
        <div className='h-3 w-40 animate-pulse rounded-full bg-[#eef1f6]' />
      </div>
      <div className='h-9 w-9 shrink-0 animate-pulse rounded-full bg-[#eef1f6]' />
    </div>
  )
}

function SearchAgentCard({
  agent,
  isCollected,
  isPending,
  onToggleCollect,
}: {
  agent: SearchAgentCardItem
  isCollected: boolean
  isPending: boolean
  onToggleCollect: (agent: SearchAgentCardItem) => void
}) {
  const { t } = useTranslation()
  const openAgent = useOpenAgent()

  return (
    <div
      className='cursor-pointer transition active:opacity-85'
      onClick={() => openAgent(agent)}
    >
      <div className='flex items-center justify-between py-4 [content-visibility:auto]'>
        <div className=' overflow-hidden'>
          <div className='flex items-center gap-3'>
            <AgentAvatar
              agent={agent}
              className='h-9 w-9 shrink-0'
              fallbackClassName='bg-[linear-gradient(135deg,#d8e8ff_0%,#eef3ff_100%)] text-[#4b5a75]'
            />
            <div className='flex min-w-0 flex-col gap-1'>
              <div className='line-clamp-1 text-base leading-[1.2] font-semibold text-[#22262B]'>
                {agent.name}
              </div>
              <div className='line-clamp-1 text-xs leading-none text-[#6E7683]'>
                {agent.description?.trim() || '--'}
              </div>
            </div>
          </div>
          <div className='flex pl-12 truncate items-center gap-8 text-xs text-[#5F6873] mt-1'>
            <span className='w-[80px]'>
              访问量：{formatAgentMetric(agent.visitCount)}
            </span>
            <span className=' truncate flex-1'>
              {t('agent.creator')}：{getAgentCreator(agent)}
            </span>
          </div>
        </div>

        <button
          aria-label={
            isCollected
              ? t('agent.search.removeWorkbench')
              : t('agent.search.addWorkbench')
          }
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition active:scale-95',
            isPending && 'cursor-not-allowed opacity-60'
          )}
          disabled={isPending}
          onClick={(e) => {
            e.stopPropagation()
            onToggleCollect(agent)
          }}
          type='button'
        >
          <img
            alt=''
            aria-hidden='true'
            className='h-5 w-5'
            src={isCollected ? confirmCollectIcon : collectIcon}
          />
        </button>
      </div>
    </div>
  )
}

export function SearchCardList({
  agents,
  emptyText,
  isLoading,
  loadMoreRef,
  loadingMore,
}: SearchCardListProps) {
  const { t } = useTranslation()
  const [collectState, setCollectState] = useState<Record<number, boolean>>({})
  const [pendingIds, setPendingIds] = useState<Record<number, boolean>>({})
  const [workspaceList, setWorkspaceList] = useState<WorkStationItem[]>([])
  useEffect(() => {
    const run = async () => {
      // await getWorkspaceList()
      setCollectState((current) => {
        const next: Record<number, boolean> = {}

        agents.forEach((agent) => {

          next[agent.id] = current[agent.id] ?? Boolean(agent.isCollected || agent.isInWorkStation)
        })

        return next
      })
    }
    run()

  }, [agents])
  const getWorkspaceList = async () => {
    const { data, error } = await mobileApiPortalWorkStationListGet()
    if (error) {
      throw error
    }
    setWorkspaceList(data || [])
  }
  const collectMutation = useMutation({
    mutationKey: ['agent-search-workstation'],
    mutationFn: async ({
      action,
      agent,
    }: {
      action: boolean
      agent: SearchAgentCardItem
    }) => {
      const requestData = {
        flow_id: agent.id,
        flow_type: agent.flowType,
      }
      const { error } = action
        ? await mobileApiPortalWorkStationAddPost(requestData)
        : await mobileApiPortalWorkStationRemovePost(requestData)

      if (error) {
        throw error
      }
    },
  })

  async function handleToggleCollect(agent: SearchAgentCardItem) {
    const previousCollected =
      collectState[agent.id] ?? Boolean(agent.isCollected)
    const nextCollected = !previousCollected

    setPendingIds((current) => ({
      ...current,
      [agent.id]: true,
    }))
    setCollectState((current) => ({
      ...current,
      [agent.id]: nextCollected,
    }))

    try {
      await collectMutation.mutateAsync({
        action: nextCollected,
        agent,
      })
      toast.success(
        nextCollected
          ? t('agent.search.addWorkbenchSuccess')
          : t('agent.search.removeWorkbenchSuccess')
      )
    } catch {
      setCollectState((current) => ({
        ...current,
        [agent.id]: previousCollected,
      }))
    } finally {
      setPendingIds((current) => {
        const next = { ...current }
        delete next[agent.id]
        return next
      })
    }
  }

  if (isLoading) {
    return (
      <div>
        {Array.from({ length: 4 }).map((_, index) => (
          <SearchCardSkeleton key={`search-card-skeleton-${index}`} />
        ))}
      </div>
    )
  }

  if (agents.length === 0) {
    return <AgentEmptyState description={emptyText ?? '暂无智能体'} />
  }

  return (
    <div>
      {agents.map((agent) => (
        <SearchAgentCard
          agent={agent}
          isCollected={collectState[agent.id] ?? Boolean(agent.isCollected ?? agent.isInWorkStation)}
          isPending={Boolean(pendingIds[agent.id])}
          key={agent.id}
          onToggleCollect={(nextAgent) => {
            void handleToggleCollect(nextAgent)
          }}
        />
      ))}
      {loadMoreRef ? <div className='h-2' ref={loadMoreRef} /> : null}
      {loadingMore ? (
        <div className='pt-2'>
          {Array.from({ length: 2 }).map((_, index) => (
            <SearchCardSkeleton key={`search-card-loading-${index}`} />
          ))}
        </div>
      ) : null}
    </div>
  )
}
