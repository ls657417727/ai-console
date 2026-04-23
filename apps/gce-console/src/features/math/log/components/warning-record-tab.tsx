import { useEffect, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '@gce/ui'
import Table from '@/components/table'
import { useAuth } from '@/context/auth-provider'
import { useTable } from '@/hooks/use-table'
import { logsManageRiskListGet } from '@/servers'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'
import { AddBlacklistDialog } from './add-blacklist-dialog'
import {
  MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS,
} from '../enums'
import type { WarningRecordFilterState } from '../type'
import {
  getMathLogDateRangeParams,
  getMathLogDisplayTime,
  getMathLogFeedbackText,
  getWarningRecordResultStatusLabel,
  getWarningRecordResultStatusTextClassName,
} from '../utils'
import { OperatorDisplay } from './operator-display'

interface WarningRecordTabProps {
  filters: WarningRecordFilterState
}

export function WarningRecordTab({ filters }: WarningRecordTabProps) {
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const [selectedLogId, setSelectedLogId] = useState<number>()
  const [isAddBlacklistDialogOpen, setIsAddBlacklistDialogOpen] = useState(false)
  const [riskLabelMap, setRiskLabelMap] = useState<Record<string, string>>({})
  const init = useRef(false)

  const { data: tableRows, loading, pagination, columns, search, reload } = useTable({
    apiParams: {
      space_id: activeSpace?.id ?? 0,
      keyword: filters.keyword || undefined,
      agent_name: filters.agentName || undefined,
      risk: filters.riskWarning === 'ALL' ? undefined : [filters.riskWarning],
      ...getMathLogDateRangeParams(filters.timeRange),
    },
    apiFn: async (params: Parameters<typeof logsManageRiskListGet>[0]) => {
      const response = await logsManageRiskListGet(params)
      if (response.error || !response.data || typeof response.data !== 'object') {
        setRiskLabelMap({})
        return response
      }

      const riskDict = Reflect.get(
        response.data as unknown as Record<string, unknown>,
        'riskDict'
      )
      if (!riskDict || typeof riskDict !== 'object') {
        setRiskLabelMap({})
        return response
      }

      const nextRiskLabelMap = Object.entries(
        riskDict as Record<string, unknown>
      ).reduce(
        (accumulator, [riskCode, riskDictItem]) => {
          if (typeof riskDictItem === 'string') {
            const riskLabel = riskDictItem.trim()
            if (riskLabel) {
              accumulator[riskCode] = riskLabel
            }
            return accumulator
          }

          if (riskDictItem && typeof riskDictItem === 'object') {
            const riskLabel =
              (Reflect.get(riskDictItem as Record<string, unknown>, 'label') as
                | string
                | undefined)
                ?.trim() ||
              (Reflect.get(riskDictItem as Record<string, unknown>, 'name') as
                | string
                | undefined)
                ?.trim() ||
              (Reflect.get(riskDictItem as Record<string, unknown>, 'value') as
                | string
                | undefined)
                ?.trim() ||
              ''
            if (riskLabel) {
              accumulator[riskCode] = riskLabel
            }
          }
          return accumulator
        },
        {} as Record<string, string>
      )
      setRiskLabelMap(nextRiskLabelMap)
      return response
    },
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
        key: 'risk',
        title: '风险预警',
        dataIndex: 'risk',
        width: 227,
        render(value) {
          if (!Array.isArray(value) || value.length === 0) {
            return '-'
          }

          const riskLabelText = value
            .map((riskCode) => riskLabelMap[String(riskCode).trim()] || '')
            .filter((riskLabel) => riskLabel.length > 0)
            .join('、')

          if (!riskLabelText) {
            return '-'
          }

          return (
            <LineClampTooltip className='inline-flex h-[24px] items-center truncate rounded-[4px] border border-[#FF7D00] bg-[#FFF7E8] px-2 text-[14px] text-[#FF7D00]'>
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
            <span className={`text-[14px] ${getWarningRecordResultStatusTextClassName(value as string)}`}>
              {getWarningRecordResultStatusLabel(value as string)}
            </span>
          )
        },
      },
      {
        key: 'createdTime',
        title: '时间',
        dataIndex: 'createdTime',
        width: 171,
        render(_value, record) {
          if (!record) {
            return '-'
          }
          return getMathLogDisplayTime(record.createdTime)
        },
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
                className='h-auto p-0 text-[#165DFF]'
                onClick={() => {
                  if (record.id === undefined) {
                    return
                  }
                  navigate({
                    to: '/math/log/detail',
                    search: {
                      sourceType: MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS.WARNING_RECORD,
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
                className='h-auto p-0 text-[#165DFF]'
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
      agent_name: filters.agentName || undefined,
      risk: filters.riskWarning === 'ALL' ? undefined : [filters.riskWarning],
      ...getMathLogDateRangeParams(filters.timeRange),
    })
  }, [
    activeSpace?.id,
    filters.agentName,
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
