import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
  type UIEvent,
} from 'react'
import { ScrollArea } from '@radix-ui/react-scroll-area'
import { useSearch } from '@tanstack/react-router'
import {
  feignApiFineTuningDeletePost,
  feignApiFineTuningLogContentGet,
  feignApiFineTuningLogGet,
  feignApiFineTuningMetricsGet,
  feignApiFineTuningRecordsGet,
  feignApiFineTuningDetailGet,
  fineTuningTaskDetailGet,
  type MetricPointResponseSchema,
  type ModelFineTuningTaskDetailResponse,
  type ModelFineTuningTaskMetricsResponse,
  type ModelFineTuningTaskRecordResponse,
  type ModelTaskLogContentResponse,
} from '@/servers'
import { Button, Tabs, TabsList, TabsTrigger } from '@gce/ui'
import StatusCircle from '@gce/ui/custom/status-circle'
import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import outputModelIcon from '@/assets/imgs/tuning/task-details-output-model-icon.png'
import publishStatusIcon from '@/assets/imgs/tuning/task-details-publish-status-icon.png'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useDict } from '@/hooks/use-dict'
import { usePageRequest, useRequest } from '@/hooks/use-request'
import { useToast } from '@/hooks/use-toast'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SubBack from '@/components/sub-back'
import { TableLayout } from '@/components/table/table-layout'
import TaskLogViewer from '@/features/space/model-fine-tuning/components/task-log-viewer'
import { ExecutionRecordCard } from './components/execution-record-card'
import { TrainingMetricsTabContent } from './components/training-metrics-tab-content'
import { TrainingParamFieldCard } from './components/training-param-field-card'
import {
  FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP,
  FINE_TUNING_TASK_DETAIL_TAB_OPTIONS,
  FINE_TUNING_TASK_STATUS_FALLBACK_LABEL_MAP,
  FINE_TUNING_TASK_STATUS_TAG_TYPE_MAP,
  FineTuningTaskDetailTabEnum,
  FineTuningTaskTrainingTypeEnum,
} from './enums'
import type {
  FineTuningTaskDetailParamFieldConfig,
  FineTuningTaskDetailTabValue,
  FineTuningTrainingMetricPoint,
  FineTuningTrainingMetricTableRow,
  FineTuningTaskExecutionRecordItem,
} from './type'

/** 将任意值转换为详情页可展示文本。 */
function getDisplayText(value: unknown) {
  if (value === null || value === undefined || value === '') return '-'
  return String(value)
}

/** 统一收敛参数配置对象，避免对非对象值做属性访问。 */
function normalizeParamConfig(paramConfig?: Record<string, unknown>) {
  if (!paramConfig || typeof paramConfig !== 'object') return {}
  return paramConfig
}

/** 根据参数键读取详情页参数值并做展示级兜底。 */
function getParamDisplayText(
  paramConfig: Record<string, unknown>,
  key: string,
  t: (key: string) => string
) {
  const value = paramConfig[key]
  if (typeof value === 'boolean') {
    return value
      ? t('page.modelFineTuning.details.values.enabled')
      : t('page.modelFineTuning.details.values.disabled')
  }
  return getDisplayText(value)
}

/** 将服务端执行记录结构转换为左侧列表结构。 */
function normalizeExecutionRecordItem(
  record: ModelFineTuningTaskRecordResponse
): FineTuningTaskExecutionRecordItem {
  return {
    id: record.id,
    taskId: record.taskId,
    title: getDisplayText(record.outputModelName || record.taskId),
    time: getDisplayText(record.executeCreateTime || record.logCreateTime),
  }
}

async function getFineTuningExecutionRecords(params: {
  taskId: string
  current?: number
  size?: number
}) {
  const { taskId, current = 1, size = 20 } = params
  const result = await feignApiFineTuningRecordsGet({
    taskId,
    page: current,
    size,
  })

  return {
    ...result,
    data: {
      content: result.data?.records || [],
      page: {
        current,
        size: result.data?.size || size,
        total: result.data?.total || 0,
      },
    },
  }
}

/** 将服务端指标点结构转换为图表结构。 */
function mapMetricPointsToChartData(
  points: MetricPointResponseSchema[] | undefined,
  t: (key: string, options?: Record<string, unknown>) => string
): FineTuningTrainingMetricPoint[] {
  if (!points?.length) return []
  return points.map((point, index) => ({
    label: t('page.modelFineTuning.metrics.chart.stepLabel', {
      step: point.step ?? index + 1,
    }),
    value: Number(point.value ?? 0),
  }))
}

/** 微调任务详情页，展示执行信息、基础信息和训练参数。 */
function ModelFineTuningTaskDetailsPage() {
  const { taskId, tab } = useSearch({
    from: '/_authenticated/space/model-fine-tuning/details',
  })
  const { activeSpace } = useAuth()
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const spaceId = activeSpace?.id ?? ''
  const [activeTab, setActiveTab] = useState<FineTuningTaskDetailTabValue>(
    (tab as FineTuningTaskDetailTabEnum) ??
      FineTuningTaskDetailTabEnum.ExecuteInfo
  )
  const [selectedRecordId, setSelectedRecordId] = useState('')
  const [selectedBatchRecordIds, setSelectedBatchRecordIds] = useState<
    string[]
  >([])

  const { data: taskDetailData, loading: loadingTaskDetail } = useRequest({
    api: fineTuningTaskDetailGet,
    params: useMemo(() => (taskId ? { id: taskId } : undefined), [taskId]),
  })

  const {
    data: executionRecordTableData,
    loading: loadingExecutionRecords,
    pagination: executionRecordPagination,
    getData: getExecutionRecordData,
    getNextPageData,
    resetData: resetExecutionRecordData,
    updateParams: updateExecutionRecordParams,
  } = usePageRequest({
    api: getFineTuningExecutionRecords,
    params: useMemo(() => ({ taskId }), [taskId]),
    append: true,
    current: 1,
    size: 20,
  })

  const executionRecordList = useMemo<FineTuningTaskExecutionRecordItem[]>(
    () =>
      (executionRecordTableData?.content || []).map(
        normalizeExecutionRecordItem
      ),
    [executionRecordTableData?.content]
  )
  const hasMoreExecutionRecords = useMemo(() => {
    if (!executionRecordPagination.total) return false
    return (
      executionRecordPagination.current <
      Math.ceil(
        executionRecordPagination.total / executionRecordPagination.size
      )
    )
  }, [executionRecordPagination])
  const loadingMoreExecutionRecords =
    loadingExecutionRecords && executionRecordList.length > 0

  const {
    data: runtimeTaskDetailData,
    loading: loadingExecutionDetail,
    getData: getExecutionDetailData,
    changeData: changeExecutionDetailData,
  } = useRequest({
    api: feignApiFineTuningDetailGet,
    immediate: false,
  })

  const {
    data: trainingMetricsData,
    loading: loadingTrainingMetrics,
    getData: getTrainingMetricsData,
    changeData: changeTrainingMetricsData,
  } = useRequest({
    api: feignApiFineTuningMetricsGet,
    immediate: false,
  })

  const {
    data: trainingLog,
    loading: loadingTrainingLog,
    getData: getTrainingLogData,
    changeData: changeTrainingLogData,
  } = useRequest({
    api: feignApiFineTuningLogContentGet,
    immediate: false,
  })

  const { getData: deleteExecutionRecords, loading: deletingExecutionRecord } =
    useRequest({
      api: feignApiFineTuningDeletePost,
      immediate: false,
    })

  const { getData: getTrainingLogDownloadData } = useRequest({
    api: feignApiFineTuningLogGet,
    immediate: false,
  })

  const { dataMap: modelTypeDataMap } = useDict('model_type')
  const { dataMap: trainingTypeDataMap } = useDict(
    'fine_tuning_task_training_type'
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
  const { dataMap: trainingWaySftDataMap } = useDict(
    'fine_tuning_task_training_way_sft'
  )
  const { dataMap: trainingWayRlDataMap } = useDict(
    'fine_tuning_task_training_way_rl'
  )

  const selectedExecutionRecord =
    executionRecordList.find((record) => record.id === selectedRecordId) ||
    executionRecordList[0]

  const executeInfoTaskStatusRaw = runtimeTaskDetailData?.status
  const executeInfoTaskStatusValue =
    executeInfoTaskStatusRaw === undefined || executeInfoTaskStatusRaw === null
      ? undefined
      : Number(executeInfoTaskStatusRaw)
  const hasExecuteInfoTaskStatusValue =
    executeInfoTaskStatusRaw !== undefined &&
    executeInfoTaskStatusRaw !== null &&
    !Number.isNaN(executeInfoTaskStatusValue)
  const executeInfoTime = getDisplayText(
    runtimeTaskDetailData?.executeCreateTime ??
      runtimeTaskDetailData?.logCreateTime
  )
  const executeInfoTokenCount = getDisplayText(
    runtimeTaskDetailData?.tokenCount
  )
  const trainingTypeValue = Number(
    taskDetailData?.trainingType ?? FineTuningTaskTrainingTypeEnum.Sft
  ) as FineTuningTaskTrainingTypeEnum

  const taskStatusText = !hasExecuteInfoTaskStatusValue
    ? '-'
    : (() => {
        const fallbackKey =
          FINE_TUNING_TASK_STATUS_FALLBACK_LABEL_MAP[
            executeInfoTaskStatusValue as number
          ]
        return fallbackKey ? t(fallbackKey) : '-'
      })()
  const taskStatusType = !hasExecuteInfoTaskStatusValue
    ? 'default'
    : FINE_TUNING_TASK_STATUS_TAG_TYPE_MAP[
        executeInfoTaskStatusValue as number
      ] || 'default'

  const trainingMethodLabel = useMemo(() => {
    const methodValue = taskDetailData?.taskTrainingMethod
    if (methodValue === undefined || methodValue === null) return '-'
    const mapByTrainingType = {
      [FineTuningTaskTrainingTypeEnum.PostPretrain]:
        trainingMethodPostPretrainDataMap,
      [FineTuningTaskTrainingTypeEnum.Sft]: trainingMethodSftDataMap,
      [FineTuningTaskTrainingTypeEnum.Rl]: trainingMethodRlDataMap,
    } as const
    const selectedMap = mapByTrainingType[trainingTypeValue]
    return (
      selectedMap?.[methodValue]?.label ||
      selectedMap?.[String(methodValue)]?.label ||
      String(methodValue)
    )
  }, [
    taskDetailData?.taskTrainingMethod,
    trainingMethodPostPretrainDataMap,
    trainingMethodRlDataMap,
    trainingMethodSftDataMap,
    trainingTypeValue,
  ])

  const trainingWayLabel = useMemo(() => {
    const trainingWayValue = taskDetailData?.taskTrainingWay
    if (trainingWayValue === undefined || trainingWayValue === null) return '-'
    if (trainingTypeValue === FineTuningTaskTrainingTypeEnum.Sft) {
      return (
        trainingWaySftDataMap[trainingWayValue]?.label ||
        trainingWaySftDataMap[String(trainingWayValue)]?.label ||
        String(trainingWayValue)
      )
    }
    if (trainingTypeValue === FineTuningTaskTrainingTypeEnum.Rl) {
      return (
        trainingWayRlDataMap[trainingWayValue]?.label ||
        trainingWayRlDataMap[String(trainingWayValue)]?.label ||
        String(trainingWayValue)
      )
    }
    return '-'
  }, [
    taskDetailData?.taskTrainingWay,
    trainingTypeValue,
    trainingWayRlDataMap,
    trainingWaySftDataMap,
  ])

  const trainingParamConfig = normalizeParamConfig(
    (taskDetailData?.paramConfig || {}) as Record<string, unknown> | undefined
  )

  const trainingParamFieldRows = useMemo(() => {
    const fieldList =
      FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP[trainingTypeValue] ||
      FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP[
        FineTuningTaskTrainingTypeEnum.Sft
      ] ||
      []
    const rows: FineTuningTaskDetailParamFieldConfig[][] = []
    for (let index = 0; index < fieldList.length; index += 2) {
      rows.push(fieldList.slice(index, index + 2))
    }
    return rows
  }, [trainingTypeValue])

  const trainingLossChartData = useMemo(
    () => mapMetricPointsToChartData(trainingMetricsData?.charts?.trainLoss, t),
    [trainingMetricsData?.charts?.trainLoss, t]
  )
  const validationLossChartData = useMemo(
    () => mapMetricPointsToChartData(trainingMetricsData?.charts?.valLoss, t),
    [trainingMetricsData?.charts?.valLoss, t]
  )
  const validationAccChartData = useMemo(
    () => mapMetricPointsToChartData(trainingMetricsData?.charts?.valAcc, t),
    [trainingMetricsData?.charts?.valAcc, t]
  )
  const trainingMetricTableRows = useMemo<FineTuningTrainingMetricTableRow[]>(
    () =>
      (trainingMetricsData?.table || []).map((row) => ({
        epoch: getDisplayText(row.epoch),
        step: getDisplayText(row.step),
        trainLoss: getDisplayText(row.trainLoss),
        valLoss: getDisplayText(row.valLoss),
        trainAcc: getDisplayText(row.trainAcc),
        valAcc: getDisplayText(row.valAcc),
        learningRate: getDisplayText(row.learningRate),
      })),
    [trainingMetricsData?.table]
  )

  const pageLoading =
    loadingTaskDetail ||
    loadingExecutionDetail ||
    (loadingExecutionRecords && executionRecordList.length === 0)

  /** 刷新训练指标。 */
  function handleRefreshTrainingMetrics() {
    if (!selectedRecordId) return
    void getTrainingMetricsData({
      id: selectedRecordId,
    })
  }

  /** 切换执行记录勾选状态（用于批量删除）。 */
  function handleToggleBatchRecord(recordId: string) {
    setSelectedBatchRecordIds((prev) => {
      if (prev.includes(recordId)) {
        return prev.filter((id) => id !== recordId)
      }
      return [...prev, recordId]
    })
  }

  /** 选中执行记录，展示右侧详情。 */
  function handleSelectRecord(recordId: string) {
    setSelectedRecordId(recordId)
  }

  function handleExecutionRecordListScroll(event: UIEvent<HTMLDivElement>) {
    if (!hasMoreExecutionRecords || loadingExecutionRecords) {
      return
    }

    const target = event.currentTarget
    const distanceToBottom =
      target.scrollHeight - (target.scrollTop + target.clientHeight)

    if (distanceToBottom <= 24) {
      void getNextPageData()
    }
  }

  /** 批量删除执行记录，执行双重确认后再调用删除接口。 */
  function handleBatchDeleteExecutionRecord() {
    const validRecordIds = selectedBatchRecordIds.filter(Boolean)
    if (!validRecordIds.length) {
      message({
        description: t(
          'page.modelFineTuning.details.messages.selectRecordsToDelete'
        ),
        variant: 'error',
      })
      return
    }
    confirm({
      title: t('common.tip'),
      desc: t('page.modelFineTuning.details.confirm.deleteSelectedRecords', {
        count: validRecordIds.length,
      }),
      async onOk() {
        try {
          await deleteExecutionRecords({
            ids: validRecordIds,
          })
          message({
            description: t('common.deleteSuccess'),
            variant: 'success',
          })
          setSelectedBatchRecordIds([])
          resetExecutionRecordData()
          updateExecutionRecordParams({ taskId } as any)
          const result = await getExecutionRecordData(
            {
              taskId,
            },
            { reset: true }
          )
          const refreshedRecordList = (result.data?.content || []).map(
            normalizeExecutionRecordItem
          )
          setSelectedRecordId(
            refreshedRecordList.find((record) => record.id === selectedRecordId)
              ?.id ||
              refreshedRecordList[0]?.id ||
              ''
          )
        } catch {
          return
        }
      },
    })
  }

  /** 生成训练日志下载请求。 */
  const downloadTrainingLogRequest = async () => {
    if (!trainingLog?.id) return undefined
    const { data } = await getTrainingLogDownloadData(
      {
        id: trainingLog.id,
      },
      { responseType: 'blob' }
    )
    return data
  }

  useEffect(() => {
    if (!taskId) return
    setSelectedRecordId('')
    setSelectedBatchRecordIds([])
    resetExecutionRecordData()
    updateExecutionRecordParams({ taskId } as any)
  }, [
    resetExecutionRecordData,
    taskId,
    updateExecutionRecordParams,
  ])

  useEffect(() => {
    if (!executionRecordList.length) {
      setSelectedRecordId('')
      setSelectedBatchRecordIds([])
      changeExecutionDetailData(undefined as never)
      changeTrainingMetricsData(undefined as never)
      changeTrainingLogData(undefined as never)
      return
    }
    const hasSelectedRecord = executionRecordList.some(
      (record) => record.id === selectedRecordId
    )
    if (hasSelectedRecord) return
    setSelectedRecordId(executionRecordList[0].id)
  }, [executionRecordList, selectedRecordId])

  useEffect(() => {
    if (!selectedBatchRecordIds.length) return
    const recordIdSet = new Set(executionRecordList.map((record) => record.id))
    setSelectedBatchRecordIds((prev) =>
      prev.filter((recordId) => recordIdSet.has(recordId))
    )
  }, [executionRecordList, selectedBatchRecordIds.length])

  useEffect(() => {
    if (!selectedRecordId) return
    void getExecutionDetailData({
      id: selectedRecordId,
      taskId,
    })
  }, [selectedRecordId, taskId])

  useEffect(() => {
    if (!selectedRecordId) return
    if (activeTab === FineTuningTaskDetailTabEnum.TrainingMetrics) {
      void getTrainingMetricsData({
        id: selectedRecordId,
      })
    }
    if (activeTab === FineTuningTaskDetailTabEnum.TrainingLog) {
      void getTrainingLogData({
        id: selectedRecordId,
      })
    }
  }, [activeTab, selectedRecordId])

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }

  return (
    <TableLayout
      title={
        <SubBack
          finalBackPath='/space/model-fine-tuning'
          title={t('page.modelFineTuning.details.pageTitle')}
        ></SubBack>
      }
    >
      <div className='bg-layout flex h-full w-full flex-col overflow-hidden'>
        <Loading loading={pageLoading}></Loading>

        <div className='mx-auto flex h-full min-h-0 w-full max-w-[1220px] flex-col gap-6 p-6'>
          <div className='text-text-primary text-[24px] leading-[1.4] font-medium'>
            {getDisplayText(taskDetailData?.taskName)}
          </div>

          <div className='grid w-full grid-cols-1 gap-4 md:grid-cols-2'>
            <SummaryCard
              label={t('page.modelFineTuning.details.summary.outputModel')}
              value={getDisplayText(taskDetailData?.outputModelName)}
              iconSrc={outputModelIcon}
              iconAlt={t(
                'page.modelFineTuning.details.summary.outputModelIconAlt'
              )}
              iconClassName='bg-[linear-gradient(218.93deg,#ffdba9_5.965%,#ffa77b_50.303%,#e2ab4c_90.843%)]'
              iconOverlayClassName='bg-[rgba(255,209,157,0.5)] shadow-[0_0_5px_0_#f29f6c]'
              iconShadowClassName='shadow-[0_1px_4px_rgba(187,97,14,0.6)]'
            ></SummaryCard>
            <SummaryCard
              label={t('page.modelFineTuning.details.summary.publishStatus')}
              value={taskStatusText}
              iconSrc={publishStatusIcon}
              iconAlt={t(
                'page.modelFineTuning.details.summary.publishStatusIconAlt'
              )}
              iconClassName='bg-[linear-gradient(218.93deg,#a9bbff_5.965%,#7bc8ff_50.303%,#4c7ce2_90.843%)]'
              iconOverlayClassName='bg-[rgba(186,206,255,0.5)] shadow-[0_0_5px_0_#6ca0f2]'
              iconShadowClassName='shadow-[0_1px_4px_rgba(28,85,208,0.6)]'
            ></SummaryCard>
          </div>

          <div className='bg-background border-border flex min-h-0 w-full flex-1 rounded-[8px] border'>
            <div className='bg-layout border-border flex min-h-0 w-[291px] shrink-0 flex-col border-r p-4'>
              <div className='mb-4 flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='bg-primary h-4 w-[3px]'></div>
                  <span className='text-text-primary text-[16px] leading-none font-medium'>
                    {t('page.modelFineTuning.details.executionRecords.title')}
                  </span>
                </div>
                <div className='flex items-center'>
                  <Button
                    variant='outline'
                    className='bg-area text-text-primary h-8 border-none px-4'
                    disabled={
                      !selectedBatchRecordIds.length || deletingExecutionRecord
                    }
                    onClick={handleBatchDeleteExecutionRecord}
                  >
                    <Trash2 className='size-4'></Trash2>
                    {t(
                      'page.modelFineTuning.details.executionRecords.deleteSelected',
                      {
                        count: selectedBatchRecordIds.length,
                      }
                    )}
                  </Button>
                </div>
              </div>

              {executionRecordList && executionRecordList.length > 0 ? (
                <ScrollArea
                  className='min-h-0 flex-1 space-y-2 overflow-y-auto'
                  onScroll={handleExecutionRecordListScroll}
                >
                  {executionRecordList.map((record) => (
                    <ExecutionRecordCard
                      key={record.id}
                      title={record.title}
                      time={record.time}
                      selected={selectedExecutionRecord?.id === record.id}
                      checked={selectedBatchRecordIds.includes(record.id)}
                      onCardClick={() => {
                        handleSelectRecord(record.id)
                      }}
                      onCheckboxClick={() => {
                        handleToggleBatchRecord(record.id)
                      }}
                    ></ExecutionRecordCard>
                  ))}
                  {loadingMoreExecutionRecords ? (
                    <div className='text-text-regular py-2 text-center text-xs'>
                      {t('common.loading')}
                    </div>
                  ) : null}
                </ScrollArea>
              ) : (
                <EmptyComp />
              )}
            </div>

            {executionRecordList && executionRecordList.length > 0 ? (
              <div className='flex min-w-0 flex-1 flex-col p-4'>
                <Tabs
                  value={activeTab}
                  onValueChange={(value) =>
                    setActiveTab(value as FineTuningTaskDetailTabValue)
                  }
                >
                  <TabsList className='h-auto gap-8 bg-transparent p-0 dark:bg-transparent'>
                    {FINE_TUNING_TASK_DETAIL_TAB_OPTIONS.map((tab) => (
                      <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className={cn(
                          'rounded-none border-b-2 border-transparent bg-transparent p-0 pb-1 text-[16px] data-[state=active]:bg-transparent data-[state=active]:shadow-none',
                          'text-text-regular hover:text-text-primary data-[state=active]:text-primary',
                          activeTab === tab.value ? 'border-primary' : ''
                        )}
                      >
                        {t(tab.label)}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>

                <ScrollArea className='mt-6 flex-1 overflow-y-auto pr-2'>
                  {activeTab === FineTuningTaskDetailTabEnum.ExecuteInfo && (
                    <div className='space-y-6'>
                      <DetailSection
                        title={t(
                          'page.modelFineTuning.details.sections.executeInfo'
                        )}
                      >
                        <div className='grid grid-cols-1 gap-4 text-[14px] md:grid-cols-3'>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.time'
                            )}
                            value={executeInfoTime}
                          ></DetailInfoItem>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.tokenCount'
                            )}
                            value={executeInfoTokenCount}
                          ></DetailInfoItem>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.taskStatus'
                            )}
                            value={taskStatusText}
                          ></DetailInfoItem>
                        </div>
                      </DetailSection>

                      <DetailSection
                        title={t(
                          'page.modelFineTuning.details.sections.basicInfo'
                        )}
                      >
                        <div className='grid grid-cols-1 gap-3 text-[14px] md:grid-cols-3'>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.baseModel'
                            )}
                            value={getDisplayText(
                              taskDetailData?.baseModelName
                            )}
                          ></DetailInfoItem>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.trainingType'
                            )}
                            value={
                              trainingTypeDataMap[trainingTypeValue]?.label ||
                              trainingTypeDataMap[String(trainingTypeValue)]
                                ?.label ||
                              String(trainingTypeValue)
                            }
                          ></DetailInfoItem>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.taskTrainingMethod'
                            )}
                            value={trainingMethodLabel}
                          ></DetailInfoItem>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.taskTrainingWay'
                            )}
                            value={trainingWayLabel}
                          ></DetailInfoItem>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.outputModelType'
                            )}
                            value={
                              modelTypeDataMap[
                                taskDetailData?.outputModelType || ''
                              ]?.label ||
                              modelTypeDataMap[
                                String(taskDetailData?.outputModelType || '')
                              ]?.label ||
                              getDisplayText(taskDetailData?.outputModelType)
                            }
                          ></DetailInfoItem>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.outputModel'
                            )}
                            value={getDisplayText(
                              taskDetailData?.outputModelName
                            )}
                          ></DetailInfoItem>
                        </div>
                      </DetailSection>

                      <DetailSection
                        title={t(
                          'page.modelFineTuning.details.sections.trainingData'
                        )}
                      >
                        <div className='grid grid-cols-1 gap-3 text-[14px] md:grid-cols-2'>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.dataset'
                            )}
                            value={getDisplayText(taskDetailData?.datasetName)}
                          ></DetailInfoItem>
                          <DetailInfoItem
                            label={t(
                              'page.modelFineTuning.details.fields.datasetVersion'
                            )}
                            value={getDisplayText(
                              taskDetailData?.datasetVersion
                            )}
                          ></DetailInfoItem>
                        </div>
                      </DetailSection>

                      <DetailSection
                        title={t(
                          'page.modelFineTuning.details.sections.trainingParams'
                        )}
                      >
                        <div className='space-y-4'>
                          {trainingParamFieldRows.map((row, rowIndex) => (
                            <div
                              key={`param-row-${rowIndex}`}
                              className='grid grid-cols-1 gap-6 md:grid-cols-2'
                            >
                              {row.map((field) => (
                                <TrainingParamFieldCard
                                  key={field.key}
                                  config={field}
                                  valueText={getParamDisplayText(
                                    trainingParamConfig,
                                    field.key,
                                    t
                                  )}
                                ></TrainingParamFieldCard>
                              ))}
                            </div>
                          ))}
                        </div>
                      </DetailSection>
                    </div>
                  )}

                  {activeTab === FineTuningTaskDetailTabEnum.TrainingMetrics &&
                    (executionRecordList && executionRecordList.length > 0 ? (
                      <TrainingMetricsTabContent
                        loading={loadingTrainingMetrics}
                        trainingLossChartData={trainingLossChartData}
                        validationLossChartData={validationLossChartData}
                        validationAccChartData={validationAccChartData}
                        trainingMetricTableRows={trainingMetricTableRows}
                        onRefresh={handleRefreshTrainingMetrics}
                      ></TrainingMetricsTabContent>
                    ) : (
                      <EmptyComp />
                    ))}

                  {activeTab === FineTuningTaskDetailTabEnum.TrainingLog && (
                    <TaskLogViewer
                      content={trainingLog?.content}
                      loading={loadingTrainingLog}
                      downloadRequest={downloadTrainingLogRequest}
                      downloadFileName={`fine_tuning_log_${selectedRecordId || 'task'}.log`}
                      downloadDisabled={!selectedRecordId || !trainingLog?.id}
                      emptyTitle={t(
                        'page.modelFineTuning.details.empty.trainingLog'
                      )}
                    ></TaskLogViewer>
                  )}
                </ScrollArea>
              </div>
            ) : (
              <EmptyComp />
            )}
          </div>
        </div>
      </div>
    </TableLayout>
  )
}

/**
 * 顶部信息摘要卡片。
 */
export function SummaryCard({
  label,
  value,
  iconSrc,
  iconAlt,
}: {
  label: string
  value: string
  iconSrc: string
  iconAlt: string
  iconClassName: string
  iconOverlayClassName: string
  iconShadowClassName: string
}) {
  return (
    <div className='bg-background border-border flex items-center justify-between rounded-[6px] border p-4 shadow-sm'>
      <div className='space-y-2'>
        <div className='text-text-primary text-[14px]'>{label}</div>
        <div className='text-text-primary text-[16px] leading-[1.2] font-medium'>
          {value}
        </div>
      </div>
      <img src={iconSrc} alt={iconAlt} className='h-[40px] w-[40px]' />
    </div>
  )
}

function DetailInfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex items-start text-[14px]'>
      <span className='text-text-regular shrink-0'>{label}：</span>
      <span className='text-text-primary truncate'>{value}</span>
    </div>
  )
}

/**
 * 详情区块容器。
 */
export function DetailSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className='space-y-3'>
      <h3 className='text-text-primary text-[16px] font-medium'>{title}</h3>
      {children}
    </section>
  )
}

export default ModelFineTuningTaskDetailsPage
