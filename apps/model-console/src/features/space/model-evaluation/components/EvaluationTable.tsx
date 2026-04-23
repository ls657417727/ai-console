import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import {
  modelEvaluationTaskCancelPost,
  modelEvaluationTaskDeletePost,
  modelEvaluationTaskRetryGet,
  modelEvaluationTaskStartByIdPost,
  type ModelEvaluationTaskPageVO,
} from '@/servers'
import StatusCircle from '@gce/ui/custom/status-circle'
import { useNavigate } from '@tanstack/react-router'

const statusTypeMap: Record<number, 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'> = {
  1: 'default',
  2: 'info',
  3: 'primary',
  4: 'warning',
  5: 'success',
  6: 'error',
  7: 'default',
}

const statusActionMap: Record<number, Array<'detail' | 'edit' | 'delete' | 'start' | 'cancel' | 'retry'>> = {
  1: ['edit', 'delete', 'start'],
  2: ['edit', 'delete'],
  3: ['detail', 'cancel'],
  4: ['detail'],
  5: ['detail', 'delete'],
  6: ['detail', 'retry', 'edit', 'delete'],
  7: ['detail', 'retry', 'edit', 'delete'],
}

const zhStatusValueMap: Record<string, number> = {
  草稿: 1,
  待开始: 2,
  评测中: 3,
  待人工校验: 4,
  评测完成: 5,
  评测失败: 6,
  已取消: 7,
}

type Props = {
  spaceId: string
  data: ModelEvaluationTaskPageVO[]
  selectedTaskIds: string[]
  onSelectionChange: (taskIds: string[]) => void
  pagination: {
    current: number
    pageSize: number
    total: number
    onChange: (page: number, size: number) => void
  }
  reload: () => Promise<void>
}

const getDisplayValue = (value?: string | null) => {
  if (!value) return '-'
  return value
}

const getScoreDistributionText = (value?: string | null) => {
  if (!value) return '-'

  try {
    const distribution = JSON.parse(value) as Record<string, number>
    const summary = Object.entries(distribution)
      .slice(0, 3)
      .map(([label, count]) => `${label}:${count}`)
      .join('；')

    return summary || '-'
  } catch {
    return value
  }
}

export default function EvaluationTable({
  spaceId,
  data,
  selectedTaskIds,
  onSelectionChange,
  pagination,
  reload,
}: Props) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { confirm } = useConfirm()
  const { message } = useToast()

  // 状态文本 Map — 需在组件内构建以响应语言切换
  const statusTextMap = useMemo<Record<number, string>>(() => ({
    1: t('page.space.modelEvaluation.status.draft'),
    2: t('page.space.modelEvaluation.status.pending'),
    3: t('page.space.modelEvaluation.status.running'),
    4: t('page.space.modelEvaluation.status.awaitingManual'),
    5: t('page.space.modelEvaluation.status.completed'),
    6: t('page.space.modelEvaluation.status.failed'),
    7: t('page.space.modelEvaluation.status.canceled'),
  }), [t])

  const statusValueMap = useMemo<Record<string, number>>(() => {
    const localeMap = Object.fromEntries(
      Object.entries(statusTextMap).map(([key, value]) => [value, Number(key)])
    )

    return {
      ...zhStatusValueMap,
      ...localeMap,
    }
  }, [statusTextMap])

  const getTaskStatusValue = (record?: ModelEvaluationTaskPageVO) => {
    const rawStatus = String(record?.taskStatus || '').trim()
    const rawValue = Number(rawStatus)
    if (!Number.isNaN(rawValue) && rawValue > 0) {
      return rawValue
    }

    return statusValueMap[rawStatus] || 1
  }

  const handleDelete = (taskId: string) => {
    confirm({
      title: t('page.space.modelEvaluation.action.tip'),
      desc: t('page.space.modelEvaluation.action.confirmDelete'),
      destructive: true,
      async onOk() {
        const { error } = await modelEvaluationTaskDeletePost({ taskIds: [taskId], spaceId })
        if (error) return
        message({ variant: 'success', description: t('page.space.modelEvaluation.action.deleteSuccess') })
        await reload()
      },
    })
  }

  const handleCancel = (taskId: string) => {
    confirm({
      title: t('page.space.modelEvaluation.action.tip'),
      desc: t('page.space.modelEvaluation.action.confirmCancel'),
      async onOk() {
        const { error } = await modelEvaluationTaskCancelPost({ taskId, spaceId })
        if (error) return
        message({ variant: 'success', description: t('page.space.modelEvaluation.action.cancelSuccess') })
        await reload()
      },
    })
  }

  const handleRetry = (taskId: string) => {
    confirm({
      title: t('page.space.modelEvaluation.action.tip'),
      desc: t('page.space.modelEvaluation.action.confirmRetry'),
      async onOk() {
        const { error } = await modelEvaluationTaskRetryGet({ taskId, spaceId })
        if (error) return
        message({ variant: 'success', description: t('page.space.modelEvaluation.action.retrySuccess') })
        await reload()
      },
    })
  }

  const handleStart = (taskId: string) => {
    confirm({
      title: t('page.space.modelEvaluation.action.tip'),
      desc: t('page.space.modelEvaluation.action.confirmStart'),
      async onOk() {
        const { error } = await modelEvaluationTaskStartByIdPost(taskId, { spaceId })
        if (error) return
        message({ variant: 'success', description: t('page.space.modelEvaluation.action.startSuccess') })
        await reload()
      },
    })
  }

  const columns: TableColumn<ModelEvaluationTaskPageVO>[] = [
    {
      key: 'taskName',
      title: t('page.space.modelEvaluation.table.taskName'),
      dataIndex: 'taskName',
      width: 220,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'modelName',
      title: t('page.space.modelEvaluation.table.evalModel'),
      dataIndex: 'modelName',
      width: 180,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'datasetName',
      title: t('page.space.modelEvaluation.table.evalDataset'),
      dataIndex: 'datasetName',
      width: 180,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'standardName',
      title: t('page.space.modelEvaluation.table.evalStandard'),
      dataIndex: 'standardName',
      width: 180,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'taskStatus',
      title: t('page.space.modelEvaluation.table.taskStatus'),
      dataIndex: 'taskStatus',
      width: 160,
      render: (_value, record) => {
        const statusValue = getTaskStatusValue(record)
        return (
          <StatusCircle type={statusTypeMap[statusValue] || 'default'}>
            {statusTextMap[statusValue] || record?.taskStatus || '-'}
          </StatusCircle>
        )
      },
    },
    {
      key: 'correctRatio',
      title: t('page.space.modelEvaluation.table.correctRatio'),
      dataIndex: 'correctRatio',
      width: 120,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'avgScore',
      title: t('page.space.modelEvaluation.table.avgScore'),
      dataIndex: 'avgScore',
      width: 120,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'avgDelay',
      title: t('page.space.modelEvaluation.table.avgDelay'),
      dataIndex: 'avgDelay',
      width: 120,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'countCost',
      title: t('page.space.modelEvaluation.table.countCost'),
      dataIndex: 'countCost',
      width: 120,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'scoreDistribution',
      title: t('page.space.modelEvaluation.table.scoreDistribution'),
      dataIndex: 'scoreDistribution',
      width: 220,
      render: (value) => getScoreDistributionText(value),
    },
    {
      key: 'reportFileId',
      title: t('page.space.modelEvaluation.table.reportFileId'),
      dataIndex: 'reportFileId',
      width: 180,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'updateTime',
      title: t('page.space.modelEvaluation.table.updateTime'),
      dataIndex: 'updateTime',
      width: 180,
      render: (value) => getDisplayValue(value),
    },
    {
      key: 'op',
      title: t('page.space.modelEvaluation.table.operations'),
      dataIndex: 'op',
      width: 120,
      fixed: 'right',
      render: (_value, record) => {
        const taskId = record?.id || ''
        const statusValue = getTaskStatusValue(record)
        const actionList = statusActionMap[statusValue] || ['detail']
        const primaryAction = actionList[0]

        const renderList = [
          {
            label: t('page.space.modelEvaluation.action.detail'),
            isShow: actionList.includes('detail'),
            className: primaryAction === 'detail' ? '!pl-0' : undefined,
            onClick: () => {
              navigate({
                to: '/space/model-evaluation/details',
                search: { taskId },
              })
            },
          },
          {
            label: t('page.space.modelEvaluation.action.retry'),
            isShow: actionList.includes('retry'),
            className: primaryAction === 'retry' ? '!pl-0' : undefined,
            onClick: () => {
              handleRetry(taskId)
            },
          },
          {
            label: t('page.space.modelEvaluation.action.edit'),
            isShow: actionList.includes('edit'),
            className: primaryAction === 'edit' ? '!pl-0' : undefined,
            onClick: () => {
              navigate({
                to: '/space/model-evaluation/create',
                search: { taskId },
              })
            },
          },
          {
            label: t('page.space.modelEvaluation.action.start'),
            isShow: actionList.includes('start'),
            className: primaryAction === 'start' ? '!pl-0' : undefined,
            onClick: () => {
              handleStart(taskId)
            },
          },
          {
            label: t('page.space.modelEvaluation.action.cancel'),
            isShow: actionList.includes('cancel'),
            className: primaryAction === 'cancel' ? '!pl-0' : undefined,
            onClick: () => {
              handleCancel(taskId)
            },
          },
          {
            label: t('page.space.modelEvaluation.action.delete'),
            isShow: actionList.includes('delete'),
            className: primaryAction === 'delete' ? '!pl-0' : undefined,
            onClick: () => {
              handleDelete(taskId)
            },
          },
        ]

        return (
          <div className="flex min-h-8 items-center whitespace-nowrap">
            <TableOpButtonGroup renderList={renderList} />
          </div>
        )
      },
    },
  ]

  return (
    <Table
      data={data}
      columns={columns}
      rowKey="id"
      pagination={pagination}
      rowSelection={{
        selectKeys: selectedTaskIds,
        onRowSelectionChange: (rows) => {
          onSelectionChange(rows.map((row) => row.id || '').filter(Boolean))
        },
      }}
    />
  )
}
