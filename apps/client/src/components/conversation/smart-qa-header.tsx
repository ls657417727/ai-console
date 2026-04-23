import { useEffect, useMemo, useRef, useState } from 'react'
import { portalChatConversationSharePost } from '@/servers'
import type { PortalFlowDetailVO } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { Checkbox, cn, Spinner } from '@gce/ui'
import { Button } from '@gce/ui/components/button'
import { Tabs, TabsList, TabsTrigger } from '@gce/ui/components/tabs'
import Tag from '@gce/ui/custom/tag'
import { Maximize2, Minimize2, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import defaultImg from '@/assets/imgs/default.png'
import vectorPng from '@/assets/imgs/smart-head.png'
import { getClientAppDomain } from '@/lib/base-ur'
import { copyText, getImageUrlById } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import Loading from '@/components/common/loading'
import { tryExtractHistoryContent } from '@/features/agent-chat/chat/ChatContainer'
import {
  collectWorkspaceAgent,
  collectWorkspaceConversation,
  fetchWorkspaceAgentCollected,
  fetchWorkspaceConversationInfo,
  fetchWorkspaceHistoryPage,
} from '@/features/workspace/api'
import { takeWorkspaceConversationInfo } from '@/features/workspace/shared'
import type { WorkspaceMessage } from '@/features/workspace/types'
import MessageRow from './message-row'
import SmartQaActionButton from './smart-qa-action-button'
import SvgIcon from '../common/svg-icon'

export type DashboardViewTab = 'preview' | 'editSql'

type SmartQaHeaderProps = {
  title?: string | null
  conversationId?: string | null
  flowId?: number | null
  isFlow?: boolean | null
  flowLogo?: string | null
  messages: WorkspaceMessage[]
  flowDetail?: PortalFlowDetailVO | PortalFlowDetailVO | null & {
    flowType?: number
  }
  type?: number
  description?: string | null
  className?: string
  boxClassName?: string
  dashboardTabConfig?: {
    value: DashboardViewTab
    onChange: (tab: DashboardViewTab) => void
  }
  fullscreenConfig?: {
    isFullscreen: boolean
    onToggle: () => void | Promise<void>
  }
  refreshConfig?: {
    onRefresh: () => void | Promise<void>
  }
}

type ShareableMessage = {
  messageId: number
  message: WorkspaceMessage
}
const btnClass = 'text-text-regular inline-flex size-6 cursor-pointer items-center justify-center rounded-[6px] transition hover:bg-layout dark:hover:bg-layout'
// getNumericMessageId: 读取并返回可用于分享的数值 messageId。
const getNumericMessageId = (message: WorkspaceMessage): number | null => {
  if (typeof message.rawId === 'number' && Number.isFinite(message.rawId)) {
    return message.rawId
  }

  const parsed = Number(message.rawId ?? message.id)
  return Number.isFinite(parsed) ? parsed : null
}

// buildShareMessageMergeKey: 构建分享弹窗消息去重所需的稳定键。
const buildShareMessageMergeKey = (message: WorkspaceMessage) => {
  const rawMessageId =
    message.rawId !== null && message.rawId !== undefined
      ? String(message.rawId)
      : ''

  return [
    message.id,
    rawMessageId,
    message.role,
    message.category || '',
    message.createdAt || '',
    message.content || '',
  ].join('|')
}

// normalizeShareDialogMessages: 分享弹窗统一使用提取后的纯文本内容，并在分页合并时去重。
const normalizeShareDialogMessages = (list: WorkspaceMessage[]) => {
  const seen = new Set<string>()
  return list
    .map((item) => ({
      ...item,
      content: tryExtractHistoryContent(item.content),
    }))
    .filter((item) => {
      const key = buildShareMessageMergeKey(item)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
}

// SmartQaHeader: 负责渲染 Smart Qa Header 相关界面与交互。
export default function SmartQaHeader({
  title,
  conversationId,
  flowId,
  isFlow = null,
  flowLogo,
  messages: _messages,
  flowDetail,
  type = 1,
  description = '',
  className='',
  boxClassName='',
  dashboardTabConfig,
  fullscreenConfig,
  refreshConfig,
}: SmartQaHeaderProps) {
  const { t } = useTranslation()
  const headerTitle =
    flowDetail?.name || title?.trim() || t('page.workspace.smartQa.title')
  const { message } = useToast()
  const [collected, setCollected] = useState(false)
  const [collecting, setCollecting] = useState(false)
  const [loadingCollectedState, setLoadingCollectedState] = useState(false)
  const [shareDialogOpen, setShareDialogOpen] = useState(false)
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [loadingShareMessages, setLoadingShareMessages] = useState(false)
  const [shareHistoryLoadingMore, setShareHistoryLoadingMore] = useState(false)
  const [shareHistoryPage, setShareHistoryPage] = useState(0)
  const [shareHistoryHasMore, setShareHistoryHasMore] = useState(false)
  const [shareDialogMessages, setShareDialogMessages] = useState<
    WorkspaceMessage[]
  >([])
  const [selectedMessageIds, setSelectedMessageIds] = useState<number[]>([])
  const shareListBottomRef = useRef<HTMLDivElement | null>(null)
  const shareListContainerRef = useRef<HTMLDivElement | null>(null)
  const shareHistoryRequestRef = useRef(0)
  const collectStateRequestRef = useRef(0)
  const pendingShareScrollRestoreRef = useRef<{
    scrollHeight: number
    scrollTop: number
  } | null>(null)
  const [logo, setLogo] = useState<string>()
  const canCollectConversation = Boolean(conversationId)
  const canCollectAgent = Boolean(
    !conversationId && flowId && (type === 2 || type === 3)
  )
  const canCollect = canCollectConversation || canCollectAgent
  const showDashboardTabs = Boolean(dashboardTabConfig)

  const shareableMessages = useMemo<ShareableMessage[]>(() => {
    const seen = new Set<number>()
    return shareDialogMessages
      .filter(
        (item) =>
          (item.role === 'user' || item.role === 'assistant') && !item.pending
      )
      .map((item) => {
        const messageId = getNumericMessageId(item)
        if (messageId === null) return null
        if (seen.has(messageId)) return null
        seen.add(messageId)
        return {
          messageId,
          message: item,
        }
      })
      .filter((item): item is ShareableMessage => Boolean(item))
  }, [shareDialogMessages])

  const selectedMessageIdSet = useMemo(
    () => new Set(selectedMessageIds),
    [selectedMessageIds]
  )
  const allSelected =
    shareableMessages.length > 0 &&
    selectedMessageIds.length === shareableMessages.length
  const partlySelected = selectedMessageIds.length > 0 && !allSelected
  const selectedPreviewMessages = useMemo(() => {
    if (!selectedMessageIds.length) return []
    const selectedSet = new Set(selectedMessageIds)
    return shareableMessages
      .filter((item) => selectedSet.has(item.messageId))
      .map((item) => item.message)
  }, [selectedMessageIds, shareableMessages])

  const loadMoreShareMessages = async () => {
    if (
      !conversationId ||
      loadingShareMessages ||
      shareHistoryLoadingMore ||
      !shareHistoryHasMore
    ) {
      return []
    }

    const currentRequestId = shareHistoryRequestRef.current
    const nextPage = shareHistoryPage + 1
    setShareHistoryLoadingMore(true)

    try {
      const result = await fetchWorkspaceHistoryPage({
        conversationId,
        flowId: flowId ?? 0,
        current: nextPage,
      })
      if (shareHistoryRequestRef.current !== currentRequestId) return []

      setShareDialogMessages((prev) =>
        normalizeShareDialogMessages([...result.messages, ...prev])
      )
      setShareHistoryPage(result.current)
      setShareHistoryHasMore(result.hasMore)
      return result.messages
    } finally {
      if (shareHistoryRequestRef.current === currentRequestId) {
        setShareHistoryLoadingMore(false)
      }
    }
  }

  useEffect(() => {
    if (!canCollectConversation && !canCollectAgent) {
      collectStateRequestRef.current += 1
      setLoadingCollectedState(false)
      setCollected(false)
      return
    }

    const currentRequestId = collectStateRequestRef.current + 1
    collectStateRequestRef.current = currentRequestId
    let canceled = false
    setLoadingCollectedState(true)

    void (async () => {
      try {
        if (canCollectConversation && conversationId) {
          const conversation =
            takeWorkspaceConversationInfo(conversationId) ||
            (await fetchWorkspaceConversationInfo(conversationId))
          if (canceled || collectStateRequestRef.current !== currentRequestId)
            return
          setCollected(!!conversation?.isCollect)
          return
        }

        if (canCollectAgent && flowId) {
          const nextCollected = await fetchWorkspaceAgentCollected(flowId, type)
          if (canceled || collectStateRequestRef.current !== currentRequestId)
            return
          setCollected(nextCollected)
          return
        }

        if (canceled || collectStateRequestRef.current !== currentRequestId)
          return
        setCollected(false)
      } catch {
        if (canceled || collectStateRequestRef.current !== currentRequestId)
          return
        setCollected(false)
      } finally {
        if (!canceled && collectStateRequestRef.current === currentRequestId) {
          setLoadingCollectedState(false)
        }
      }
    })()

    return () => {
      canceled = true
    }
  }, [canCollectAgent, canCollectConversation, conversationId, flowId, type])

  useEffect(() => {
    if (!shareDialogOpen || loadingShareMessages || !shareableMessages.length)
      return
    requestAnimationFrame(() => {
      shareListBottomRef.current?.scrollIntoView({
        block: 'end',
      })
    })
  }, [shareDialogOpen, loadingShareMessages, shareableMessages.length])

  useEffect(() => {
    const container = shareListContainerRef.current
    const pending = pendingShareScrollRestoreRef.current
    if (!container || !pending || shareHistoryLoadingMore) return

    // 分享弹窗继续向上翻页时，按高度差补偿 scrollTop，保持当前阅读位置不跳动。
    requestAnimationFrame(() => {
      const latestContainer = shareListContainerRef.current
      if (!latestContainer || !pendingShareScrollRestoreRef.current) return
      latestContainer.scrollTop =
        pending.scrollTop +
        (latestContainer.scrollHeight - pending.scrollHeight)
      pendingShareScrollRestoreRef.current = null
    })
  }, [shareDialogMessages.length, shareHistoryLoadingMore])

  // handleCollect: 已有会话时收藏的是对话；新对话尚未生成 dialogId 时，收藏的是当前智能体本身。
  const handleCollect = async () => {
    if (!canCollect) {
      message({
        variant: 'warning',
        description: '暂无可收藏内容',
      })
      return
    }

    const next = !collected
    setCollecting(true)

    try {
      if (canCollectConversation && conversationId) {
        const success = await collectWorkspaceConversation(conversationId, next)
        if (!success) return

        setCollected(next)
        message({
          variant: 'success',
          description: next
            ? '收藏对话成功'
            : t('page.workspace.smartQa.uncollected'),
        })
        return
      }

      if (canCollectAgent && flowId) {
        const success = await collectWorkspaceAgent(flowId, type)
        if (!success) return

        setCollected(next)
        message({
          variant: 'success',
          description: next
            ? '收藏智能体成功'
            : t('page.workspace.smartQa.uncollected'),
        })
      }
    } finally {
      setCollecting(false)
    }
  }

  // handleShare: 打开分享弹窗时只加载第一页分享消息。
  const handleShare = async () => {
    if (!conversationId) {
      message({
        variant: 'warning',
        description: t('page.share.noConversationToShare'),
      })
      return
    }

    const currentRequestId = shareHistoryRequestRef.current + 1
    shareHistoryRequestRef.current = currentRequestId
    setLoadingShareMessages(true)
    setShareHistoryLoadingMore(false)
    setShareHistoryPage(0)
    setShareHistoryHasMore(false)
    pendingShareScrollRestoreRef.current = null

    try {
      const result = await fetchWorkspaceHistoryPage({
        conversationId,
        flowId: flowId ?? 0,
      })
      if (shareHistoryRequestRef.current !== currentRequestId) return

      const sourceMessages = normalizeShareDialogMessages(result.messages)
      const latestShareableMessages = sourceMessages.filter(
        (item) =>
          (item.role === 'user' || item.role === 'assistant') && !item.pending
      )

      if (!latestShareableMessages.length) {
        message({
          variant: 'warning',
          description: t('page.share.noShareableMessages'),
        })
        return
      }

      setShareDialogOpen(true)
      setShareDialogMessages(sourceMessages)
      setShareHistoryPage(result.current)
      setShareHistoryHasMore(result.hasMore)
      setSelectedMessageIds([])
    } finally {
      if (shareHistoryRequestRef.current === currentRequestId) {
        setLoadingShareMessages(false)
      }
    }
  }

  // handleToggleSelectAll: 仅对当前已加载消息执行全选。
  const handleToggleSelectAll = (checked: boolean | 'indeterminate') => {
    const shouldSelect = checked === true || checked === 'indeterminate'
    setSelectedMessageIds(
      shouldSelect ? shareableMessages.map((item) => item.messageId) : []
    )
  }

  // handleToggleMessage: 单条切换分享消息选择状态。
  const handleToggleMessage = (
    targetMessageId: number,
    checked: boolean | 'indeterminate'
  ) => {
    const shouldCheck = checked === true || checked === 'indeterminate'
    setSelectedMessageIds((prev) => {
      if (shouldCheck) {
        if (prev.includes(targetMessageId)) return prev
        return [...prev, targetMessageId]
      }
      return prev.filter((item) => item !== targetMessageId)
    })
  }

  // handleCreateShare: 创建分享链接，只提交当前勾选的消息。
  const handleCreateShare = async () => {
    if (!conversationId) {
      message({
        variant: 'warning',
        description: t('page.share.selectConversationFirst'),
      })
      return
    }

    const messageIds = Array.from(new Set(selectedMessageIds))
    if (!messageIds.length) {
      message({
        variant: 'warning',
        description: t('page.share.selectAtLeastOneMessage'),
      })
      return
    }

    setSharing(true)
    try {
      const { error, data } = await portalChatConversationSharePost({
        conversationId,
        messageIds,
      })

      if (!error && data?.shareId) {
        const url = `${getClientAppDomain()}/share?shareId=${data.shareId}`
        message({
          variant: 'success',
          description: t('page.share.copyLinkSuccess'),
        })
        setPreviewDialogOpen(false)
        copyText(url)
        return
      }

      message({
        variant: 'error',
        description: t('page.share.createFailed'),
      })
    } finally {
      setSharing(false)
    }
  }

  // handlePreview: 打开分享预览。
  const handlePreview = () => {
    if (!selectedMessageIds.length) {
      message({
        variant: 'warning',
        description: t('page.share.selectMessageForPreview'),
      })
      return
    }
    setPreviewDialogOpen(true)
  }

  useEffect(() => {
    const logoId = flowDetail?.logo || flowLogo
    if (!logoId) {
      setLogo(undefined)
      return
    }
    if (
      /^(https?:)?\/\//.test(logoId) ||
      logoId.startsWith('blob:') ||
      logoId.startsWith('data:')
    ) {
      setLogo(logoId)
      return
    }

    let canceled = false
    void getImageUrlById(logoId).then((url) => {
      if (canceled) return
      setLogo(url || undefined)
    })

    return () => {
      canceled = true
    }
  }, [flowDetail?.logo, flowLogo])

  return (
    <div className={cn('mx-auto mb-4 w-full max-w-[910px]', boxClassName)}>
      <div
        className={cn(
          'bg-background/95 rounded-lg border border-transparent py-2 pr-3 pl-6 shadow-sm backdrop-blur',
          className,
          showDashboardTabs
            ? 'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4'
            : 'flex items-center justify-between gap-4'
        )}
      >
        <div className='inline-flex min-w-0 items-center gap-2.5 overflow-hidden'>
          <div className='flex h-8 w-8 items-center justify-center rounded-[4px]'>
            <img
              src={logo || (type === 2 ? defaultImg : vectorPng)}

              className='object-cover w-full h-full'
            />
          </div>
          <div className='flex-1 text-base font-[500] overflow-hidden'>
            <div className='flex items-center overflow-hidden'>
              <span className={cn('truncate ',
                type === 2?'max-w-80%':'max-w-100%'
              )}>
                {headerTitle}
              </span>
              {type === 2 ? (
                <Tag type='primary' className='ml-2'>
                  {type === 2 ? '工作流' : '助手'}
                </Tag>
              ) : null}
            </div>
            {description && <div className='text-text-regular text-xs font-normal truncate'>{description}</div>}
          </div>
        </div>
        {showDashboardTabs ? (
          <Tabs
            value={dashboardTabConfig?.value}
            onValueChange={(value) =>
              dashboardTabConfig?.onChange(value as DashboardViewTab)
            }
            className='justify-self-center'
          >
            <TabsList className='inline-flex h-auto shrink-0 items-start rounded-[21px] border border-white/80 bg-[rgba(182,188,199,0.2)] p-1 dark:border-white/10 dark:bg-white/10'>
              <TabsTrigger
                value='preview'
                className='h-auto rounded-[40px] px-4 py-1.5 text-base  font-normal text-text-regular shadow-none transition-colors data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-[#165DFF] data-[state=active]:shadow-none dark:data-[state=active]:bg-[#1F2430]'
              >
                {t('page.agent.dashboard.tabs.preview')}
              </TabsTrigger>
              <TabsTrigger
                value='editSql'
                className='h-auto rounded-[40px] px-4 py-1.5 text-base font-normal text-text-regular shadow-none transition-colors data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-[#165DFF] data-[state=active]:shadow-none dark:data-[state=active]:bg-[#1F2430]'
              >
                {t('page.agent.dashboard.tabs.editSql')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        ) : null}
        <div
          className={cn(
            'inline-flex items-center gap-4 ',
            showDashboardTabs && 'justify-self-end'
          )}
        >
          <SmartQaActionButton
            icon={collected ? 'collected' : 'collect'}
            label={
              collected
                ? t('page.workspace.smartQa.hasCollect')
                : t('page.workspace.smartQa.collect')
            }
            active={collected}
            disabled={collecting || loadingCollectedState || !canCollect}
            onClick={handleCollect}
          />
          {!isFlow ? (
            <SmartQaActionButton
              icon={'share'}
              label={t('page.share.shareButton')}
              onClick={handleShare}
              loading={loadingShareMessages}
              disabled={sharing || loadingShareMessages}
            />
          ) : null}
          {refreshConfig || fullscreenConfig ? (
            <div className='flex items-center '>
              <span className='h-6 w-px bg-border mr-4' />
              {refreshConfig ? (
                <button
                  type='button'
                  className={btnClass}
                  onClick={() => {
                    void refreshConfig.onRefresh()
                  }}
                >
                  <RefreshCw className='size-4' />
                </button>
              ) : null}
              {fullscreenConfig ? (
              <button
                type='button'
                className={cn(btnClass,'ml-4')}
                // title={
                //   fullscreenConfig.isFullscreen
                //     ? t('subscribe.exitFullscreen')
                //     : t('subscribe.enterFullscreen')
                // }
                // aria-label={
                //   fullscreenConfig.isFullscreen
                //     ? t('subscribe.exitFullscreen')
                //     : t('subscribe.enterFullscreen')
                // }
                onClick={() => {
                  void fullscreenConfig.onToggle()
                }}
              >
                {fullscreenConfig.isFullscreen ? (
                  // <Minimize2 className='size-4' />
                  <SvgIcon name='no-fullscreen' className='size-5' ></SvgIcon>
                ) : (
                  <SvgIcon name='fullscreen' className='size-5' ></SvgIcon>
                )}
              </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <DialogComp
        title={
          title
            ? t('page.share.dialogTitleWithSubject', { title })
            : t('page.share.dialogTitle')
        }
        open={shareDialogOpen}
        className=''
        setOpen={(open) => {
          if (sharing) return
          setShareDialogOpen(open)
        }}
        customFooterRender={() => (
          <div className='mt-2 flex w-full flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4'>
            <label className='text-foreground inline-flex flex-wrap items-center gap-2 pl-2 text-sm'>
              <Checkbox
                checked={partlySelected ? 'indeterminate' : allSelected}
                onCheckedChange={handleToggleSelectAll}
                disabled={!shareableMessages.length || sharing}
              />
              <span>
                {t('page.share.selectAll')} ({shareableMessages.length})
              </span>
              <span className='text-muted-foreground text-sm'>
                {t('page.share.selectedCount', {
                  count: selectedMessageIds.length,
                })}
              </span>
            </label>

            <div className='flex w-full flex-col gap-2 sm:flex-row md:w-auto md:items-center'>
              <Button
                variant='outline'
                type='button'
                onClick={() => setShareDialogOpen(false)}
                className='w-full sm:w-auto'
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant='default'
                type='button'
                onClick={handlePreview}
                disabled={sharing || selectedMessageIds.length === 0}
                className='w-full sm:w-auto'
              >
                {t('page.share.preview')}
              </Button>
            </div>
          </div>
        )}
      >
        <div className='flex min-h-0 flex-col gap-3'>
          <div
            ref={shareListContainerRef}
            className='max-h-[60vh] space-y-2 overflow-y-auto p-2'
            onScroll={(event) => {
              const container = event.currentTarget
              if (
                container.scrollTop > 80 ||
                loadingShareMessages ||
                shareHistoryLoadingMore ||
                !shareHistoryHasMore
              ) {
                return
              }

              pendingShareScrollRestoreRef.current = {
                scrollHeight: container.scrollHeight,
                scrollTop: container.scrollTop,
              }
              void loadMoreShareMessages()
            }}
          >
            {shareHistoryLoadingMore ? (
              <div className='text-muted-foreground mb-2 flex items-center justify-center text-xs'>
                <Loading
                  loading
                  className='!backdrop-blur-0 !static !inset-auto !z-auto !mr-2 !bg-transparent'
                />
              </div>
            ) : null}
            {shareableMessages.map((item) => {
              const checked = selectedMessageIdSet.has(item.messageId)
              return (
                <div key={item.messageId} className='rounded-md'>
                  <div className='flex items-start gap-3'>
                    <Checkbox
                      className='mt-4 shrink-0'
                      checked={checked}
                      onCheckedChange={(value) =>
                        handleToggleMessage(item.messageId, value)
                      }
                    />

                    <div
                      className='min-w-0 flex-1'
                      onClick={() => {
                        handleToggleMessage(item.messageId, !checked)
                      }}
                    >
                      <MessageRow
                        message={item.message}
                        hideMessageButtons={['create']}
                        readonly
                      />
                    </div>
                  </div>
                </div>
              )
            })}
            <div ref={shareListBottomRef} />
          </div>
        </div>
      </DialogComp>

      <DialogComp
        title={t('page.share.previewDialogTitle')}
        open={previewDialogOpen}
        className=''
        setOpen={setPreviewDialogOpen}
        customFooterRender={() => (
          <div className='flex gap-2'>
            <Button
              variant='outline'
              type='button'
              onClick={() => setPreviewDialogOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant='default'
              type='button'
              onClick={handleCreateShare}
              disabled={sharing || selectedMessageIds.length === 0}
            >
              {sharing ? <Spinner /> : null}
              {t('page.share.copyShareLink')}
            </Button>
          </div>
        )}
      >
        <div className='space-y-2 p-2'>
          {selectedPreviewMessages.map((item) => (
            <div key={item.id} className='rounded-md'>
              <MessageRow message={item} readonly isShare />
            </div>
          ))}
        </div>
      </DialogComp>
    </div>
  )
}
