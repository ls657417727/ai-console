import { useNavigate } from '@tanstack/react-router'
import {
  distillationTaskCancelPost,
  distillationTaskDeletePost,
  distillationTaskPageGet,
  distillationTaskPublishPost,
  distillationTaskStartPost,
} from '@/servers'
import { Button } from '@gce/ui'
import StatusCircle from '@gce/ui/custom/status-circle'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/hooks/use-confirm'
import { useDict } from '@/hooks/use-dict'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import Table from '@/components/table'
import { TableLayout } from '@/components/table/table-layout'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import {
  distillationStatusCircleMap,
  formatDatasetCount,
} from './constants'
import DistillationTaskSearch from './distillation-task-search'
import type {
  DistillationTaskItem,
  DistillationTaskSearchParams,
} from './types'

type Props = {
  spaceId: string
}

export default function DistillationTaskList({ spaceId }: Props) {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const navigate = useNavigate()
  const { data: taskStatusOptions, dataMap: taskStatusDataMap } = useDict(
    'distillation_task_status'
  )
  const {
    data,
    columns,
    loading,
    pagination,
    reload,
    reset,
    search,
    setSearchParams,
  } = useTable({
    pageSize: 10,
    apiParams: {
      spaceId,
      taskName: undefined,
      teacherModelId: undefined,
      studentModelId: undefined,
      taskStatus: undefined,
    } as DistillationTaskSearchParams,
    apiFn: (params: DistillationTaskSearchParams) => {
      return distillationTaskPageGet(params as any)
    },
    columns: [
      {
        key: 'taskName',
        title: t('page.modelDistillation.fields.taskName'),
        dataIndex: 'taskName',
        minWidth: 220,
      },
      // {
      //   key: 'datasetName',
      //   title: t('page.modelDistillation.fields.datasetSource'),
      //   dataIndex: 'datasetName',
      //   width: 180,
      // },
      {
        key: 'datasetFileBytes',
        title: t('page.modelDistillation.fields.quantity'),
        dataIndex: 'datasetFileBytes',
        width: 100,
        render: (value) => {
          return formatDatasetCount(value as number)
        },
      },
      {
        key: 'taskStatus',
        title: t('page.modelDistillation.fields.taskStatus'),
        dataIndex: 'taskStatus',
        width: 160,
        render: (value) => {
          const statusLabel =
            taskStatusDataMap[value as number]?.label ||
            taskStatusDataMap[String(value)]?.label ||
            '-'

          return (
            <StatusCircle type={distillationStatusCircleMap[value] || 'default'}>
              {statusLabel}
            </StatusCircle>
          )
        },
      },
      {
        key: 'teacherModelName',
        title: t('page.modelDistillation.fields.teacherModel'),
        dataIndex: 'teacherModelName',
        minWidth: 180,
      },
      {
        key: 'studentModelName',
        title: t('page.modelDistillation.fields.studentModel'),
        dataIndex: 'studentModelName',
        minWidth: 180,
      },
      {
        key: 'createTime',
        title: t('page.modelDistillation.fields.updateTime'),
        dataIndex: 'createTime',
        width: 150,
      },
      {
        key: 'op',
        title: t('common.operations'),
        dataIndex: 'op',
        width: 150,
        fixed: 'right',
        render: (value, record) => {
          const _value = String(record?.taskStatus)
          const renderList = [
            {
              label: t('page.modelDistillation.actions.viewLog'),
              isShow: ['3', '2', '4', '5'].includes(
                String(_value || '')
              ),
              onClick: stopRowClick(() => {
                handleViewDetail(record?.id)
              }),
            },
            {
              label: t('page.modelDistillation.actions.stop'),
              isShow: _value === '3',
              onClick: stopRowClick(() => {
                handleCancel(record?.id as string)
              }),
            },
            {
              label: t('page.modelDistillation.actions.publishModel'),
              isShow: _value === '2',
              onClick: stopRowClick(() => {
                handlePublish(record?.id as string)
              }),
            },
            {
              label: t('page.modelDistillation.actions.retry'),
              isShow: _value === '4',
              onClick: stopRowClick(() => {
                handleStart(record?.id as string)
              }),
            },
            {
              label: t('page.modelDistillation.actions.start'),
              isShow: ['1', '5'].includes(String(_value || '')),
              onClick: stopRowClick(() => {
                handleStart(record?.id as string)
              }),
            },
            {
              label: t('common.edit'),
              isShow: ['4', '1', '5'].includes(String(_value || '')),
              onClick: stopRowClick(() => {
                handleEdit(record?.id)
              }),
            },
            {
              label: t('common.delete'),
              isShow: ['2', '4', '1', '5'].includes(
                String(_value || '')
              ),
              onClick: stopRowClick(() => {
                handleDelete(record?.id as string)
              }),
            },
          ]
          return (
            <TableOpButtonGroup
              count={2}
              renderList={renderList}
            ></TableOpButtonGroup>
          )
        },
      },
    ],
  })

  // 统一处理操作列按钮点击，避免触发行点击进入详情。
  const stopRowClick =
    (callback: () => void) => (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation()
      callback()
    }

  const handleCreate = () => {
    navigate({
      to: '/space/model-distillation/create',
    })
  }

  const handleEdit = (taskId?: string) => {
    if (!taskId) return

    navigate({
      to: '/space/model-distillation/create',
      search: {
        taskId,
      },
    })
  }

  const handleViewDetail = (taskId?: string) => {
    if (!taskId) return

    navigate({
      to: '/space/model-distillation/details',
      search: {
        taskId,
      },
    })
  }

  // 开始和重试共用 start 接口。
  const handleStart = async (id: string) => {
    confirm({
      title: t('common.tip'),
      desc: t('page.modelDistillation.actions.startConfirm'),
      async onOk() {
        const { error } = await distillationTaskStartPost({
          id,
          spaceId,
        })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          reload()
        }
      },
    })
  }

  const handleCancel = async (id: string) => {
    confirm({
      title: t('common.tip'),
      desc: t('page.modelDistillation.actions.stopConfirm'),
      async onOk() {
        const { error } = await distillationTaskCancelPost({
          id,
          spaceId,
        })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          reload()
        }
      },
    })
  }

  const handlePublish = async (
    id: string
  ) => {
    confirm({
      title: t('common.tip'),
      desc: t('page.modelDistillation.actions.publishConfirm'),
      async onOk() {
        const { error } = await distillationTaskPublishPost({
          id,
          spaceId,
        })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          reload()
        }
      },
    })
  }

  const handleDelete = async (id: string) => {
    confirm({
      title: t('common.tip'),
      desc: t('page.modelDistillation.actions.deleteConfirm'),
      async onOk() {
        const { error } = await distillationTaskDeletePost({
          id,
          spaceId,
        })
        if (!error) {
          message({
            description: t('common.deleteSuccess'),
            variant: 'success',
          })
          reload()
        }
      },
    })
  }

  return (
    <TableLayout
      className=''
      title={t('page.modelDistillation.title')}
      description={t('page.modelDistillation.description')}
      tableSearchRender={
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex gap-2 items-center">
            <Button
              onClick={() => {
                handleCreate()
              }}
            >
              <Plus size={14}></Plus>
              {t('page.modelDistillation.actions.createTask')}
            </Button>
          </div>
          <DistillationTaskSearch
            spaceId={spaceId}
            taskStatusOptions={taskStatusOptions}
            onChange={setSearchParams as any}
            onSearch={search as any}
            onReset={reset}
          ></DistillationTaskSearch>
        </div>

      }
    >
      <Table<DistillationTaskItem>
        loading={loading}
        data={data}
        rowSelection={null}
        rowKey='id'
        pagination={pagination}
        columns={columns}
      ></Table>
    </TableLayout>
  )
}
