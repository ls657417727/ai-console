import { type ChangeEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { useMobileHeaderRightSlot } from '@/layout/mobile-header-slot'
import type { AgentHistoryItem } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  mobileApiPortalChatAgentUsageClearPost,
  mobileApiPortalChatAgentUsageHistoryGet,
  mobileApiPortalChatConversationClearPost,
  mobileApiPortalChatConversationDeletePost,
  mobileApiPortalChatConversationRenamePost,
} from '@/servers/api/atai-agent-platform/portal/portal'
import dayjs from 'dayjs'
import {  Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { cn, getImageUrlById } from '@/lib/utils'
import { usePageRequest, useRequest } from '@/hooks/use-request'
import { useToast } from '@/hooks/use-toast'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Input } from '@/components/ui/input'
import ResizeContainer from '@/components/ui/resize-container'
import {
  SwipeActionRow,
  type SwipeActionItem,
} from '@/components/ui/swipe-action-row'
import { LoadingView } from '@/components/common/loading'
import CreateChatButton from '@/components/common/create-chat-button'

type HistorySectionKey = 'today' | 'last7Days' | 'earlier'

const SESSION_NAME_MAX_LENGTH = 15

interface RenameDialogContentProps {
  initialValue: string
  nameLabel: string
  nameLimitText: string
  onValueChange: (nextValue: string) => void
  placeholder: string
}

function RenameDialogContent({
  initialValue,
  nameLabel,
  nameLimitText,
  onValueChange,
  placeholder,
}: RenameDialogContentProps) {
  const [value, setValue] = useState(initialValue)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target.value
    if (input.length > SESSION_NAME_MAX_LENGTH) {
      return
    }
    setValue(input)
    onValueChange(input)
  }

  return (
    <div className='mt-3'>
      <div className='mb-2 flex items-center justify-between text-[14px] leading-5'>
        <span className='text-[#22262B]'>{nameLabel}</span>
        <span className='text-[10px] text-[#999]'>{nameLimitText}</span>
      </div>
      <Input
        value={value}
        onChange={handleChange}
        maxLength={SESSION_NAME_MAX_LENGTH}
        placeholder={placeholder}
        className='h-[52px] rounded-none border-[#DADADA] px-4 text-[16px] leading-[22px] text-[#22262B] shadow-none focus-visible:ring-0'
      />
    </div>
  )
}

/**
 * 将后端时间归类到页面分区：今天 / 近7天 / 更早。
 */
function resolveHistorySectionByTime(
  time: string | undefined
): HistorySectionKey {
  if (!time) {
    return 'earlier'
  }

  const targetDate = new Date(time)
  if (Number.isNaN(targetDate.getTime())) {
    return 'earlier'
  }

  const now = new Date()
  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  )

  if (targetDate >= todayStart) {
    return 'today'
  }

  const sevenDaysAgo = new Date(todayStart)
  sevenDaysAgo.setDate(todayStart.getDate() - 7)
  if (targetDate >= sevenDaysAgo) {
    return 'last7Days'
  }

  return 'earlier'
}

function formatHistoryRecordTime(
  updatedTime?: string,
  createdTime?: string,
  labels?: {
    dayBeforeYesterday: string
    today: string
    yesterday: string
  }
): string {
  const target = updatedTime || createdTime
  if (!target) {
    return '--'
  }

  const targetDay = dayjs(target)
  if (!targetDay.isValid()) {
    return '--'
  }

  const today = dayjs()
  if (targetDay.isSame(today, 'day')) {
    return `${labels?.today ?? '今天'} ${targetDay.format('HH:mm')}`
  }
  if (targetDay.isSame(today.subtract(1, 'day'), 'day')) {
    return `${labels?.yesterday ?? '昨天'} ${targetDay.format('HH:mm')}`
  }
  if (targetDay.isSame(today.subtract(2, 'day'), 'day')) {
    return `${labels?.dayBeforeYesterday ?? '前天'} ${targetDay.format('HH:mm')}`
  }

  return targetDay.format('MM-DD HH:mm')
}

function HistoryItemAvatar({ record, name }: { record: AgentHistoryItem; name: string }) {
  const [logoUrl, setLogoUrl] = useState('')

  useEffect(() => {
    let cancelled = false
    setLogoUrl('')

    if (!record.flow_logo?.trim()) {
      return
    }

    void getImageUrlById(record.flow_logo).then((resolvedUrl) => {
      if (cancelled || !resolvedUrl) {
        return
      }
      setLogoUrl(resolvedUrl)
    })

    return () => {
      cancelled = true
    }
  }, [record.flow_logo])

  const avatarText = name.slice(0, 1)

  return (
    <Avatar className='h-6 w-6 shrink-0 rounded-full bg-[#EAF0FF]'>
      {logoUrl ? <AvatarImage alt={name} src={logoUrl} /> : null}
      <AvatarFallback className='bg-[#EAF0FF] text-[12px] font-medium text-[#316DF2]'>
        {avatarText}
      </AvatarFallback>
    </Avatar>
  )
}

/**
 * 历史页，根据路由 type 区分最近使用与历史对话列表。
 */
export default function HistoryPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [openedChatId, setOpenedChatId] = useState<string | null>(null)
  const { message } = useToast()
  const agent_id = searchParams.get('agent_id')

  const routeType = useMemo(
    () => searchParams.get('type') as 'conversation' | 'agent',
    [searchParams]
  )
  if (!routeType) {
    message({
      title: t('page.history.routeTypeError'),
      type: 'error',
    })
    return null
  }

  const sectionTitleMap = useMemo<Record<HistorySectionKey, string>>(
    () => ({
      today: t('page.history.section.today'),
      last7Days: t('page.history.section.last7Days'),
      earlier: t('page.history.section.earlier'),
    }),
    [t]
  )

  const relativeTimeLabels = useMemo(
    () => ({
      today: t('page.history.time.today'),
      yesterday: t('page.history.time.yesterday'),
      dayBeforeYesterday: t('page.history.time.dayBeforeYesterday'),
    }),
    [t]
  )

  const {
    data: records,
    loading: recordsLoading,
    getData: getRecords,
    changeData: changeRecords,
    resetData: resetRecords,
    getNextPageData: getNextPageRecords,
  } = usePageRequest({
    api: mobileApiPortalChatAgentUsageHistoryGet,
    params: useMemo(
      () => ({
        record_type: routeType,
        size: 20,
        agent_id: agent_id as any,
      }),
      [routeType, agent_id]
    ),
    append: true,
    clock: true,
    size: 20,
  })
  const { getData: renameConversation, loading: renameLoading } = useRequest({
    api: mobileApiPortalChatConversationRenamePost,
    immediate: false,
  })
  const { getData: deleteConversation, loading: deleteLoading } = useRequest({
    api: mobileApiPortalChatConversationDeletePost,
    immediate: false,
  })
  const { getData: clearConversations, loading: clearConversationLoading } =
    useRequest({
      api: mobileApiPortalChatConversationClearPost,
      immediate: false,
    })
  const { getData: clearAgentUsages, loading: clearAgentUsageLoading } =
    useRequest({
      api: mobileApiPortalChatAgentUsageClearPost,
      immediate: false,
    })
  const clearLoading = clearConversationLoading || clearAgentUsageLoading

  /**
   * 删除指定历史记录并同步更新本地列表。
   */
  async function handleDeleteRecord(
    record: AgentHistoryItem
  ): Promise<boolean> {
    if (deleteLoading) {
      return false
    }

    try {
      await deleteConversation({
        chat_id: record.chat_id,
      })
      changeRecords({
        ...(records as NonNullable<typeof records>),
        content: (records?.content ?? []).filter(
          (item) => item.chat_id !== record.chat_id
        ),
      })
      setOpenedChatId(null)
      message({
        title: t('page.history.delete.success'),
        type: 'success',
      })
      return true
    } catch {
      message({
        title: t('page.history.delete.failed'),
        type: 'error',
      })
      return false
    }
  }

  /**
   * 清空当前类型的全部记录。
   */
  const handleClearAll = useCallback(async (): Promise<boolean> => {
    if (clearLoading) {
      return false
    }

    try {
      if (routeType === 'conversation') {
        await clearConversations()
      } else {
        await clearAgentUsages()
      }
      resetRecords()
      await getRecords()
      setOpenedChatId(null)
      message({
        title: t('page.history.clear.success'),
        type: 'success',
      })
      return true
    } catch {
      message({
        title: t('page.history.clear.failed'),
        type: 'error',
      })
      return false
    }
  }, [
    clearAgentUsages,
    clearConversations,
    clearLoading,
    getRecords,
    message,
    resetRecords,
    routeType,
    t,
  ])

  /**
   * 提交会话重命名并回写列表项。
   */
  async function handleRenameRecord(
    record: AgentHistoryItem,
    nextName: string
  ): Promise<boolean> {
    if (renameLoading) {
      return false
    }

    try {
      await renameConversation({
        chat_id: record.chat_id,
        name: nextName,
      })
      changeRecords({
        ...(records as NonNullable<typeof records>),
        content: (records?.content ?? []).map((item) => {
          if (item.chat_id !== record.chat_id) {
            return item
          }
          return {
            ...item,
            flow_name: nextName,
          }
        }),
      })
      message({
        title: t('page.history.rename.success'),
        type: 'success',
      })
      return true
    } catch {
      message({
        title: t('page.history.rename.failed'),
        type: 'error',
      })
      return false
    }
  }

  /**
   * 触发清空确认弹窗。
   */
  const openClearDialog = useCallback((): void => {
    const clearDialogDescription =
      routeType === 'conversation'
        ? t('page.history.clear.dialogContentConversation')
        : t('page.history.clear.dialogContentAgent')
    const clearDialogTitle =
      routeType === 'conversation'
        ? t('page.history.clear.dialogTitleConversation')
        : t('page.history.clear.dialogTitleAgent')
    $dialog.show({
      title: clearDialogTitle,
      content: clearDialogDescription,
      onOK: handleClearAll,
    })
  }, [handleClearAll, routeType, t])

  const headerClearButton = useMemo(
    () => (
      <button
        type='button'
        aria-label={t('page.history.clear.buttonAria')}
        className='flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95'
        onClick={openClearDialog}
      >
        <Trash2 className='h-5 w-5 text-[#22262B]' />
      </button>
    ),
    [openClearDialog, t]
  )

  useMobileHeaderRightSlot(headerClearButton)

  /**
   * 跳转到首页并创建新会话。
   */
  function handleCreateConversation(): void {
    navigate('/app/home')
  }

  /**
   * 触发单条记录删除确认弹窗。
   */
  function openDeleteDialog(record: AgentHistoryItem): void {
    $dialog.show({
      title: t('page.history.delete.dialogTitle'),
      content: t('page.history.delete.dialogContent'),
      onOK: () => handleDeleteRecord(record),
    })
  }

  /**
   * 触发重命名弹窗并提交更新。
   */
  function openRenameDialog(record: AgentHistoryItem): void {
    const initialName = record.flow_name?.trim() || ''
    let draftName = initialName

    $dialog.show({
      title: t('page.history.rename.dialogTitle'),
      content: (
        <RenameDialogContent
          initialValue={initialName}
          nameLabel={t('page.history.rename.nameLabel')}
          nameLimitText={t('page.history.rename.nameLimitText', {
            max: SESSION_NAME_MAX_LENGTH,
          })}
          onValueChange={function handleRenameDraftChange(nextValue) {
            draftName = nextValue
          }}
          placeholder={t('page.history.rename.placeholder')}
        />
      ),
      onOK: async () => {
        const nextName = draftName.trim()
        if (!nextName) {
          message({
            title: t('page.history.rename.emptyError'),
            type: 'error',
          })
          return false
        }
        if (nextName.length > SESSION_NAME_MAX_LENGTH) {
          message({
            title: t('page.history.rename.maxLengthError', {
              max: SESSION_NAME_MAX_LENGTH,
            }),
            type: 'error',
          })
          return false
        }
        if (nextName === initialName) {
          message({
            title: t('page.history.rename.unchangedError'),
            type: 'error',
          })
          return false
        }
        return handleRenameRecord(record, nextName)
      },
    })
  }

  const sectionedRecords = useMemo(() => {
    const sectionMap: Record<HistorySectionKey, AgentHistoryItem[]> = {
      earlier: [],
      last7Days: [],
      today: [],
    }

    records?.content?.forEach((record) => {
      const sectionKey = resolveHistorySectionByTime(
        record.updated_time || record.created_time
      )
      sectionMap[sectionKey].push(record)
    })

    return sectionMap
  }, [records])

  /**
   * 构建单条历史记录的左滑操作按钮。
   */
  function buildSwipeActions(record: AgentHistoryItem): SwipeActionItem[] {
    const arr = [
      {
        key: 'detail',
        label: t('page.history.detail.actionText'),
        className: 'bg-[#999]',
        onClick: () => {
          if (routeType === 'conversation') {
            navigate(`/app/home?conversationId=${record.chat_id}`)
            return
          }
          navigate(`/app/agent/conversation?flow_id=${record.flow_id}&flow_type=${record.flow_type}&conversationId=${record.chat_id}`
          )
        },
      },
      {
        className: 'bg-[#F53F3F]',
        key: 'delete',
        label: t('page.history.delete.actionText'),
        onClick: () => {
          setOpenedChatId(null)
          openDeleteDialog(record)
        },
      },
    ]
    if (routeType === 'conversation') {
      arr.unshift({
        className: 'bg-[#165DFF]',
        key: 'top',
        label: t('page.history.rename.dialogTitle'),
        onClick: () => {
          setOpenedChatId(null)
          openRenameDialog(record)
        },
      })
    }
    return arr
  }

  return (
    <div className='flex h-[calc(100svh-var(--mobile-header-offset,0px))] flex-col overflow-hidden bg-white'>
      {recordsLoading && records?.content?.length === 0 && (
        <div className='flex h-[60vh] items-center justify-center'>
          <LoadingView />
        </div>
      )}

      <ResizeContainer
        className='min-h-0 flex-1 p-[10px]'
        minColumns={1}
        maxColumns={1}
        onScrollLoadBottom={async () => {
          getNextPageRecords()
        }}
        scrollable={true}
      >
        {(
          [
            ['today', sectionTitleMap.today],
            ['last7Days', sectionTitleMap.last7Days],
            ['earlier', sectionTitleMap.earlier],
          ] as const
        ).map(([sectionKey, sectionTitle]) => {
          const sectionItems = sectionedRecords[sectionKey]
          if (sectionItems.length === 0) {
            return null
          }

          return (
            <section key={sectionKey} className='mb-4'>
              <h2 className='mb-2 text-[16px] leading-[22px] font-medium text-[#22262B]'>
                {sectionTitle}
              </h2>
              <div className='space-y-2'>
                {sectionItems.map((record) => {
                  const name =
                    record.flow_name?.trim() || t('page.history.record.unnamed')
                  return (
                    <SwipeActionRow
                      actions={buildSwipeActions(record)}
                      actionWidth={92}
                      isOpen={openedChatId === record.chat_id}
                      key={record.chat_id}
                      onOpenChange={function handleOpenChange(next) {
                        setOpenedChatId(next ? record.chat_id : null)
                      }}
                    >
                      <div className='flex w-full items-center gap-3 rounded-[12px] px-1 py-3 text-left transition active:bg-[#F4F6FB]' onClick={() => {
                        setOpenedChatId(null)
                      }}>
                        <HistoryItemAvatar record={record} name={name} />
                        <span className='line-clamp-1 flex-1 text-[14px] leading-5 font-medium text-[#22262B]'>
                          {name}
                        </span>
                        <span className='text-[12px] leading-[17px] text-[#999999]'>
                          {formatHistoryRecordTime(
                            record.updated_time,
                            record.created_time,
                            relativeTimeLabels
                          )}
                        </span>
                      </div>
                    </SwipeActionRow>
                  )
                })}

              </div>
            </section>
          )
        })}
        <div className='h-[40px] w-full'></div>
      </ResizeContainer>

      {routeType === 'conversation' && (
        // <button
        //   type='button'
        //   aria-label={t('page.history.create.buttonAria')}
        //   className='fixed bottom-[calc(env(safe-area-inset-bottom)+28px)] left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-[999px] border border-white bg-[#EDF1FF] px-4 py-2 shadow-[0_4px_16px_rgba(19,70,182,0.12)] transition active:scale-95'
        //   onClick={handleCreateConversation}
        // >
        //   <span className='flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-b from-[#316DF2] to-[#3195F2] text-white'>
        //     <Plus className='h-4 w-4' />
        //   </span>
        //   <span className='bg-gradient-to-b from-[#316DF2] to-[#3195F2] bg-clip-text text-[16px] leading-[22px] font-semibold text-transparent'>
        //     {t('page.history.create.buttonText')}
        //   </span>
        // </button>
        <CreateChatButton
          className='justify-center mx-3 fixed bottom-[calc(env(safe-area-inset-bottom)+28px)] left-1/2 z-10 -translate-x-1/2'
          onClick={handleCreateConversation}
        />
      )}
    </div>
  )
}

