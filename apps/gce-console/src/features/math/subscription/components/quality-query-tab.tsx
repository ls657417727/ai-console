import { useEffect, useMemo, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { goodChatListGet } from '@/servers'
import { Button } from '@gce/ui'
import UserInfoTable from '@/components/common/user-info-table'
import { useTable } from '@/hooks/use-table'
import Table from '@/components/table'
import type { QualityQueryFilterState } from '../type'
import {
  getQualityQuerySolvedLabel,
  getQualityQuerySolvedParam,
} from '../utils'

interface QualityQueryTabProps {
  filters: QualityQueryFilterState
}

/**
 * 优质查询列表 Tab。
 */
export function QualityQueryTab({ filters }: QualityQueryTabProps) {
  const navigate = useNavigate()
  const init = useRef(false)
  // useTable 会基于初始 apiParams 自动拉取一次，这里仅保持筛选参数与接口参数对齐。
  const tableSearchParams = useMemo(() => {
    return {
      chat_title: filters.chatTitle || undefined,
      solved: getQualityQuerySolvedParam(filters.solved),
    }
  }, [filters])

  const {
    data: tableRows,
    loading,
    pagination,
    columns,
    search,
  } = useTable({
    apiParams: tableSearchParams,
    apiFn: goodChatListGet,
    columns: [
      {
        key: 'userName',
        title: '操作人员',
        dataIndex: 'userName',
        width: 195,
        // 直接使用接口返回的用户信息渲染操作人员。
        render(_value, record) {
          return <UserInfoTable username={record?.userName} sourceUserId={record?.sourceUserId} />
        },
      },
      {
        key: 'chatTitle',
        title: '会话名称',
        dataIndex: 'chatTitle',
        width: 210,
        // 会话名称直接透传接口字段展示。
        render(value) {
          return value || '-'
        },
      },
      {
        key: 'riskWarning',
        title: '风险预警',
        dataIndex: 'id',
        width: 120,
        // 当前列表接口未返回风险预警，保留原列结构并展示占位。
        render() {
          return '-'
        },
      },
      {
        key: 'status',
        title: '结果/状态',
        dataIndex: 'id',
        width: 210,
        // 当前列表接口未返回结果状态，保留原列结构并展示占位。
        render() {
          return '-'
        },
      },
      {
        key: 'time',
        title: '时间',
        dataIndex: 'id',
        width: 171,
        // 当前列表接口未返回时间字段，保留原列结构并展示占位。
        render() {
          return '-'
        },
      },
      {
        key: 'solved',
        title: '用户反馈',
        dataIndex: 'solved',
        width: 171,
        // 用户反馈使用后端 solved 原值映射展示文案。
        render(value) {
          return getQualityQuerySolvedLabel(
            typeof value === 'number' ? value : undefined
          )
        },
      },
      {
        key: 'op',
        title: '操作',
        dataIndex: 'id',
        width: 80,
        fixed: 'right',
        // 详情页按 messageId 跳转到真实会话历史。
        render(_value, record) {
          return (
            <Button
              type='button'
              variant='link'
              className='h-auto p-0 text-[#165DFF]'
              onClick={() => {
                if (typeof record?.messageId !== 'number') {
                  return
                }
                navigate({
                  to: '/math/log/detail',
                  search: { recordId: record.id },
                })
              }}
            >
              详情
            </Button>
          )
        },
      },
    ],
  })

  // 首次渲染已由 useTable 自动查询，后续仅在筛选条件变化时触发检索。
  useEffect(() => {
    if (!init.current) {
      init.current = true
      return
    }
    search(tableSearchParams)
  }, [search, tableSearchParams])

  return (
    <Table
      loading={loading}
      data={tableRows}
      columns={columns}
      rowKey='id'
      className='min-w-[1157px]'
      pagination={pagination}
    />
  )
}
