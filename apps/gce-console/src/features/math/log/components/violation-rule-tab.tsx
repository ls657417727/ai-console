import { useEffect, useMemo,useRef } from 'react'
import { logsManageRuleListGet, logsManageRuleStatusPost } from '@/servers'
import { Switch } from '@gce/ui'
import { useAuth } from '@/context/auth-provider'
import { useRequest } from '@/hooks/use-request'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { VIOLATION_RULE_STATUS_ENUMS } from '../enums'
import type { ViolationRuleFilterState, ViolationRuleItem } from '../type'
import {
  getViolationRuleEnabledParam,
  getViolationRuleStatusLabel,
  getViolationRuleStatusTextClassName,
  matchesViolationRuleFilters,
} from '../utils'

interface ViolationRuleTabProps {
  filters: ViolationRuleFilterState
}

export function ViolationRuleTab({ filters }: ViolationRuleTabProps) {
  const { activeSpace } = useAuth()
  const { toast } = useToast()
  const { getData: updateRuleStatusRequest } = useRequest({
    api: logsManageRuleStatusPost,
    immediate: false,
  })
  const enabled = getViolationRuleEnabledParam(filters.status)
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
      enabled,
    },
    apiFn: logsManageRuleListGet,
    unInitData: !activeSpace?.id,
    columns: [
      {
        key: 'ruleName',
        title: '规则名称',
        dataIndex: 'ruleName',
        width: 256,
      },
      {
        key: 'remark',
        title: '判断逻辑',
        dataIndex: 'remark',
        width: 679,
        render(_value, record) {
          return record?.remark || '-'
        },
      },
      {
        key: 'enabled',
        title: '状态',
        dataIndex: 'enabled',
        width: 221,
        render(_value, record) {
          const statusValue = record?.enabled
            ? VIOLATION_RULE_STATUS_ENUMS.ENABLED
            : VIOLATION_RULE_STATUS_ENUMS.DISABLED
          const isEnabled = statusValue === VIOLATION_RULE_STATUS_ENUMS.ENABLED
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={isEnabled}
                onCheckedChange={async (checked) => {
                  if (!activeSpace?.id || record?.id === undefined) {
                    return
                  }

                  try {
                    await updateRuleStatusRequest({
                      spaceId: activeSpace.id,
                      id: record.id,
                      enabled: checked,
                    })
                    toast.success('状态更新成功')
                    await reload()
                  } catch {
                    return
                  }
                }}
              />
              <span
                className={`text-[14px] ${getViolationRuleStatusTextClassName(statusValue)}`}
              >
                {getViolationRuleStatusLabel(statusValue)}
              </span>
            </div>
          )
        },
      },
    ],
  })

  const filteredRows = useMemo(() => {
    return tableRows.filter((item) =>
      matchesViolationRuleFilters(item, filters)
    )
  }, [filters, tableRows])

  useEffect(() => {
    if (init.current) return

    init.current = true
    search({
      space_id: activeSpace?.id ?? 0,
      enabled,
    })
  }, [activeSpace?.id, enabled, search])

  return (
    <Table
      loading={loading}
      data={filteredRows}
      columns={columns}
      rowKey='id'
      rowSelection
      className='min-w-[1156px]'
      pagination={pagination}
    />
  )
}
