import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Button, Switch } from '@gce/ui'
import {
  scheduledTaskListGet,
  scheduledTaskStatusPost,
} from '@/servers'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { useTable } from '@/hooks/use-table'
import { SubscriptionMemberDialog } from './subscription-member-dialog'
import { SCHEDULED_TASK_STATUS_ENUMS } from '../enums'
import type { ScheduledTaskFilterState, ScheduledTaskItem } from '../type'
import {
  getScheduledTaskStatusLabel,
  getScheduledTaskStatusParam,
} from '../utils'

interface ScheduledTaskTabProps {
  filters: ScheduledTaskFilterState
}

/**
 * 定时任务列表 Tab。
 */
export function ScheduledTaskTab({ filters }: ScheduledTaskTabProps) {
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const { toast } = useToast()
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null)
  const [isSubscriptionDialogOpen, setIsSubscriptionDialogOpen] = useState(false)
  const [selectedTaskId, setSelectedTaskId] = useState<number>()
  const [selectedTaskName, setSelectedTaskName] = useState('')
  const [selectedSubscriptionCount, setSelectedSubscriptionCount] = useState(0)

  const { data: tableRows, loading, search, reload } = useTable({
    apiParams: {
      space_id: activeSpace?.id || 0,
      task_name: filters.ruleName || undefined,
      status: getScheduledTaskStatusParam(filters.status),
    },
    apiFn: async (params: {
      space_id: number
      current?: number
      size?: number
      task_name?: string
      status?: number
    }) => {
      if (!activeSpace?.id) {
        return {
          data: {
            content: [],
            page: {
              total: 0,
              size: params.size ?? 10,
            },
          },
          error: null,
        }
      }
      const response = await scheduledTaskListGet({
        space_id: activeSpace.id,
        current: params.current,
        size: params.size,
        task_name: params.task_name,
        status: params.status,
      })
      if (response.error) {
        return {
          ...response,
          data: {
            page: response.data?.page,
            content: [] as ScheduledTaskItem[],
          },
        }
      }
      return {
        ...response,
        data: {
          page: response.data?.page,
          content: (response.data?.content || []).map((item) => ({
            id: item.id,
            taskName: item.taskName,
            sessionParams: item.chatParamSummary?.trim() || '-',
            cronExpression: item.cronExpression,
            cronDescription: item.cronExplanation?.trim() || '-',
            subscriptionCount: item.subscriptionCount,
            createdTime: item.createdTime || '-',
            status:
              item.status === SCHEDULED_TASK_STATUS_ENUMS.ENABLED
                ? SCHEDULED_TASK_STATUS_ENUMS.ENABLED
                : SCHEDULED_TASK_STATUS_ENUMS.DISABLED,
          })),
        },
      }
    },
  })

  const columns = useMemo<TableColumn<ScheduledTaskItem>[]>(() => {
    return [
      {
        key: 'taskName',
        title: '任务名称',
        dataIndex: 'taskName',
        width: 212,
      },
      {
        key: 'sessionParams',
        title: '会话参数',
        dataIndex: 'sessionParams',
        width: 288,
      },
      {
        key: 'cronExpression',
        title: 'Cron表达式',
        dataIndex: 'cronExpression',
        width: 138,
      },
      {
        key: 'cronDescription',
        title: 'Cron解释',
        dataIndex: 'cronDescription',
        width: 138,
      },
      {
        key: 'subscriptionCount',
        title: '订阅数量',
        dataIndex: 'subscriptionCount',
        width: 124,
        render(value, record) {
          return (
            <Button
              variant='link'
              className='h-auto p-0 text-[#165DFF]'
              onClick={() => {
                setSelectedTaskId(record?.id)
                setSelectedTaskName(record?.taskName || '')
                setSelectedSubscriptionCount(typeof value === 'number' ? value : 0)
                setIsSubscriptionDialogOpen(true)
              }}
            >
              {value}
            </Button>
          )
        },
      },
      {
        key: 'createdTime',
        title: '创建时间',
        dataIndex: 'createdTime',
        width: 205,
      },
      {
        key: 'status',
        title: '状态',
        dataIndex: 'status',
        width: 120,
        render(value, record) {
          const statusValue = value as ScheduledTaskItem['status']
          const isEnabled = statusValue === SCHEDULED_TASK_STATUS_ENUMS.ENABLED
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={isEnabled}
                disabled={updatingTaskId === record?.id || !activeSpace?.id}
                onCheckedChange={async (checked) => {
                  if (!record || !activeSpace?.id) {
                    return
                  }
                  try {
                    setUpdatingTaskId(record.id)
                    await scheduledTaskStatusPost({
                      spaceId: activeSpace.id,
                      id: record.id,
                      status: checked
                        ? SCHEDULED_TASK_STATUS_ENUMS.ENABLED
                        : SCHEDULED_TASK_STATUS_ENUMS.DISABLED,
                    })
                    toast.success('状态更新成功')
                    reload()
                  } catch {
                    toast.error('状态更新失败')
                  } finally {
                    setUpdatingTaskId(null)
                  }
                }}
              />
              <span className={`text-[14px] ${isEnabled ? 'text-[#165DFF]' : 'text-[#5F6873]'}`}>
                {getScheduledTaskStatusLabel(statusValue)}
              </span>
            </div>
          )
        },
      },
      {
        key: 'op',
        title: '操作',
        dataIndex: 'op',
        width: 143,
        fixed: 'right',
        render(_value, record) {
          return (
            <div className='flex items-center gap-2 whitespace-nowrap'>
              <Button
                type='button'
                variant='link'
                className='h-auto p-0 text-[#165DFF]'
                onClick={() => {
                  if (!record) {
                    return
                  }
                  navigate({
                    to: '/math/subscription/detail',
                    search: {
                      taskId: record.id,
                    },
                  })
                }}
              >
                详情
              </Button>
              <Button
                type='button'
                variant='link'
                className='h-auto p-0 text-[#165DFF]'
                onClick={() => {
                  if (!record) {
                    return
                  }
                  navigate({
                    to: '/math/subscription/log-detail',
                    search: {
                      taskId: record.id,
                    },
                  })
                }}
              >
                执行日志
              </Button>
            </div>
          )
        },
      },
    ]
  }, [activeSpace?.id, navigate, reload, toast, updatingTaskId])

  useEffect(() => {
    if (!activeSpace?.id) {
      return
    }
    search({
      space_id: activeSpace.id,
      task_name: filters.ruleName || undefined,
      status: getScheduledTaskStatusParam(filters.status),
    })
  }, [activeSpace?.id, filters, search])

  return (
    <>
      <Table
        loading={loading}
        data={tableRows}
        columns={columns}
        rowKey='id'
        rowSelection
        className='min-w-[1368px]'
      />
      <SubscriptionMemberDialog
        open={isSubscriptionDialogOpen}
        setOpen={setIsSubscriptionDialogOpen}
        taskId={selectedTaskId}
        taskName={selectedTaskName}
        subscriptionCount={selectedSubscriptionCount}
      />
    </>
  )
}
