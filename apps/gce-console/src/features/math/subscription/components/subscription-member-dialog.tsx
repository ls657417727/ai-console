import { useEffect } from 'react'
import { Button, Dialog, DialogContent } from '@gce/ui'
import { X } from 'lucide-react'
import { scheduledTaskSubscriberListGet } from '@/servers'
import { useAuth } from '@/context/auth-provider'
import UserInfoTable from '@/components/common/user-info-table'
import { useTable } from '@/hooks/use-table'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import type { ScheduledTaskSubscriberItem } from '../type'

interface SubscriptionMemberDialogProps {
  open: boolean
  taskId?: number
  taskName: string
  subscriptionCount: number
  setOpen: (open: boolean) => void
}

/**
 * 订阅名单弹窗，展示任务订阅成员与订阅时间。
 */
export function SubscriptionMemberDialog({
  open,
  taskId,
  taskName,
  subscriptionCount,
  setOpen,
}: SubscriptionMemberDialogProps) {
  const { activeSpace } = useAuth()
  const columns: TableColumn<ScheduledTaskSubscriberItem>[] = [
    {
      key: 'operatorName',
      title: (
        <div className='text-[14px] font-medium leading-none text-[#22262B]'>
          订阅人员
          <span className='ml-1 text-[#165DFF]'>（{subscriptionCount}）</span>
        </div>
      ),
      dataIndex: 'operatorName',
      width: 320,
      render(_value, record) {
        return (
          <div className='px-4'>
            <UserInfoTable
              name={record?.operatorName}
              sourceUserId={record?.operatorId}
            />
          </div>
        )
      },
    },
    {
      key: 'time',
      title: '订阅时间',
      dataIndex: 'time',
      width: 220,
      render(value) {
        return <span className='text-[14px] leading-none text-[#22262B]'>{value || '-'}</span>
      },
    },
  ]
  const { data, loading, search, pagination } = useTable({
    unInitData: true,
    apiParams: {
      current: 1,
      size: 10,
    },
    apiFn: async (params: { current?: number; size?: number }) => {
      if (!open || !activeSpace?.id || !taskId) {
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
      const response = await scheduledTaskSubscriberListGet({
        space_id: activeSpace.id,
        task_id: taskId,
        current: params.current,
        size: params.size,
      })
      if (response.error) {
        return response
      }
      return {
        ...response,
        data: {
          page: response.data?.page,
          content: (response.data?.content || []).map((item) => ({
            id: item.userId,
            operatorName: item.name?.trim() || item.userName?.trim() || '-',
            operatorId: item.sourceUserId?.trim() || item.userId,
            time: '-',
          })),
        },
      }
    },
    columns,
  })

  useEffect(() => {
    if (!open || !activeSpace?.id || !taskId) {
      return
    }
    search({
      current: 1,
      size: 10,
    })
  }, [activeSpace?.id, open, search, taskId])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        close={false}
        className='w-[640px] max-w-[640px] overflow-hidden rounded-[12px] border-none p-0'
      >
        <div className='flex items-center justify-between bg-[linear-gradient(180deg,#EBF0FF_0%,#FFFFFF_100%)] px-6 py-6'>
          <h3 className='text-[20px] font-medium leading-none text-[#22262B]'>订阅名单</h3>
          <Button
            variant='ghost'
            className='h-6 w-6 p-0 text-[#999999] hover:bg-transparent hover:text-[#5F6873]'
            onClick={() => {
              setOpen(false)
            }}
          >
            <X className='h-4 w-4' />
          </Button>
        </div>
        <div className='border-t border-[#E1E3EF] bg-white px-6 pb-6 pt-6'>
          <div className='space-y-4'>
            <p className='text-[16px] font-medium leading-none text-[#22262B]'>{taskName || '-'}</p>
            <Table
              loading={loading}
              data={data}
              columns={columns}
              rowKey='id'
              pagination={pagination}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
