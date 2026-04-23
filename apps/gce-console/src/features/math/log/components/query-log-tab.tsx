import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { logsManageLogListGet } from '@/servers'
import { Button } from '@gce/ui'
import { useAuth } from '@/context/auth-provider'
import { useDict } from '@/hooks/use-dict'
import { useTable } from '@/hooks/use-table'
import Table from '@/components/table'
import { MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS } from '../enums'
import {
  getMathLogDateRangeParams,
  getMathLogFeedbackText,
  getQueryLogResultStatusDotClassName,
  getQueryLogResultStatusLabel,
} from '../utils'
import { AddBlacklistDialog } from './add-blacklist-dialog'
import { OperatorDisplay } from './operator-display'
import type { QueryLogFilterState } from '../type'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'

interface QueryLogTabProps {
  filters: QueryLogFilterState
}

export function QueryLogTab({ filters }: QueryLogTabProps) {
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const { dataMap: aiSqlRiskDictMap } = useDict('aisql_risk')
  const [selectedLogId, setSelectedLogId] = useState<number>()
  const [isAddBlacklistDialogOpen, setIsAddBlacklistDialogOpen] =
    useState(false)
  const init = useRef(false)

  const {
    data: tableRows,
    loading,
    pagination,
    columns,
    search,
    reload,
  } = useTable({
    apiParams: {
      space_id: activeSpace?.id ?? 0,
      keyword: filters.keyword || undefined,
      risk: filters.riskWarning === 'ALL' ? undefined : [filters.riskWarning],
      ...getMathLogDateRangeParams(filters.timeRange),
    },
    apiFn: logsManageLogListGet,
    unInitData: !activeSpace?.id,
    columns: [
      {
        key: 'username',
        title: '操作人员',
        dataIndex: 'username',
        width: 231,
        render(_value, record) {
          if (!record) {
            return null
          }
          return (
            <OperatorDisplay
              username={record.username}
              name={record.name}
              workNo={record.sourceUserId}
            />
          )
        },
      },
      {
        key: 'sessionName',
        title: '会话名称',
        dataIndex: 'sessionName',
        width: 200,
        render(value) {
          return value || '-'
        },
      },
      {
        key: 'agentName',
        title: '智能体名称',
        dataIndex: 'agentName',
        width: 200,
        render(value) {
          return value || '-'
        },
      },
      {
        key: 'question',
        title: '用户问题',
        dataIndex: 'question',
        width: 200,
        render(value) {
          return value || '-'
        },
      },
      {
        key: 'risk',
        title: '风险预警',
        dataIndex: 'risk',
        width: 227,
        render(_value, record) {
          if (!record || !Array.isArray(_value) || _value.length === 0) {
            return '-'
          }

          const riskLabelText = _value
            .map((riskValue) => {
              const dictItem = aiSqlRiskDictMap[String(riskValue)]
              return dictItem?.label?.trim() || ''
            })
            .filter((label) => label.length > 0)
            .join('、')

          if (!riskLabelText) {
            return '-'
          }

          return (
            <LineClampTooltip
              className={`inline-flex h-[24px] items-center rounded-[4px] px-2 text-[14px] border border-[#FF7D00] bg-[#FFF7E8] text-[#FF7D00] truncate`} 
            >
              {riskLabelText}
            </LineClampTooltip>
          )
        },
      },
      {
        key: 'resultStatus',
        title: '结果/状态',
        dataIndex: 'resultStatus',
        width: 120,
        render(value) {
          return (
            <div className='flex items-center gap-2 text-[14px]'>
              <span
                className={`size-[8px] rounded-full ${getQueryLogResultStatusDotClassName(
                  value as string
                )}`}
              />
              <span>{getQueryLogResultStatusLabel(value as string)}</span>
            </div>
          )
        },
      },
      {
        key: 'createdTime',
        title: '时间',
        dataIndex: 'createdTime',
        width: 171,
      },
      {
        key: 'liked',
        title: '用户反馈',
        dataIndex: 'liked',
        width: 207,
        render(_value, record) {
          if (!record) {
            return '-'
          }
          return getMathLogFeedbackText(record.liked, record.remark)
        },
      },
      {
        key: 'op',
        title: '操作',
        dataIndex: 'op',
        width: 143,
        fixed: 'right',
        render(_value, record) {
          if (!record) {
            return null
          }
          return (
            <div className='flex items-center gap-2 whitespace-nowrap'>
              <Button
                type='button'
                variant='link'
                className='h-auto p-0 text-primary'
                onClick={() => {
                  if (record.id === undefined) {
                    return
                  }
                  navigate({
                    to: '/math/log/detail',
                    search: {
                      sourceType: MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS.QUERY_LOG,
                      recordId: record.id,
                    },
                  })
                }}
              >
                详情
              </Button>
              <Button
                type='button'
                variant='link'
                className='h-auto p-0 text-primary'
                onClick={() => {
                  setSelectedLogId(record.id)
                  setIsAddBlacklistDialogOpen(true)
                }}
              >
                加入黑名单
              </Button>
            </div>
          )
        },
      },
    ] 
  })

  useEffect(() => {
    if (!init.current) {
      init.current = true
      return
    }

    search({
      space_id: activeSpace?.id ?? 0,
      keyword: filters.keyword || undefined,
      risk: filters.riskWarning === 'ALL' ? undefined : [filters.riskWarning],
      ...getMathLogDateRangeParams(filters.timeRange),
    })
  }, [
    activeSpace?.id,
    filters.keyword,
    filters.riskWarning,
    filters.timeRange,
    search,
  ])

  return (
    <>
      <Table
        loading={loading}
        data={tableRows}
        columns={columns}
        rowKey='id'
        rowSelection
        className='min-w-[1499px]'
        pagination={pagination}
      />
      <AddBlacklistDialog
        open={isAddBlacklistDialogOpen}
        logId={selectedLogId}
        setOpen={setIsAddBlacklistDialogOpen}
        onSuccess={() => {
          void reload()
        }}
      />
    </>
  )
}
