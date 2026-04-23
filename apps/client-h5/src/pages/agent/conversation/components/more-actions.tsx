import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  mobileApiPortalAgentAgentDeleteAgentPost,
  mobileApiPortalAgentAgentStatusPost,
  mobileApiPortalWorkStationAddPost,
  mobileApiPortalWorkStationRemovePost,
} from '@/servers'
import {
  Clock3,
  MoreHorizontal,
  PencilLine,
  Power,
  Share2,
  Star,
  Trash2,
  Workflow,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getClientH5AppDomain } from '@/lib/base-url'
import { cn, copyText } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import CollectButton from '@/components/common/collect-button'
import { invalidateAgentListQueries } from '../../query-options'
import ShareDrawer from './share-drawer'

type MoreActionsProps = {
  flowId: number
  flowType: number
  status: number
  title?: string
  showCollect?: boolean
  collected?: boolean
  onCollectSubmit?: (nextAction: boolean) => Promise<boolean | void>
  isInWorkStation?: boolean
  isMobileCreated?: boolean
  canManageActions?: boolean
  onStatusChange?: (nextStatus: number) => void
  showShareAction?: boolean
  showHistoryAction?: boolean
  staticOnly?: boolean
}

const ONLINE_STATUS = 2
const OFFLINE_STATUS = 5

export default function MoreActions({
  flowId,
  flowType,
  status,
  title,
  showCollect = false,
  collected = false,
  onCollectSubmit,
  isInWorkStation = false,
  isMobileCreated = false,
  canManageActions = false,
  onStatusChange,
  showShareAction = true,
  showHistoryAction,
  staticOnly = false,
}: MoreActionsProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { ownSpaceInfo } = useAuth()
  const { message } = useToast()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [open, setOpen] = useState(false)
  const [shareDrawerOpen, setShareDrawerOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [collectSubmitting, setCollectSubmitting] = useState(false)
  const [currentStatus, setCurrentStatus] = useState(status)
  const [currentCollected, setCurrentCollected] = useState(collected)
  const [inWorkStation, setInWorkStation] = useState(isInWorkStation)

  useEffect(() => {
    setCurrentStatus(status)
  }, [status])

  useEffect(() => {
    setCurrentCollected(collected)
  }, [collected])

  useEffect(() => {
    setInWorkStation(isInWorkStation)
  }, [isInWorkStation])

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  const isOnline = currentStatus === ONLINE_STATUS
  const shouldShowHistoryAction =
    showHistoryAction ?? (flowType === 3 || flowType === 2)
  const collectActionLabel = currentCollected ? '已收藏' : '收藏'
  // const collectActionLabel = collected ? '取消收藏' : '收藏'
  const statusActionLabel = isOnline ? '下线' : '上线'
  const workStationActionLabel = inWorkStation ? '从工作台移除' : '添加到工作台'
  const shareHost = getClientH5AppDomain()
  const normalizedShareHost =
    shareHost && /^https?:\/\//i.test(shareHost)
      ? shareHost.replace(/\/$/, '')
      : window.location.origin
  const shareLink = `${normalizedShareHost}/app/agent/conversation?flow_id=${flowId}&flow_type=${flowType}`

  const handleToggleStatus = async () => {
    if (submitting) return
    if (!ownSpaceInfo?.id) {
      message({
        variant: 'error',
        description: '缺少空间信息，暂时无法修改状态',
      })
      return
    }
    const nextStatus = isOnline ? OFFLINE_STATUS : ONLINE_STATUS
    setSubmitting(true)
    const { error } = await mobileApiPortalAgentAgentStatusPost({
      assistant_id: flowId,
      status: nextStatus,
      space_id: ownSpaceInfo.id,
    })
    setSubmitting(false)

    if (!error) {
      await invalidateAgentListQueries(queryClient)
      setCurrentStatus(nextStatus)
      onStatusChange?.(nextStatus)
      setOpen(false)
      message({
        type: 'success',
        description: `${statusActionLabel}成功`,
      })
      return
    }
  }

  // 工作台增删只影响当前菜单态，页面其他数据保持不动。
  const handleToggleWorkStation = async () => {
    if (submitting) return

    if (staticOnly) {
      setInWorkStation((prev) => !prev)
      setOpen(false)
      message({
        description: `${workStationActionLabel}成功`,
      })
      return
    }

    setSubmitting(true)
    const { error } = inWorkStation
      ? await mobileApiPortalWorkStationRemovePost({
          flow_id: flowId,
          flow_type: flowType,
        })
      : await mobileApiPortalWorkStationAddPost({
          flow_id: flowId,
          flow_type: flowType,
        })
    setSubmitting(false)

    if (error) {
      message({
        variant: 'error',
        description: `${workStationActionLabel}失败，请稍后重试`,
      })
      return
    }

    await invalidateAgentListQueries(queryClient)
    setInWorkStation((prev) => !prev)
    setOpen(false)
    message({
      description: `${workStationActionLabel}成功`,
    })
  }

  // 删除后当前会话页无法继续使用，直接返回智能体列表。
  const handleDeleteAgent = async () => {
    if (submitting) return
    if (!ownSpaceInfo?.id) {
      message({
        variant: 'error',
        description: '缺少空间信息，暂时无法删除智能体',
      })
      return
    }

    setSubmitting(true)
    const { error } = await mobileApiPortalAgentAgentDeleteAgentPost({
      assistant_id: flowId,
      space_id: ownSpaceInfo.id,
    })
    setSubmitting(false)
    if (!error) {
      await invalidateAgentListQueries(queryClient)
      setOpen(false)
      message({
        description: '删除智能体成功',
      })
      navigate('/app/agent', { replace: true })
      return
    }
  }

  // 移动端创建的助手才允许在移动端编辑；已上线时先下线再跳编辑页。
  const handleEditAgent = async () => {
    if (!isMobileCreated) {
      setOpen(false)
      message({
        variant: 'warning',
        description: 'Pc端的智能体不能在移动端编辑',
      })
      return
    }

    if (!isOnline) {
      setOpen(false)
      navigate(`/app/agent/create?id=${flowId}`)
      return
    }

    setOpen(false)
    $dialog.show({
      title: '下线智能体',
      content: '编辑前需要先下线智能体才能编辑，确定要下线此智能体吗？',
      onOK: async () => {
        await handleOfflineThenEdit()
      },
    })
  }

  const handleOfflineThenEdit = async () => {
    await handleToggleStatus()
    navigate(`/app/agent/create?id=${flowId}`)
  }

  const handleConfirmToggleStatus = () => {
    setOpen(false)
    $dialog.show({
      title: `${statusActionLabel}智能体`,
      content: `确定要${statusActionLabel}此智能体吗？`,
      onOK: async () => {
        await handleToggleStatus()
      },
    })
  }

  const handleCollect = async () => {
    if (!showCollect || collectSubmitting) return

    if (staticOnly) {
      setCurrentCollected((prev) => !prev)
      setOpen(false)
      message({
        description: `${currentCollected ? '取消收藏' : '收藏'}成功`,
      })
      return
    }

    if (!onCollectSubmit) return

    setCollectSubmitting(true)
    try {
      await onCollectSubmit(!currentCollected)
      setCurrentCollected((prev) => !prev)
      setOpen(false)
    } finally {
      setCollectSubmitting(false)
    }
  }

  const items = [
    canManageActions
      ? {
          key: 'edit',
          label: '编辑',
          disabled: false,
          icon: PencilLine,
        }
      : null,
    showCollect
      ? {
          key: 'collect',
          label: collectActionLabel,
          disabled: collectSubmitting,
          icon: Star,
        }
      : null,
    canManageActions
      ? {
          key: 'status',
          label: statusActionLabel,
          disabled: false,
          icon: Power,
        }
      : null,
    {
      key: 'workstation',
      label: workStationActionLabel,
      disabled: false,
      icon: Workflow,
    },
    showShareAction
      ? { key: 'share', label: '分享', disabled: false, icon: Share2 }
      : null,
    shouldShowHistoryAction
      ? { key: 'history', label: '历史对话', disabled: false, icon: Clock3 }
      : null,
    canManageActions
      ? {
          key: 'delete',
          label: '删除智能体',
          disabled: false,
          danger: true,
          icon: Trash2,
        }
      : null,
  ].filter(
    (
      item
    ): item is {
      key: string
      label: string
      disabled: boolean
      danger?: boolean
      icon: typeof MoreHorizontal
    } => Boolean(item)
  )

  return (
    <div className='relative flex items-center gap-2' ref={rootRef}>
      {showCollect && currentCollected ? (
        <CollectButton
          collected={currentCollected}
          disabled={collectSubmitting}
          showLabel={false}
          onClick={() => {
            void handleCollect()
          }}
        />
      ) : null}

      <button
        aria-expanded={open}
        aria-haspopup='menu'
        aria-label='more-actions'
        className={cn(
          'text-foreground inline-flex size-9 items-center justify-center rounded-full transition-colors hover:bg-[#EEF2F8]',
          open && 'rgb(243 245 249) text-[#1F2937]'
        )}
        onClick={() => {
          if (submitting) return
          setOpen((prev) => !prev)
        }}
        type='button'
      >
        <MoreHorizontal className={cn('size-5 transition-transform', open && 'rotate-90')} />
      </button>

      {open ? (
        <div className='bg-background border-b4 border absolute top-full right-0 z-20 mt-2 w-44 overflow-hidden rounded-lg p-2'>
          {items.map((item) => {
            const isCollectAction = item.key === 'collect'
            const isStatusAction = item.key === 'status'
            const isWorkStationAction = item.key === 'workstation'
            const isDeleteAction = item.key === 'delete'
            const ItemIcon = item.icon
            const disabled =
              item.disabled ||
              (submitting &&
                !isCollectAction &&
                !isStatusAction &&
                !isWorkStationAction &&
                !isDeleteAction)

            return (
              <button
                className={cn(
                  'text-text-primary flex w-full items-center gap-3 rounded-xl p-2 text-left text-sm transition-colors',
                  !disabled && 'hover:bg-[#F5F8FF] hover:text-[#1E293B]',
                  disabled && 'text-text-regular cursor-not-allowed opacity-60',
                  item.danger && !disabled && 'text-error hover:bg-[#FFF1F1]'
                )}
                disabled={disabled}
                key={item.key}
                onClick={() => {
                  if (disabled) return
                  if (isCollectAction) {
                    void handleCollect()
                    return
                  }
                  if (isStatusAction) {
                    handleConfirmToggleStatus()
                    return
                  }
                  if (item.key === 'edit') {
                    void handleEditAgent()
                    return
                  }
                  if (isWorkStationAction) {
                    void handleToggleWorkStation()
                    return
                  }
                  if (item.key === 'share') {
                    setOpen(false)
                    setShareDrawerOpen(true)
                    return
                  }
                  if (item.key === 'history') {
                    setOpen(false)
                    navigate('/app/history?type=agent')
                    return
                  }
                  if (isDeleteAction) {
                    $dialog.show({
                      title: '删除智能体',
                      content: '确定要删除此智能体吗？',
                      onOK: async () => {
                        await handleDeleteAgent()
                      },
                    })
                  }
                }}
                type='button'
              >
                <span
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full bg-[#F3F6FB] text-[#607089]',
                    item.danger && !disabled && 'bg-[#FDECEC] text-[#D84C4C]',
                    isCollectAction &&
                      currentCollected &&
                      'bg-[#FFF4D8] text-[#D9A11A]',
                    isStatusAction && 'bg-[#EEF5FF] text-[#4973C7]',
                    isWorkStationAction && 'bg-[#EEF8F2] text-[#2D8A57]',
                    item.key === 'share' && 'bg-[#F3F0FF] text-[#6D56CF]',
                    item.key === 'history' && 'bg-[#F4F4F5] text-[#666980]'
                  )}
                >
                  <ItemIcon className='size-3.5' />
                </span>
                <span className='flex-1 font-medium'>{item.label}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      <ShareDrawer
        assistantName={title}
        onCopy={() => {
          void (async () => {
            const success = await copyText(shareLink)
            message({
              variant: success ? 'default' : 'error',
              description: success ? '复制成功' : '复制失败，请手动复制',
            })
          })()
        }}
        onOpenChange={setShareDrawerOpen}
        open={shareDrawerOpen}
        shareLink={shareLink}
      />
    </div>
  )
}
