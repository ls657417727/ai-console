import { useEffect, useMemo, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import {
  goodChatHistoryGet,
  scheduledTaskDetailGet,
  scheduledTaskSubscriptionScopeGet,
  type ChatMessageOut,
  type ScheduledTaskDetailResp,
  type ScheduledTaskScopeResponse,
} from '@/servers'
import type { ChatChartPayload } from '@/components/chat-chart'
import { useAuth } from '@/context/auth-provider'
import BreadcrumbComp from '@/components/breadcrumb'
import MessageItem from '@/features/recommend/agent/chat/components/MessageItem'
import type {
  AttachmentRef,
  StandardMessage,
} from '@/features/recommend/agent/chat/types'
import type {
  ChatMessageFile,
  ChatMessageType,
} from '@/features/space/build/flow/FlowChat/chat-type'
import {
  mapHistoryMessages,
  normalizeChatHistory,
} from '@/features/global-assistant/chat-runtime/history'
import { SCHEDULED_TASK_STATUS_ENUMS } from './enums'
import {
  getScheduledTaskStatusDotClassName,
  getScheduledTaskStatusLabel,
} from './utils'
import { SubscriptionMemberDialog } from './components/subscription-member-dialog'

type LegacyScheduledTaskQuerySnapshot = {
  displayTitle?: string
  sqlText?: string
  resultSchema?: Record<string, unknown>
  visualization?: ChatChartPayload | null
}

const USER_MESSAGE_CATEGORIES = new Set([
  'input',
  'input_msg',
  'question',
])

/**
 * 判断消息是否应按“提问”侧渲染。
 * @param role 标准角色。
 * @param category 消息分类。
 * @returns 是否归为用户消息。
 */
const isQuestionSideMessage = (
  role: StandardMessage['role'],
  category: string
): boolean => {
  if (role === 'user') {
    return true
  }

  return USER_MESSAGE_CATEGORIES.has(category.toLowerCase())
}

/**
 * 将历史消息附件适配为 MessageItem 附件结构。
 * @param files 历史附件列表。
 * @returns 标准附件列表。
 */
const adaptHistoryFilesToAttachments = (
  files?: ChatMessageFile[]
): AttachmentRef[] => {
  if (!Array.isArray(files) || files.length === 0) {
    return []
  }

  return files.map((file, index) => ({
    name: file.name || file.file_name || file.path || `附件${index + 1}`,
    path: file.path,
    type: file.type || file.data_type,
    id: file.id,
    file_id: file.file_id,
    raw: file,
  }))
}

/**
 * 将全局助手历史消息适配为 MessageItem 可消费结构。
 * @param rows 历史记录原始行数据。
 * @returns 标准消息列表。
 */
const adaptHistoryRowsToMessageItems = (
  rows: ChatMessageOut[]
): StandardMessage[] => {
  return mapHistoryMessages(rows).map((message, index) => {
    const category = message.category || ''
    const normalizedRole = isQuestionSideMessage(message.role, category)
      ? 'user'
      : message.role
    const rawMessage: ChatMessageType = {
      id: message.messageId ?? message.id,
      message: message.text,
      category,
      end: true,
      isSend: normalizedRole === 'user',
      thought: message.thought,
      reasoning_log: message.reasoning,
      create_time: String(message.createdAt),
      files: message.files || [],
      chart: message.chart ?? undefined,
    }

    return {
      id: message.id || `history-item-${index}`,
      role: normalizedRole,
      text: message.text,
      category,
      files: adaptHistoryFilesToAttachments(message.files),
      thought: message.thought,
      reasoning: message.reasoning,
      chart: message.chart ?? null,
      createdAt: String(message.createdAt),
      isEnd: true,
      raw: rawMessage,
    }
  })
}

/**
 * 定时任务详情独立页面。
 */
export default function ScheduledTaskDetailPage() {
  const { activeSpace } = useAuth()
  const search = useSearch({
    from: '/_authenticated/math/subscription/detail/',
  })
  const [historyRows, setHistoryRows] = useState<ChatMessageOut[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [scheduledTaskDetailItem, setScheduledTaskDetailItem] =
    useState<ScheduledTaskDetailResp | null>(null)
  const [subscriptionCount, setSubscriptionCount] = useState(0)
  const [detailLoading, setDetailLoading] = useState(false)
  const [isSubscriptionDialogOpen, setIsSubscriptionDialogOpen] = useState(false)

  useEffect(() => {
    if (!search.messageId) {
      setHistoryRows([])
      return
    }

    const messageId = search.messageId
    let cancelled = false

    const loadHistory = async () => {
      setHistoryLoading(true)
      const { error, data } = await goodChatHistoryGet({
        message_id: messageId,
      })
      if (!cancelled && !error) {
        setHistoryRows(normalizeChatHistory(data))
      }
      if (!cancelled) {
        setHistoryLoading(false)
      }
    }

    void loadHistory()

    return () => {
      cancelled = true
    }
  }, [search.messageId])

  useEffect(() => {
    if (search.messageId) {
      setScheduledTaskDetailItem(null)
      setSubscriptionCount(0)
      setDetailLoading(false)
      setIsSubscriptionDialogOpen(false)
      return
    }
    if (!activeSpace?.id || !search.taskId) {
      setScheduledTaskDetailItem(null)
      setSubscriptionCount(0)
      setDetailLoading(false)
      setIsSubscriptionDialogOpen(false)
      return
    }

    let cancelled = false

    const loadDetail = async () => {
      setDetailLoading(true)
      const { error, data } = await scheduledTaskDetailGet({
        space_id: activeSpace.id,
        task_id: search.taskId,
      })
      if (cancelled || error || !data) {
        if (!cancelled) {
          setDetailLoading(false)
        }
        return
      }
      setScheduledTaskDetailItem(data)
      const scopeResponse = await scheduledTaskSubscriptionScopeGet({
        space_id: activeSpace.id,
        task_id: search.taskId,
      })
      if (!cancelled && !scopeResponse.error) {
        const scope = scopeResponse.data as ScheduledTaskScopeResponse | undefined
        const totalCount =
          (scope?.users?.length || 0) +
          (scope?.orgs?.length || 0) +
          (scope?.tags?.length || 0)
        setSubscriptionCount(totalCount)
      }
      if (!cancelled) {
        setDetailLoading(false)
      }
    }

    void loadDetail()

    return () => {
      cancelled = true
    }
  }, [activeSpace?.id, search.messageId, search.taskId])

  const historyMessages = useMemo(() => {
    return adaptHistoryRowsToMessageItems(historyRows)
  }, [historyRows])

  const querySnapshot = useMemo<LegacyScheduledTaskQuerySnapshot>(() => {
    if (!scheduledTaskDetailItem) {
      return {}
    }

    const legacySnapshot = Reflect.get(
      scheduledTaskDetailItem,
      'querySnapshot'
    )
    if (legacySnapshot && typeof legacySnapshot === 'object') {
      return legacySnapshot as LegacyScheduledTaskQuerySnapshot
    }

    const messageSnapshot = scheduledTaskDetailItem.messageSnapshot
    const sqlTextFromList = messageSnapshot?.sqlList?.find(
      (item): item is string => typeof item === 'string' && item.trim().length > 0
    )
    return {
      displayTitle: messageSnapshot?.displayTitle,
      sqlText: sqlTextFromList,
      visualization: (messageSnapshot?.visualization as ChatChartPayload) || null,
    }
  }, [scheduledTaskDetailItem])

  const detailSessionParams = useMemo(() => {
    return querySnapshot.displayTitle?.trim() || querySnapshot.sqlText?.trim() || '-'
  }, [querySnapshot.displayTitle, querySnapshot.sqlText])

  const taskDetailMessages = useMemo<StandardMessage[]>(() => {
    if (!scheduledTaskDetailItem) {
      return []
    }

    const questionText = querySnapshot.displayTitle?.trim() || '定时任务查询'
    const sqlText = querySnapshot.sqlText?.trim() || ''
    const resultSchema = querySnapshot.resultSchema
    const schemaRows = resultSchema && typeof resultSchema === 'object'
      ? Object.entries(resultSchema).map(([key, value]) => ({
          key,
          value:
            typeof value === 'string' || typeof value === 'number'
              ? value
              : JSON.stringify(value),
        }))
      : []

    const fallbackChart =
      schemaRows.length > 0 || sqlText
        ? {
            type: 'query_result',
            active_tab: schemaRows.length > 0 ? 'data' : 'sql',
            tabs: {
              data: schemaRows.length > 0
                ? {
                    columns: [
                      { key: 'key', title: 'key' },
                      { key: 'value', title: 'value' },
                    ],
                    rows: schemaRows,
                    total: schemaRows.length,
                  }
                : null,
              sql: sqlText
                ? {
                    text: sqlText,
                    dialect: null,
                  }
                : null,
            },
          }
        : null

    const chartPayload =
      querySnapshot.visualization && typeof querySnapshot.visualization === 'object'
        ? querySnapshot.visualization
        : fallbackChart

    const userRawMessage: ChatMessageType = {
      id: `${scheduledTaskDetailItem.id}-user`,
      message: questionText,
      category: '',
      end: true,
      isSend: true,
    }

    const assistantText = chartPayload
      ? '以下是当前定时任务的查询快照信息。'
      : sqlText || '暂无查询快照数据'
    const assistantRawMessage: ChatMessageType = {
      id: `${scheduledTaskDetailItem.id}-assistant`,
      message: assistantText,
      category: '',
      end: true,
      isSend: false,
      chart: chartPayload ?? undefined,
    }

    return [
      {
        id: `${scheduledTaskDetailItem.id}-user`,
        role: 'user',
        text: questionText,
        category: '',
        files: [],
        createdAt: scheduledTaskDetailItem.createdTime || '',
        isEnd: true,
        raw: userRawMessage,
      },
      {
        id: `${scheduledTaskDetailItem.id}-assistant`,
        role: 'assistant',
        text: assistantText,
        category: '',
        files: [],
        chart: chartPayload ?? null,
        createdAt: scheduledTaskDetailItem.updatedTime || scheduledTaskDetailItem.createdTime || '',
        isEnd: true,
        raw: assistantRawMessage,
      },
    ]
  }, [
    querySnapshot.displayTitle,
    querySnapshot.resultSchema,
    querySnapshot.sqlText,
    querySnapshot.visualization,
    scheduledTaskDetailItem,
  ])

  if (search.messageId) {
    return (
      <div className='border-border bg-container w-full rounded-[8px] border p-6'>
        <BreadcrumbComp
          showBack={true}
          backUrl={'/math/subscription?tab=QUALITY_QUERY'}
          list={[
            { name: 'AI问数订阅', to: '/math/subscription' },
            { name: '优质查询', to: '/math/subscription?tab=QUALITY_QUERY' },
            { name: '查询详情' },
          ]}
        />

        <div className='border-border bg-background mt-6 rounded-[8px] border p-6'>
          <div className='mb-4 flex items-center gap-2'>
            <span className='h-4 w-[3px] rounded-[4px] bg-primary' />
            <p className='text-text-primary text-[16px] font-medium'>会话记录</p>
          </div>

          {historyLoading ? (
            <div className='text-text-regular py-10 text-center text-[14px]'>
              加载中...
            </div>
          ) : historyMessages.length === 0 ? (
            <div className='text-text-regular py-10 text-center text-[14px]'>
              暂无会话记录
            </div>
          ) : (
            <div className='mx-auto max-w-[840px] space-y-4'>
              {historyMessages.map((message) => (
                <MessageItem key={message.id} message={message} />
              ))}
            </div>
          )}
        </div>
      </div>
    )
  }

  if (!search.taskId) {
    return (
      <div className='border-border bg-container text-text-regular w-full rounded-[8px] border p-6 text-[14px]'>
        未找到定时任务
      </div>
    )
  }

  return (
    <div className='border-border bg-container w-full rounded-[8px] border p-6'>
      <BreadcrumbComp
        showBack={true}
        backUrl={'/math/subscription?tab=SCHEDULED_TASK'}
        list={[
          { name: 'AI问数订阅', to: '/math/subscription' },
          { name: '定时任务', to: '/math/subscription?tab=SCHEDULED_TASK' },
          { name: '定时任务详情' },
        ]}
      />

      {detailLoading ? (
        <div className='text-text-regular mt-6 text-[14px]'>加载中...</div>
      ) : !scheduledTaskDetailItem ? (
        <div className='text-text-regular mt-6 text-[14px]'>未找到定时任务详情</div>
      ) : (
        <>
          <div className='mt-6 flex items-center gap-2'>
            <h3 className='text-text-primary text-[18px] leading-none font-medium'>
              {scheduledTaskDetailItem.taskName}
            </h3>
            <span
              className={`size-[8px] rounded-full ${getScheduledTaskStatusDotClassName(scheduledTaskDetailItem.status ?? SCHEDULED_TASK_STATUS_ENUMS.ENABLED)}`}
            />
            <span className='text-text-primary text-[14px]'>
              {getScheduledTaskStatusLabel(
                scheduledTaskDetailItem.status ??
                  SCHEDULED_TASK_STATUS_ENUMS.ENABLED
              )}
            </span>
          </div>

          <div className='mt-3 space-y-2 text-[14px] leading-5'>
            <div className='grid grid-cols-3 gap-x-8 gap-y-2'>
              <p className='text-text-regular'>
                Cron表达式：
                <span className='text-text-primary'>
                  {scheduledTaskDetailItem.cronExpression}
                </span>
              </p>
              <p className='text-text-regular'>
                Cron解释：
                <span className='text-text-primary'>
                  {scheduledTaskDetailItem.cronExplanation || '-'}
                </span>
              </p>
              <p className='text-text-regular'>
                智能体名称：
                <span className='text-text-primary'>
                  {scheduledTaskDetailItem.agentName?.trim() || scheduledTaskDetailItem.agentId || '-'}
                </span>
              </p>
            </div>
            <div className='grid grid-cols-3 gap-x-8 gap-y-2'>
              <p className='text-text-regular'>
                会话参数：
                <span className='text-text-primary'>
                  {detailSessionParams}
                </span>
              </p>
              <p className='text-text-regular flex items-center gap-2'>
                可订阅范围：
                <button
                  type='button'
                  className='cursor-pointer p-0 text-primary'
                  onClick={() => {
                    setIsSubscriptionDialogOpen(true)
                  }}
                >
                  查看详情
                </button>
              </p>
              <p />
            </div>
          </div>

          <div className='border-border bg-background mt-4 rounded-[8px] border p-4'>
            <div className='mb-4 flex items-center gap-2'>
              <span className='h-4 w-[3px] rounded-[4px] bg-primary' />
              <p className='text-text-primary text-[16px] font-medium'>会话效果</p>
            </div>

            <div className='rounded-[8px] bg-[linear-gradient(180deg,#F7FAFF_1%,#FCFEFF_48%,#F6FAFF_99%)] p-6 dark:bg-[linear-gradient(180deg,var(--layout),var(--background))]'>
              <div className='mx-auto max-w-[840px] space-y-4'>
                {taskDetailMessages.map((message) => (
                  <MessageItem key={message.id} message={message} />
                ))}
              </div>
            </div>
          </div>

          <SubscriptionMemberDialog
            open={isSubscriptionDialogOpen}
            setOpen={setIsSubscriptionDialogOpen}
            taskId={scheduledTaskDetailItem.id}
            taskName={scheduledTaskDetailItem.taskName}
            subscriptionCount={subscriptionCount}
          />
        </>
      )}
    </div>
  )
}
