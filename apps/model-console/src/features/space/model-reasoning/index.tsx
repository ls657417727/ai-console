import { useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  modelInferenceTaskCancelPost,
  modelInferenceTaskDeletePost,
  modelInferenceTaskPageGet,
  modelInferenceTaskStartByIdPost,
} from '@/servers'
import { Button, Tabs, TabsList, TabsTrigger } from '@gce/ui'
import StatusCircle from '@gce/ui/custom/status-circle'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useDict } from '@/hooks/use-dict'
import { useRequest } from '@/hooks/use-request'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import Table from '@/components/table'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import { TASK_MODE_MAP } from './enums'
import type {
  ModelInferenceTaskListItem,
  ModelInferenceTaskListSearchParams,
} from './type'
import {
  buildTaskModeSearchParams,
  buildTaskOperationList,
  getTaskStatusLabel,
  getTaskStatusTagType,
} from './utils'

/**
 * 模型推理任务入口页，负责空间态校验与列表渲染。
 */
const ModelReasoningPage = () => {
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }
  return <ModelReasoningTaskList spaceId={spaceId}></ModelReasoningTaskList>
}

type ModelReasoningTaskListProps = {
  spaceId: string
}

const TASK_MODE_TABS = [
  {
    value: '1',
    label: 'page.modelReasoning.taskMode.quick',
  },
  {
    value: '2',
    label: 'page.modelReasoning.taskMode.offPeak',
  },
] as const

/**
 * 模型推理任务列表页，负责检索、操作与跳转。
 */
function ModelReasoningTaskList({ spaceId }: ModelReasoningTaskListProps) {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const navigate = useNavigate()
  const [taskModeActive, setTaskModeActive] = useState<string>('1')
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])
  const { dataMap: modelInferenceTaskStatusDataMap } = useDict(
    'model_inference_task_status'
  )
  const reloadTaskListRef = useRef<() => Promise<void>>(async () => undefined)
  const { getData: startTaskRequest } = useRequest({
    api: modelInferenceTaskStartByIdPost,
    immediate: false,
  })
  const { getData: cancelTaskRequest } = useRequest({
    api: modelInferenceTaskCancelPost,
    immediate: false,
  })
  const { getData: deleteTaskRequest } = useRequest({
    api: modelInferenceTaskDeletePost,
    immediate: false,
  })

  const {
    columns,
    data,
    loading,
    pagination,
    reload,
    reset,
    search,
    setSearchParams,
    searchParams,
  } = useTable({
    pageSize: 10,
    apiParams: {
      spaceId,
      taskName: undefined,
      taskMode: '1',
    } as ModelInferenceTaskListSearchParams,
    apiFn: (params: ModelInferenceTaskListSearchParams) => {
      return modelInferenceTaskPageGet(params)
    },
    columns: [
      {
        key: 'taskName',
        title: t('page.modelReasoning.columns.taskName'),
        dataIndex: 'taskName',
        width: 220,
      },
      {
        key: 'taskDescription',
        title: t('page.modelReasoning.columns.taskDescription'),
        dataIndex: 'taskDescription',
        width: 220,
      },
      {
        key: 'taskMode',
        title: t('page.modelReasoning.columns.taskMode'),
        dataIndex: 'taskMode',
        width: 160,
        render: (value) => {
          return TASK_MODE_MAP[value]?.label
            ? t(TASK_MODE_MAP[value]?.label)
            : '-'
        },
      },
      {
        key: 'taskStatus',
        title: t('page.modelReasoning.columns.taskStatus'),
        dataIndex: 'taskStatus',
        width: 160,
        render: (value) => {
          const statusLabel = getTaskStatusLabel(
            value,
            modelInferenceTaskStatusDataMap
          )
          const statusCircleType = getTaskStatusTagType(value)

          return (
            <StatusCircle type={statusCircleType}>{statusLabel}</StatusCircle>
          )
        },
      },
      {
        key: 'requestTotalCount',
        title: t('page.modelReasoning.columns.requestTotalCount'),
        dataIndex: 'requestTotalCount',
        width: 120,
      },
      {
        key: 'successCount',
        title: t('page.modelReasoning.columns.successCount'),
        dataIndex: 'successCount',
        width: 120,
      },
      {
        key: 'failCount',
        title: t('page.modelReasoning.columns.failCount'),
        dataIndex: 'failCount',
        width: 120,
      },
      {
        key: 'createTime',
        title: t('page.modelReasoning.columns.createTime'),
        dataIndex: 'createTime',
        width: 180,
      },
      {
        key: 'op',
        title: t('common.operations'),
        dataIndex: 'op',
        width: 220,
        fixed: 'right',
        render: (_value, record) => {
          const renderList = buildTaskOperationList(
            record as ModelInferenceTaskListItem,
            {
              onViewDetail: handleViewTaskDetail,
              onDelete: (taskId) => handleDeleteTask([taskId]),
              onStart: handleStartTask,
              onCancel: handleCancelTask,
              onEdit: handleEditTask,
            }
          )
          return (
            <TableOpButtonGroup
              renderList={renderList}
              count={2}
            ></TableOpButtonGroup>
          )
        },
      },
    ],
  })

  const searchOptions = useMemo<
    TableFormSearchConfig<ModelInferenceTaskListSearchParams>
  >(
    () => ({
      searchFields: [
        {
          label: t('page.modelReasoning.columns.taskName'),
          key: 'taskName',
          type: 'input',
          placeholder: t('page.modelReasoning.search.taskNamePlaceholder'),
        },
      ],
    }),
    [t]
  )

  reloadTaskListRef.current = reload

  /**
   * 重置筛选条件并刷新列表。
   */
  function handleResetTasks() {
    setTaskModeActive('1')
    setSelectedTaskIds([])
    reset()
  }

  /**
   * 切换推理模式并按当前关键词重新检索。
   */
  function handleTaskModeChange(nextTaskMode: string) {
    setTaskModeActive(nextTaskMode)
    setSelectedTaskIds([])
    search(
      buildTaskModeSearchParams(
        nextTaskMode,
        String(searchParams?.taskName || '')
      ) as ModelInferenceTaskListSearchParams
    )
  }

  /**
   * 跳转至任务创建页。
   */
  function handleCreateTask() {
    navigate({
      to: '/space/model-reasoning/create',
    })
  }
  /**
   * 跳转至任务编辑页。
   */
  function handleEditTask(taskId: string) {
    if (!taskId) return
    navigate({
      to: '/space/model-reasoning/create',
      search: {
        taskId,
      },
    })
  }

  /**
   * 跳转至任务详情页。
   */
  function handleViewTaskDetail(taskId: string) {
    if (!taskId) return
    navigate({
      to: '/space/model-reasoning/details',
      search: {
        taskId,
      },
    })
  }

  /**
   * 启动任务并在成功后刷新列表。
   */
  function handleStartTask(taskId: string) {
    if (!taskId) return
    confirm({
      title: t('common.tip'),
      desc: t('page.modelReasoning.confirm.startTask'),
      async onOk() {
        try {
          await startTaskRequest({
            dynamicParams: taskId,
            spaceId,
          } as any)
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          await reloadTaskListRef.current()
        } catch {
          return
        }
      },
    })
  }

  /**
   * 取消任务并在成功后刷新列表。
   */
  function handleCancelTask(taskId: string) {
    if (!taskId) return
    confirm({
      title: t('common.tip'),
      desc: t('page.modelReasoning.confirm.cancelTask'),
      async onOk() {
        try {
          await cancelTaskRequest({
            taskId,
            spaceId,
          })
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          await reloadTaskListRef.current()
        } catch {
          return
        }
      },
    })
  }

  /**
   * 删除任务并在成功后刷新列表。
   */
  function handleDeleteTask(taskIds: string[]) {
    const validTaskIds = taskIds.filter(Boolean)
    if (!validTaskIds.length) {
      message({
        description: t('page.modelReasoning.batch.selectToDelete'),
        variant: 'error',
      })
      return
    }
    const isBatchDelete = validTaskIds.length > 1
    confirm({
      title: t('common.tip'),
      desc: isBatchDelete
        ? t('page.modelReasoning.batch.confirmDelete', {
            count: validTaskIds.length,
          })
        : t('page.modelReasoning.confirm.deleteTask'),
      async onOk() {
        try {
          await deleteTaskRequest({
            taskIds: validTaskIds,
            spaceId,
          })
          message({
            description: isBatchDelete
              ? t('common.batchDeleteSuccess')
              : t('common.deleteSuccess'),
            variant: 'success',
          })
          setSelectedTaskIds([])
          await reloadTaskListRef.current()
        } catch {
          return
        }
      },
    })
  }

  return (
    <TableLayout
      className='h-full'
      title={
        <div className='flex flex-1 items-center gap-6'>
          <p className='font-bold'>{t('page.modelReasoning.title')}</p>
          <Tabs
            value={taskModeActive}
            onValueChange={(value) => {
              handleTaskModeChange(value)
            }}
          >
            <TabsList>
              {TASK_MODE_TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {t(tab.label)}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      }
      tableSearchRender={
        <div className='flex items-center justify-between gap-4'>
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              onClick={() => handleDeleteTask(selectedTaskIds)}
            >
              {t('common.batchDelete')}
            </Button>
            <Button onClick={handleCreateTask}>
              <Plus size={14}></Plus>
              {t('page.modelReasoning.actions.createTask')}
            </Button>
          </div>
          <SearchForm
            key={taskModeActive}
            onChange={setSearchParams as any}
            options={searchOptions}
            onSearch={search as any}
            onReset={handleResetTasks as any}
          />
        </div>
      }
    >
      <Table
        loading={loading}
        data={data}
        rowSelection
        rowKey='id'
        pagination={pagination}
        columns={columns}
        onRowSelectionChange={(selectedRows) => {
          setSelectedTaskIds(
            selectedRows.map((item) => item.id || '').filter(Boolean)
          )
        }}
      ></Table>
    </TableLayout>
  )
}

export default ModelReasoningPage
