import { type UIEvent, useCallback, useEffect, useMemo, useState } from 'react'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Spinner,
} from '@gce/ui'
import { MessageSquareText, MoreHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'
import Loading from '@/components/common/loading'
import PurpleButton from '@/components/common/purple-button'
import SvgIcon from '@/components/common/svg-icon'
import { HISTORY_MAX_ITEMS } from '@/components/layout/workspace-history-list'
import { deleteWorkspaceConversation } from '@/features/workspace/api'
import {
  isAgentConversation,
  useAgentConversationLogoMap,
  useWorkspaceConversationList,
  useWorkspaceConversationNavigation,
} from '@/features/workspace/hooks/use-workspace-conversation'
import {
  getWorkspaceActiveConversationId,
  setWorkspaceActiveConversationId,
} from '@/features/workspace/shared'
import type { WorkspaceConversation } from '@/features/workspace/types'
import RenameDialog from './components/rename-dialog'

type HistoryTab = 'all' | 'conversation' | 'agent'
type HistoryConversationGroup = {
  key: string
  year: number | null
  month: string
  day: string
  conversations: WorkspaceConversation[]
}

const HISTORY_PAGE_SIZE = 40
const SIDEBAR_HISTORY_MAX_ITEMS = HISTORY_MAX_ITEMS || 8
const HISTORY_TABS: Array<{ key: HistoryTab; labelKey: string }> = [
  { key: 'all', labelKey: 'page.history.tabs.all' },
  { key: 'conversation', labelKey: 'page.history.tabs.conversation' },
  { key: 'agent', labelKey: 'page.history.tabs.agent' },
]

const getFlowIdByTab = (tab: HistoryTab): number | undefined => {
  if (tab === 'all') return undefined
  return tab === 'conversation' ? 0 : -1
}

const toValidDate = (value?: string) => {
  const date = value ? new Date(value) : new Date(NaN)
  return Number.isNaN(date.getTime()) ? null : date
}

const getDayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`

const pad2 = (value: number) => String(value).padStart(2, '0')

const getDayMeta = (value?: string) => {
  const date = toValidDate(value)
  if (!date) {
    return {
      key: 'unknown',
      year: null,
      month: '--',
      day: '--',
    }
  }

  return {
    key: getDayKey(date),
    year: date.getFullYear(),
    month: pad2(date.getMonth() + 1),
    day: String(date.getDate()),
  }
}

export default function ChatHistory() {
  const { t } = useTranslation()
  const { message } = useToast()
  const { confirm } = useConfirm()
  const openConversation = useWorkspaceConversationNavigation()

  const [tab, setTab] = useState<HistoryTab>('all')
  const [error, setError] = useState<string | null>(null)

  const [renameTarget, setRenameTarget] =
    useState<WorkspaceConversation | null>(null)
  const currentFlowId = useMemo(() => getFlowIdByTab(tab), [tab])
  const {
    loading,
    loadingMore,
    conversations,
    setConversations,
    hasMore,
    reloadConversations,
    loadMoreConversations,
  } = useWorkspaceConversationList({
    pageSize: HISTORY_PAGE_SIZE,
    flowId: currentFlowId,
  })
  const agentLogoMap = useAgentConversationLogoMap(conversations)

  useEffect(() => {
    setError(null)
    void reloadConversations()
  }, [reloadConversations])

  const groupedConversations = useMemo<HistoryConversationGroup[]>(() => {
    return conversations.reduce<HistoryConversationGroup[]>(
      (groups, conversation) => {
        const { key, year, month, day } = getDayMeta(
          conversation.updateTime || conversation.createTime
        )
        const lastGroup = groups[groups.length - 1]

        if (lastGroup && lastGroup.key === key) {
          lastGroup.conversations.push(conversation)
          return groups
        }

        groups.push({
          key,
          year,
          month,
          day,
          conversations: [conversation],
        })
        return groups
      },
      []
    )
  }, [conversations])

  const handleListScroll = useCallback(
    (event: UIEvent<HTMLDivElement>) => {
      const target = event.currentTarget
      const distanceToBottom =
        target.scrollHeight - target.scrollTop - target.clientHeight
      if (distanceToBottom > 24) return
      void loadMoreConversations()
    },
    [loadMoreConversations]
  )

  const startEditingConversation = useCallback(
    (conversation: WorkspaceConversation) => {
      if (isAgentConversation(conversation)) return
      setRenameTarget(conversation)
    },
    []
  )

  const cancelEditingConversation = useCallback(() => {
    setRenameTarget(null)
  }, [])

  const handleDeleteConversation = useCallback(
    (conversation: WorkspaceConversation) => {
      confirm({
        title: t('common.tip'),
        desc: t('page.history.deleteDialog.descWithTitle', {
          title: conversation.title,
        }),
        // destructive: true,
        onOk: async () => {
          const conversationId = conversation.conversationId
          const shouldRefreshSidebarHistory = conversations
            .slice(0, SIDEBAR_HISTORY_MAX_ITEMS)
            .some((item) => item.conversationId === conversationId)

          const success = await deleteWorkspaceConversation(conversationId)
          if (!success) return

          setConversations((prev) =>
            prev.filter((item) => item.conversationId !== conversationId)
          )
          if (renameTarget?.conversationId === conversationId) {
            cancelEditingConversation()
          }
          if (shouldRefreshSidebarHistory) {
            setWorkspaceActiveConversationId(
              getWorkspaceActiveConversationId(),
              'workspace',
              'list',
              true
            )
          }
          message({
            variant: 'success',
            description: t('page.history.toast.deleteSuccess'),
          })
        },
      })
    },
    [
      cancelEditingConversation,
      confirm,
      conversations,
      renameTarget,
      setConversations,
      message,
      t,
    ]
  )

  return (
    <div className='h-full w-full pt-6 pb-6'>
      <div className='flex h-full flex-col overflow-hidden mx-[110px]'>
        <div className='shrink-0'>
          <h1 className='text-[20px] mt-4 leading-none font-[500]'>
            {t('page.history.title')}
          </h1>
          <div className='mt-6 inline-flex items-center gap-4'>
            {HISTORY_TABS.map((item) => (
              <PurpleButton
                key={item.key}
                isActive={tab === item.key}
                onClick={() => setTab(item.key)}
                className='py-[6px] text-[16px] transition-all'
              >
                {t(item.labelKey)}
              </PurpleButton>
            ))}
          </div>
        </div>

        <div
          className='mt-6 min-h-0 flex-1 overflow-y-auto pr-1'
          onScroll={handleListScroll}
        >
          {loading ? (
            <Loading loading className='' />
          ) : error ? (
            <div className='text-text-regular flex h-40 flex-col items-center justify-center gap-3 text-sm'>
              <p>{error}</p>
              <Button
                variant={'outline'}
                type='button'
                onClick={() => void reloadConversations()}
              >
                {t('page.history.reload')}
              </Button>
            </div>
          ) : groupedConversations.length ? (
            <div className=''>
              {groupedConversations.map((group, groupIndex) => {
                const previousGroup = groupedConversations[groupIndex - 1]
                const datePrefix =
                  group.year === null
                    ? '--/--/'
                    : previousGroup && previousGroup.year === group.year
                      ? `${group.month} / `
                      : `${group.year} / ${group.month} / `

                return (
                  <section key={group.key} className='flex gap-5'>
                    <div className='flex w-[110px] shrink-0 flex-col items-end pt-1 text-right'>
                      <div className='inline-flex items-center gap-1 pt-1'>
                        <span className='text-text-regular text-sm font-[500]'>
                          {datePrefix}
                        </span>
                        <span className='text-[20px] font-[500]'>
                          {group.day}
                        </span>
                      </div>

                      {groupIndex < groupedConversations.length - 1 ? (
                        <div className='float-right my-2 mr-[6px] w-[1px] flex-1 border-r'></div>
                      ) : null}
                    </div>

                    <div className='relative mb-12 min-w-0 flex-1'>
                      {group.conversations.length > 1 ? (
                        <span className='pointer-events-none absolute top-[44px] bottom-5 left-[20px] w-px' />
                      ) : null}

                      <div className='space-y-4'>
                        {group.conversations.map((conversation) => {
                          const flowLogoId = conversation.flowLogo?.trim()
                          const flowLogoUrl = flowLogoId
                            ? agentLogoMap[flowLogoId]
                            : ''
                          return (
                            <div
                              key={conversation.conversationId}
                              className='group relative flex items-center gap-3 rounded-full border px-3 py-2 pr-2 shadow-[0_1px_0_rgba(15,23,42,0.03)] transition hover:shadow-[0_6px_14px_rgba(15,23,42,0.08)] dark:shadow-[0_1px_0_rgba(255,255,255,0.08)] dark:hover:shadow-[0_10px_24px_rgba(0,0,0,0.45)]'
                            >
                              <div className='flex w-8 justify-center'>
                                {isAgentConversation(conversation) &&
                                flowLogoUrl ? (
                                  <img
                                    src={flowLogoUrl}
                                    alt=''
                                    className='size-8 shrink-0 rounded-full object-cover'
                                  />
                                ) : (
                                  // <MessageSquareText className='size-4 shrink-0 text-text-regular' />
                                  <SvgIcon
                                    className='text-text-regular size-4 shrink-0'
                                    name='chat-history'
                                  ></SvgIcon>
                                )}
                              </div>

                              <div className='min-w-0 flex-1'>
                                <button
                                  type='button'
                                  className='block min-w-0 cursor-pointer text-left'
                                  onClick={() => openConversation(conversation)}
                                >
                                  <LineClampTooltip
                                    lines={1}
                                    className='text-[16px]'
                                  >
                                    {conversation.title}
                                  </LineClampTooltip>
                                </button>
                              </div>

                              <DropdownMenu modal={false}>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type='button'
                                    className='inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#4b5563] transition hover:bg-[#eef2f7]'
                                    title={t('common.operations')}
                                  >
                                    <MoreHorizontal className='size-4' />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align='end'
                                  className='w-36 rounded-xl border border-[#e5e7eb] bg-white p-1.5 shadow-[0_10px_24px_rgba(15,23,42,0.16)]'
                                >
                                  {!isAgentConversation(conversation) ? (
                                    <DropdownMenuItem
                                      className='rounded-md text-[#374151]'
                                      onClick={() =>
                                        startEditingConversation(conversation)
                                      }
                                    >
                                      {t('common.edit')}
                                    </DropdownMenuItem>
                                  ) : null}
                                  <DropdownMenuItem
                                    className='rounded-md'
                                    onClick={() =>
                                      handleDeleteConversation(conversation)
                                    }
                                  >
                                    {t('common.delete')}
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </section>
                )
              })}

              {loadingMore ? (
                <div className='text-text-regular flex items-center justify-center py-2 text-xs'>
                  <Spinner className='mr-1 size-3' />
                  {t('page.history.loadingMore')}
                </div>
              ) : !hasMore ? (
                <div className='text-text-regular py-2 text-center text-xs'>
                  {t('page.history.loadedAll')}
                </div>
              ) : null}
            </div>
          ) : (
            <div className='text-text-regular flex h-40 items-center justify-center text-sm'>
              {tab === 'agent'
                ? t('page.history.emptyAgent')
                : t('page.history.emptyConversation')}
            </div>
          )}
        </div>
      </div>
      <RenameDialog
        open={Boolean(renameTarget)}
        setOpen={(open) => {
          if (!open) cancelEditingConversation()
        }}
        conversation={renameTarget}
        onRenamed={({ conversationId, title }) => {
          setConversations((prev) =>
            prev.map((item) =>
              item.conversationId === conversationId
                ? { ...item, title, updateTime: new Date().toISOString() }
                : item
            )
          )
          const shouldRefreshSidebarHistory = conversations
            .slice(0, SIDEBAR_HISTORY_MAX_ITEMS)
            .some((item) => item.conversationId === conversationId)
          if (shouldRefreshSidebarHistory) {
            setWorkspaceActiveConversationId(
              getWorkspaceActiveConversationId(),
              'workspace',
              'list',
              true
            )
          }
          cancelEditingConversation()
        }}
      />
    </div>
  )
}
