import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getHomeAgentPath,
  saveHomeReturnConversationId,
} from '@/pages/home/shared'
import type {
  WorkbenchAgentInfo,
  WorkStationItem,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  mobileApiPortalWorkStationListGet,
  mobileApiPortalWorkStationRecommendedGet,
  mobileApiPortalWorkStationRemovePost,
} from '@/servers/api/atai-agent-platform/portal/portal'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Add from '@/assets/svgs/workspace/add.svg'
import Added from '@/assets/svgs/workspace/added.svg'
import Delete from '@/assets/svgs/workspace/delete.svg'
import Recommend from '@/assets/svgs/workspace/recommend.svg'
import { cn, getImageUrlById } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { toast } from '@/components/ui/sonner'
import { AgentScaffold, AgentReleaseStatus } from '../agent/shared'

const MY_WORKSPACE_QUERY_KEY = ['workspace-my-agents'] as const
const RECOMMENDED_QUERY_KEY = ['workspace-recommended-agents'] as const
const isInIframe = window.self !== window.top

type WorkspacePreviewMessage = {
  type?: any
  action?: any
  data?: {
    agentList?: any[]
    agentInfoList?: any[]
  }
}

type WorkspaceAgent = {
  id: number
  flowType: number
  name: string
  logo?: string
  status?: number
}

function getAgentKey(agent: Pick<WorkspaceAgent, 'id' | 'flowType'>) {
  return `${agent.id}-${agent.flowType}`
}

function normalizeMyWorkspaceAgent(item: WorkStationItem): WorkspaceAgent {
  return {
    id: item.flow_id,
    flowType: item.flow_type,
    name: item.name,
    logo: item.logo,
    status: item.status,
  }
}

function normalizeRecommendedAgent(item: WorkbenchAgentInfo): WorkspaceAgent {
  return {
    id: item.id,
    flowType: item.flowType,
    name: item.name,
    logo: item.logo,
  }
}

function getAgentPath(agent: WorkspaceAgent) {
  return getHomeAgentPath(agent.id, agent.flowType)
}

function WorkspaceSectionHeader({
  title,
  icon,
  action,
}: {
  title: string
  icon: ReactNode
  action?: ReactNode
}) {
  return (
    <div className='mb-4 flex items-center justify-between'>
      <div className='flex items-center gap-2'>
        <span className='flex h-5 w-5 items-center justify-center rounded-[10px]'>
          {icon}
        </span>
        <h2 className='text-base font-semibold'>{title}</h2>
      </div>
      {action ?? null}
    </div>
  )
}

function WorkspaceAgentAvatar({ name, logo }: { name: string; logo?: string }) {
  const [logoUrl, setLogoUrl] = useState('')
  useEffect(() => {
    let cancelled = false
    setLogoUrl('')
    if (!logo?.trim()) {
      return
    }

    void getImageUrlById(logo).then((url) => {
      if (cancelled || !url) {
        return
      }
      setLogoUrl(url)
    })

    return () => {
      cancelled = true
    }
  }, [logo])

  return (
    <Avatar className='h-[56px] w-[56px] rounded-full bg-[#e8ebf2]'>
      {logoUrl ? <AvatarImage alt={name} src={logoUrl} /> : null}
      <AvatarFallback className='font-semibold'>
        {name?.trim().charAt(0) || 'A'}
      </AvatarFallback>
    </Avatar>
  )
}

function WorkspaceGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className='grid grid-cols-3 gap-x-3 gap-y-6'>
      {Array.from({ length: count }).map((_, index) => (
        <div className='relative w-full rounded-[14px]' key={index}>
          <div className='flex w-full flex-col items-center gap-2 rounded-[6px] p-2'>
            <div className='h-[56px] w-[56px] animate-pulse rounded-full bg-[#e4e7ee]' />
            <div className='h-3 w-full animate-pulse rounded-full bg-[#e4e7ee]' />
          </div>
        </div>
      ))}
    </div>
  )
}

function WorkspaceEmptyState({ text }: { text: string }) {
  return <div className='py-5 text-center text-sm text-[#8a919d]'>{text}</div>
}

function WorkspaceCard({
  agent,
  onClick,
  removable,
  showRemove,
  removePending,
  onRemove,
  onStartLongPress,
  onStopLongPress,
}: {
  agent: WorkspaceAgent
  onClick: () => void
  removable?: boolean
  showRemove?: boolean
  removePending?: boolean
  onRemove?: () => void
  onStartLongPress?: () => void
  onStopLongPress?: () => void
}) {
  return (
    <div
      className={cn(
        'relative w-full rounded-[14px]',
        showRemove && 'bg-[#F6F8FA]'
      )}
    >
      <div
        className='flex w-full flex-col items-center gap-2 rounded-[6px] p-2 text-center transition active:opacity-80 select-none'
        onClick={onClick}
        onPointerCancel={onStopLongPress}
        onPointerDown={onStartLongPress}
        onPointerLeave={onStopLongPress}
        onPointerUp={onStopLongPress}
        style={{
          userSelect: 'none',
          WebkitTouchCallout: 'none',
          WebkitUserSelect: 'none',
        }}
      >
        <WorkspaceAgentAvatar logo={agent.logo} name={agent.name} />
        <span className='line-clamp-1 w-full text-xs'>{agent.name}</span>
      </div>
      {removable && showRemove ? (
        <div
          aria-label='remove'
          className={cn(
            'absolute top-0 right-0 flex h-8 w-8 items-center justify-center rounded-tr-[6px] rounded-bl-[6px] bg-[#FFECE8] transition active:scale-95',
            removePending && 'cursor-not-allowed opacity-60'
          )}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
            onRemove?.()
          }}
        >
          <img src={Delete} alt='' width='18' height='18' />
        </div>
      ) : null}
    </div>
  )
}

export default function WorkspacePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()
  const longPressTimerRef = useRef<number | null>(null)
  const longPressTriggeredRef = useRef(false)
  const [activeRemoveAgentKey, setActiveRemoveAgentKey] = useState<
    string | null
  >(null)
  const [pendingRemoveMap, setPendingRemoveMap] = useState<
    Record<string, boolean>
  >({})
  const [previewRecommendedAgents, setPreviewRecommendedAgents] = useState<
    WorkbenchAgentInfo[] | null
  >(null)
  const workspaceConversationId =
    searchParams.get('conversationId')?.trim() || null

  useEffect(() => {
    if (!workspaceConversationId) {
      return
    }

    saveHomeReturnConversationId(workspaceConversationId)
  }, [workspaceConversationId])

  const myWorkspaceQuery = useQuery<WorkStationItem[]>({
    queryFn: async () => {
      const { data, error } = await mobileApiPortalWorkStationListGet()
      if (error) {
        throw error
      }
      return data ?? []
    },
    queryKey: MY_WORKSPACE_QUERY_KEY,
  })

  const recommendedQuery = useQuery<WorkbenchAgentInfo[]>({
    queryFn: async () => {
      const { data, error } = await mobileApiPortalWorkStationRecommendedGet()
      if (error) {
        throw error
      }
      return data ?? []
    },
    queryKey: RECOMMENDED_QUERY_KEY,
    enabled: !isInIframe,
  })

  const myAgents = useMemo(
    () => (myWorkspaceQuery.data ?? []).map(normalizeMyWorkspaceAgent),
    [myWorkspaceQuery.data]
  )
  const recommendedAgents = useMemo(() => {
    if (previewRecommendedAgents !== null) {
      return previewRecommendedAgents.map(normalizeRecommendedAgent)
    }
    return (recommendedQuery.data ?? []).map(normalizeRecommendedAgent)
  }, [previewRecommendedAgents, recommendedQuery.data])

  const removeMutation = useMutation({
    mutationFn: async (agent: WorkspaceAgent) => {
      const { error } = await mobileApiPortalWorkStationRemovePost({
        flow_id: agent.id,
        flow_type: agent.flowType,
      })

      if (error) {
        throw error
      }

      return agent
    },
  })

  useEffect(() => {
    const handleWorkspaceConfigMessage = (
      event: MessageEvent<WorkspacePreviewMessage>
    ) => {
      const payload = event.data
      console.log('接收到的工作消息', payload)
      if (!payload || typeof payload !== 'object') return
      if (payload.type !== 'onPortalMobileWorkspaceConfig') return
      if (payload.action !== 'updatePreview') return
      if (!payload.data || typeof payload.data !== 'object') return

      const agentInfoList = payload.data.agentInfoList
      if (Array.isArray(agentInfoList)) {
        setPreviewRecommendedAgents(agentInfoList as WorkbenchAgentInfo[])
      }
    }

    window.addEventListener('message', handleWorkspaceConfigMessage)
    return () => {
      window.removeEventListener('message', handleWorkspaceConfigMessage)
    }
  }, [])

  function stopLongPress() {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  function startLongPress(agentKey: string) {
    stopLongPress()
    longPressTriggeredRef.current = false
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true
      setActiveRemoveAgentKey(agentKey)
    }, 420)
  }

  async function handleRemove(agent: WorkspaceAgent) {
    const agentKey = getAgentKey(agent)

    setPendingRemoveMap((current) => ({
      ...current,
      [agentKey]: true,
    }))

    try {
      await removeMutation.mutateAsync(agent)

      queryClient.setQueryData<WorkStationItem[]>(
        MY_WORKSPACE_QUERY_KEY,
        (current) =>
          (current ?? []).filter(
            (item) =>
              !(item.flow_id === agent.id && item.flow_type === agent.flowType)
          )
      )
      setActiveRemoveAgentKey((current) =>
        current === agentKey ? null : current
      )
      toast.success(
        t('agent.search.removeWorkbenchSuccess', {
          defaultValue: '已从工作台移除',
        })
      )
    } catch {
      toast.error(t('common.error', { defaultValue: '操作失败，请稍后重试' }))
    } finally {
      setPendingRemoveMap((current) => {
        const next = { ...current }
        delete next[agentKey]
        return next
      })
    }
  }

  useEffect(
    () => () => {
      stopLongPress()
    },
    []
  )

  return (
    <AgentScaffold showCreateButton={false}>
      <div
        onClick={() => {
          if (activeRemoveAgentKey) {
            setActiveRemoveAgentKey(null)
          }
        }}
      >
        <section>
          <WorkspaceSectionHeader
            icon={
              <span className='flex h-5 w-5 items-center justify-center rounded-[10px] bg-[linear-gradient(180deg,#ffb067_0%,#ff8a3d_100%)] text-white'>
                {/* <Add className='h-4 w-4' /> */}
                <img src={Recommend} alt='' width='20' height='20' />
              </span>
            }
            title={t('workspace.recommended', { defaultValue: '推荐使用' })}
          />
          {recommendedQuery.isLoading ||
          (isInIframe && previewRecommendedAgents === null) ? (
            <WorkspaceGridSkeleton />
          ) : recommendedAgents.length === 0 ? (
            <WorkspaceEmptyState
              text={t('workspace.emptyRecommended', {
                defaultValue: '暂无推荐智能体',
              })}
            />
          ) : (
            <div className='grid grid-cols-3 gap-x-3 gap-y-6'>
              {recommendedAgents.map((agent) => (
                <WorkspaceCard
                  agent={agent}
                  key={getAgentKey(agent)}
                  onClick={() => {
                    navigate(getAgentPath(agent))
                  }}
                />
              ))}
            </div>
          )}

          <div className='mt-8'>
            <WorkspaceSectionHeader
              action={
                <div
                  aria-label={t('workspace.add', {
                    defaultValue: '添加智能体',
                  })}
                  className='flex items-center justify-center transition active:scale-95'
                  onClick={() => {
                    navigate('/app/agent/search')
                  }}
                >
                  <img src={Add} alt='' width='24' height='24' />
                </div>
              }
              icon={<img src={Added} alt='' width='20' height='20' />}
              title={t('workspace.added', { defaultValue: '我添加的' })}
            />
            {myWorkspaceQuery.isLoading ? (
              <WorkspaceGridSkeleton />
            ) : myAgents.length === 0 ? (
              <WorkspaceEmptyState
                text={t('workspace.emptyMine', {
                  defaultValue: '暂未添加智能体',
                })}
              />
            ) : (
              <div className='grid grid-cols-3 gap-x-3 gap-y-6 pb-6'>
                {myAgents.map((agent) => {
                  const agentKey = getAgentKey(agent)
                  return (
                    <WorkspaceCard
                      agent={agent}
                      key={agentKey}
                      onClick={() => {
                        if (longPressTriggeredRef.current) {
                          longPressTriggeredRef.current = false
                          return
                        }

                        if (activeRemoveAgentKey === agentKey) {
                          setActiveRemoveAgentKey(null)
                          return
                        }

                        // flow_type = 3 且非已发布状态才跳转创建页面，其他情况直接进入对话
                        if (
                          agent.flowType === 3 &&
                          agent.status !== AgentReleaseStatus.ONLINE
                        ) {
                          navigate(`/app/agent/create?id=${agent.id}`)
                          return
                        }

                        navigate(getAgentPath(agent))
                      }}
                      onRemove={() => {
                        void handleRemove(agent)
                      }}
                      onStartLongPress={() => {
                        startLongPress(agentKey)
                      }}
                      onStopLongPress={stopLongPress}
                      removable
                      removePending={Boolean(pendingRemoveMap[agentKey])}
                      showRemove={activeRemoveAgentKey === agentKey}
                    />
                  )
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </AgentScaffold>
  )
}
