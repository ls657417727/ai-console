import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  fineTuningTaskCancelPost,
  fineTuningTaskDeletePost,
  fineTuningTaskPageGet,
  fineTuningTaskStartPost,
} from '@/servers'
import { Button } from '@gce/ui'
import StatusCircle from '@gce/ui/custom/status-circle'
import Tag from '@gce/ui/custom/tag'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useDict } from '@/hooks/use-dict'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import Table from '@/components/table'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import {
  FINE_TUNING_TASK_STATUS_FALLBACK_LABEL_MAP,
  FINE_TUNING_TASK_STATUS_LIST_CAN_CANCEL,
  FINE_TUNING_TASK_STATUS_LIST_CAN_START,
  FINE_TUNING_TASK_STATUS_TAG_TYPE_MAP,
  FINE_TUNING_TASK_TRAINING_METHOD_TAG_TYPE_MAP,
  FineTuningTaskDetailTabEnum,
  FineTuningTaskStatusEnum,
  FineTuningTaskTrainingTypeEnum,
} from './enums'
import type {
  DictLabelMap,
  FineTuningTaskDetailTabValue,
  FineTuningTaskListItem,
  FineTuningTaskListSearchParams,
} from './type'

/**
 * 模型微调页面入口，根据空间上下文决定是否展示内容。
 */
function ModelFineTuningPage() {
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }

  return <ModelFineTuningTaskList spaceId={spaceId}></ModelFineTuningTaskList>
}

type ModelFineTuningTaskListProps = {
  spaceId: string
}

/**
 * 模型微调任务列表，负责查询、展示和任务状态操作。
 */
function ModelFineTuningTaskList({ spaceId }: ModelFineTuningTaskListProps) {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const navigate = useNavigate()
  const firstLoad = useRef(true)
  const pollingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [batchDeleteMode, setBatchDeleteMode] = useState(false)
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])
  const { dataMap: fineTuningTaskStatusDataMap } = useDict(
    'fine_tuning_task_status'
  )
  const { dataMap: trainingMethodSftDataMap } = useDict(
    'fine_tuning_task_training_method_sft'
  )
  const { dataMap: trainingMethodRlDataMap } = useDict(
    'fine_tuning_task_training_method_rl'
  )
  const { dataMap: trainingMethodPostPretrainDataMap } = useDict(
    'fine_tuning_task_training_method_postpretrain'
  )

  const trainingMethodMapByTrainingType: Record<
    number,
    DictLabelMap | undefined
  > = {
    [FineTuningTaskTrainingTypeEnum.PostPretrain]:
      trainingMethodPostPretrainDataMap,
    [FineTuningTaskTrainingTypeEnum.Sft]: trainingMethodSftDataMap,
    [FineTuningTaskTrainingTypeEnum.Rl]: trainingMethodRlDataMap,
  }

  const {
    columns,
    data,
    loading,
    pagination,
    reload,
    reset,
    search,
    setSearchParams,
  } =
    useTable({
      pageSize: 10,
      apiParams: {
        spaceId,
        taskName: undefined,
        baseModelId: undefined,
        trainingType: undefined,
        taskTrainingMethod: undefined,
      } as FineTuningTaskListSearchParams,
      apiFn: (params: FineTuningTaskListSearchParams) => {
        return fineTuningTaskPageGet(params)
      },
      columns: [
        {
          key: 'taskName',
          title: t('page.modelFineTuning.columns.taskName'),
          dataIndex: 'taskName',
          width: 220,
        },
        {
          key: 'baseModelName',
          title: t('page.modelFineTuning.columns.baseModel'),
          dataIndex: 'baseModelName',
          width: 220,
        },
        {
          key: 'taskTrainingMethod',
          title: t('page.modelFineTuning.columns.trainingMethod'),
          dataIndex: 'taskTrainingMethod',
          width: 160,
          render: (_value, record) => {
            const label = resolveTrainingMethodLabel(
              record as FineTuningTaskListItem,
              trainingMethodMapByTrainingType
            )
            const trainingTypeValue = Number(
              record?.trainingType
            ) as FineTuningTaskTrainingTypeEnum
            const tagType =
              FINE_TUNING_TASK_TRAINING_METHOD_TAG_TYPE_MAP[
                trainingTypeValue
              ] || 'default'

            return <Tag type={tagType}>{label}</Tag>
          },
        },
        {
          key: 'taskStatus',
          title: t('page.modelFineTuning.columns.taskStatus'),
          dataIndex: 'taskStatus',
          width: 160,
          render: (value) => {
            const taskStatus = Number(value) as FineTuningTaskStatusEnum
            const statusLabel = resolveTaskStatusLabel(
              taskStatus,
              fineTuningTaskStatusDataMap
            )
            const statusCircleType =
              FINE_TUNING_TASK_STATUS_TAG_TYPE_MAP[taskStatus] || 'default'

            return (
              <StatusCircle type={statusCircleType}>{statusLabel}</StatusCircle>
            )
          },
        },
        {
          key: 'outputModelName',
          title: t('page.modelFineTuning.columns.outputModel'),
          dataIndex: 'outputModelName',
          width: 180,
        },
        {
          key: 'updateTime',
          title: t('page.modelFineTuning.columns.updateTime'),
          dataIndex: 'updateTime',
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
              record as FineTuningTaskListItem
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
    TableFormSearchConfig<FineTuningTaskListSearchParams>
  >(
    () => ({
      searchFields: [
        {
          label: t('page.modelFineTuning.columns.taskName'),
          key: 'taskName',
          type: 'input',
          placeholder: t('page.modelFineTuning.search.taskNamePlaceholder'),
        },
      ],
    }),
    [t]
  )

  useEffect(() => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current)
    }
    pollingTimerRef.current = setInterval(() => {
      firstLoad.current = false
      reload()
    }, 5000)
    return () => {
      if (pollingTimerRef.current) {
        clearInterval(pollingTimerRef.current)
        pollingTimerRef.current = null
      }
    }
  }, [reload])

  /**
   * 解析任务训练方法文案，优先走后端字典映射。
   */
  function resolveTrainingMethodLabel(
    task: FineTuningTaskListItem,
    mapByTrainingType: Record<number, DictLabelMap | undefined>
  ) {
    const trainingType = Number(task?.trainingType)
    const taskTrainingMethod = task?.taskTrainingMethod
    if (taskTrainingMethod === undefined || taskTrainingMethod === null) {
      return '-'
    }

    const selectedMap = mapByTrainingType[trainingType]
    if (!selectedMap) {
      return String(taskTrainingMethod)
    }

    return (
      selectedMap[taskTrainingMethod]?.label ||
      selectedMap[String(taskTrainingMethod)]?.label ||
      String(taskTrainingMethod)
    )
  }

  /**
   * 解析任务状态文案，兜底展示后端枚举对应的默认说明。
   */
  function resolveTaskStatusLabel(
    taskStatus: FineTuningTaskStatusEnum,
    statusDataMap: DictLabelMap
  ) {
    const fallbackKey = FINE_TUNING_TASK_STATUS_FALLBACK_LABEL_MAP[taskStatus]
    return (
      statusDataMap[taskStatus]?.label ||
      statusDataMap[String(taskStatus)]?.label ||
      (fallbackKey ? t(fallbackKey) : '-') ||
      '-'
    )
  }

  /**
   * 构建行内操作项，按后端状态枚举控制可执行动作。
   */
  function buildTaskOperationList(task: FineTuningTaskListItem) {
    const taskId = task?.id || ''
    const taskStatus = Number(task?.taskStatus) as FineTuningTaskStatusEnum
    const canStart = FINE_TUNING_TASK_STATUS_LIST_CAN_START.includes(taskStatus)
    const canCancel =
      FINE_TUNING_TASK_STATUS_LIST_CAN_CANCEL.includes(taskStatus)

    if (taskStatus === FineTuningTaskStatusEnum.Running) {
      return [
        {
          label: t('page.modelFineTuning.actions.detail'),
          onClick: () => {
            handleViewTaskDetail(taskId)
          },
        },
        {
          label: t('page.modelFineTuning.actions.viewLog'),
          onClick: () => {
            handleViewTaskDetail(taskId,FineTuningTaskDetailTabEnum.TrainingLog)
          },
        },
        {
          label: t('page.modelFineTuning.actions.cancel'),
          isShow: canCancel,
          onClick: () => {
            handleCancelTask(taskId)
          },
        },
      ]
    }

    if (taskStatus === FineTuningTaskStatusEnum.Completed) {
      return [
        {
          label: t('page.modelFineTuning.actions.detail'),
          onClick: () => {
            handleViewTaskDetail(taskId)
          },
        },
        {
          label: t('page.modelFineTuning.actions.viewLog'),
          onClick: () => {
            handleViewTaskDetail(taskId,FineTuningTaskDetailTabEnum.TrainingLog)
          },
        },
        {
          label: t('common.delete'),
          onClick: () => {
            handleDeleteTask(taskId)
          },
        },
      ]
    }

    if (taskStatus === FineTuningTaskStatusEnum.NotStarted) {
      return [
        {
          label: t('page.modelFineTuning.actions.start'),
          isShow: canStart,
          onClick: () => {
            handleStartTask(taskId)
          },
        },
        {
          label: t('common.edit'),
          onClick: () => {
            handleEditTask(taskId)
          },
        },
        {
          label: t('common.delete'),
          onClick: () => {
            handleDeleteTask(taskId)
          },
        },
      ]
    }

    if (
      taskStatus === FineTuningTaskStatusEnum.Failed ||
      taskStatus === FineTuningTaskStatusEnum.Canceled ||
      taskStatus === FineTuningTaskStatusEnum.TimeoutTerminated
    ) {
      return [
        {
          label: t('page.modelFineTuning.actions.retry'),
          isShow: canStart,
          onClick: () => {
            handleStartTask(taskId)
          },
        },
        {
          label: t('page.modelFineTuning.actions.detail'),
          onClick: () => {
            handleViewTaskDetail(taskId)
          },
        },
        {
          label: t('page.modelFineTuning.actions.viewLog'),
          onClick: () => {
            handleViewTaskDetail(taskId,FineTuningTaskDetailTabEnum.TrainingLog)
          },
        },
        {
          label: t('common.edit'),
          onClick: () => {
            handleEditTask(taskId)
          },
        },
        {
          label: t('common.delete'),
          onClick: () => {
            handleDeleteTask(taskId)
          },
        },
      ]
    }

    return []
  }

  /**
   * 重置检索条件并恢复默认分页。
   */
  function handleResetTasks() {
    setBatchDeleteMode(false)
    setSelectedTaskIds([])
    reset()
  }

  /**
   * 跳转创建任务页。
   */
  function handleCreateTask() {
    navigate({
      to: '/space/model-fine-tuning/create',
    })
  }

  /**
   * 跳转任务编辑页。
   */
  function handleEditTask(taskId: string) {
    if (!taskId) return
    navigate({
      to: '/space/model-fine-tuning/create',
      search: {
        taskId,
      },
    })
  }

  /**
   * 跳转任务日志详情页。
   */
  function handleViewTaskDetail(taskId: string,tab?:FineTuningTaskDetailTabValue) {
    if (!taskId) return
    navigate({
      to: '/space/model-fine-tuning/details',
      search: {
        taskId,
        tab,
      },
    })
  }

  /**
   * 启动任务并刷新列表数据。
   */
  function handleStartTask(taskId: string) {
    if (!taskId) return
    confirm({
      title: t('common.tip'),
      desc: t('page.modelFineTuning.confirm.startTask'),
      async onOk() {
        const { error } = await fineTuningTaskStartPost({
          id: taskId,
          spaceId,
        })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          await reload()
        }
      },
    })
  }

  /**
   * 取消执行中的任务并刷新列表数据。
   */
  function handleCancelTask(taskId: string) {
    if (!taskId) return
    confirm({
      title: t('common.tip'),
      desc: t('page.modelFineTuning.confirm.cancelTask'),
      async onOk() {
        const { error } = await fineTuningTaskCancelPost({
          id: taskId,
          spaceId,
        })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          await reload()
        }
      },
    })
  }

  /**
   * 删除任务并刷新列表数据。
   */
  function handleDeleteTask(taskId: string) {
    if (!taskId) return
    confirm({
      title: t('common.tip'),
      desc: t('page.modelFineTuning.confirm.deleteTask'),
      async onOk() {
        const { error } = await fineTuningTaskDeletePost({
          id: taskId,
          spaceId,
        })
        if (!error) {
          message({
            description: t('common.deleteSuccess'),
            variant: 'success',
          })
          await reload()
        }
      },
    })
  }

  /**
   * 批量删除任务并刷新列表数据。
   */
  function handleBatchDeleteTask(taskIds: string[]) {
    const validTaskIds = taskIds.filter(Boolean)
    if (!validTaskIds.length) {
      message({
        description: t('page.modelFineTuning.batch.selectToDelete'),
        variant: 'error',
      })
      return
    }
    confirm({
      title: t('common.tip'),
      desc: t('page.modelFineTuning.batch.confirmDelete', {
        count: validTaskIds.length,
      }),
      async onOk() {
        confirm({
          title: t('page.modelFineTuning.details.confirm.secondaryTitle'),
          desc: t('page.modelFineTuning.details.confirm.secondaryDeleteDesc'),
          async onOk() {
            const resultList = await Promise.all(
              validTaskIds.map((id) =>
                fineTuningTaskDeletePost({
                  id,
                  spaceId,
                })
              )
            )
            const hasError = resultList.some((result) => result.error)
            if (!hasError) {
              message({
                description: t('common.batchDeleteSuccess'),
                variant: 'success',
              })
              setSelectedTaskIds([])
              setBatchDeleteMode(false)
              await reload()
            }
          },
        })
      },
    })
  }

  /**
   * 切换批量删除模式并在退出时清空多选状态。
   */
  function handleToggleBatchDeleteMode() {
    setBatchDeleteMode((prev) => {
      if (prev) {
        setSelectedTaskIds([])
      }
      return !prev
    })
  }

  /**
   * 批量删除入口，批量模式关闭时仅打开多选开关。
   */
  function handleBatchDeleteEntry() {
    if (!batchDeleteMode) {
      handleToggleBatchDeleteMode()
      return
    }
    handleBatchDeleteTask(selectedTaskIds)
  }

  return (
    <TableLayout
      className='h-full'
      title={t('page.modelFineTuning.title')}
      description={t('page.modelFineTuning.description')}
      tableSearchRender={
        <div className='flex justify-between'>
          <div className='flex items-center gap-2'>
            <Button variant='outline' onClick={handleBatchDeleteEntry}>
              {batchDeleteMode
                ? t('page.modelFineTuning.batch.deleteSelected', {
                    count: selectedTaskIds.length,
                  })
                : t('common.batchDelete')}
            </Button>
            {batchDeleteMode ? (
              <Button variant='outline' onClick={handleToggleBatchDeleteMode}>
                {t('page.modelFineTuning.batch.cancel')}
              </Button>
            ) : null}
            <Button onClick={handleCreateTask}>
              <Plus size={14}></Plus>
              {t('page.modelFineTuning.actions.createTask')}
            </Button>
          </div>
          <SearchForm
            onChange={setSearchParams as any}
            options={searchOptions}
            onSearch={search as any}
            onReset={handleResetTasks as any}
          />
        </div>
      }
    >
      <Table
        loading={loading && firstLoad.current}
        data={data}
        rowSelection={batchDeleteMode}
        rowKey='id'
        pagination={pagination}
        columns={columns}
        onRowSelectionChange={(selectedRows) => {
          if (!batchDeleteMode) return
          setSelectedTaskIds(
            selectedRows.map((item) => item.id || '').filter(Boolean)
          )
        }}
      ></Table>
    </TableLayout>
  )
}

export default ModelFineTuningPage
