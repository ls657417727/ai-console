import { useEffect, useMemo, useRef } from 'react'
import {
  logsManageBlacklistListGet,
  logsManageBlacklistRemovePost,
} from '@/servers'
import { Button } from '@gce/ui'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useRequest } from '@/hooks/use-request'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import Table from '@/components/table'
import type { BlacklistFilterState } from '../type'
import { getMathLogDisplayTime, matchesTimeRange } from '../utils'
import { OperatorDisplay } from './operator-display'

interface BlacklistTabProps {
  filters: BlacklistFilterState
}

export function BlacklistTab({ filters }: BlacklistTabProps) {
  const { activeSpace } = useAuth()
  const { confirm } = useConfirm()
  const { toast } = useToast()
  const { getData: removeBlacklistRequest, loading: removeBlacklistLoading } =
    useRequest({
      api: logsManageBlacklistRemovePost,
      immediate: false,
    })
  const init = useRef(false)

  const {
    data: tableRows,
    loading,
    pagination,
    columns,
    reload,
    search,
  } = useTable({
    apiParams: {
      space_id: activeSpace?.id ?? 0,
      keyword: filters.keyword || undefined,
    },
    apiFn: logsManageBlacklistListGet,
    unInitData: !activeSpace?.id,
    columns: [
      {
        key: 'username',
        title: '操作人员',
        dataIndex: 'username',
        width: 240,
        render(_value, record) {
          return (
            <OperatorDisplay
              username={record?.username}
              name={record?.name}
              workNo={record?.sourceUserId}
            />
          )
        },
      },
      {
        key: 'banReason',
        title: '加入说明',
        dataIndex: 'banReason',
        width: 220,
        render(_value, record) {
          return record?.banReason || '-'
        },
      },
      {
        key: 'creatorId',
        title: '操作人员',
        dataIndex: 'creatorId',
        width: 220,
        render(_value, record) {
          return (
            <OperatorDisplay username={record?.creatorId} />
          )
        },
      },
      {
        key: 'createdTime',
        title: '加入时间',
        dataIndex: 'createdTime',
        width: 220,
        render(_value, record) {
          return getMathLogDisplayTime(record?.createdTime || '')
        },
      },
      {
        key: 'op',
        title: '操作',
        dataIndex: 'op',
        width: 180,
        fixed: 'right',
        render(_value, record) {
          return (
            <Button
              type='button'
              variant='link'
              disabled={removeBlacklistLoading}
              className='h-auto p-0 text-primary'
              onClick={() => {
                if (!activeSpace?.id || record?.id === undefined) {
                  return
                }

                confirm({
                  desc: '确认移除该黑名单记录？',
                  onOk: async () => {
                    try {
                      await removeBlacklistRequest({
                        spaceId: activeSpace.id,
                        id: record.id,
                      })
                      toast.success('移除成功')
                      await reload()
                    } catch {
                      return
                    }
                  },
                })
              }}
            >
              移除黑名单
            </Button>
          )
        },
      },
    ] 
  })

  const filteredRows = useMemo(() => {
    return tableRows.filter((item) => matchesTimeRange(item.createdTime, filters.timeRange))
  }, [filters.timeRange, tableRows])

  useEffect(() => {
    if (!init.current) {
      init.current = true
      return
    }

    search({
      space_id: activeSpace?.id ?? 0,
      keyword: filters.keyword || undefined,
    })
  }, [activeSpace?.id, filters.keyword, search])

  return (
    <Table
      loading={loading}
      data={filteredRows}
      columns={columns}
      rowKey='id'
      rowSelection
      className='min-w-[1368px]'
      pagination={pagination}
    />
  )
}
