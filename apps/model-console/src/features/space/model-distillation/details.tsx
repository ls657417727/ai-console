import {
  type ReactNode,
  type UIEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  distillationTaskDetailGet,
  feignApiDistillationDeletePost,
  feignApiDistillationRecordsGet,
  feignApiDistillationMetricsGet,
  type DistillationTaskDetailVO,
  type ModelDistillationTaskMetricsResponse,
  type ModelDistillationTaskRecordResponse,
  feignApiDistillationDetailGet,
  type ModelDistillationTaskDetailResponse,
  feignApiDistillationLogContentGet,
  type ModelTaskLogContentResponse,
} from '@/servers'
import { Button, Checkbox, Tabs, TabsList, TabsTrigger } from '@gce/ui'
import StatusCircle from '@gce/ui/custom/status-circle'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useDict } from '@/hooks/use-dict'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SubBack from '@/components/sub-back'
import type { TableColumn } from '@/components/table/type'
import {
  distillationStatusCircleMap,
  teacherValidationLabelMap,
} from './components/constants'
import { ViewLayout } from '@/components/layout/view-layout'
import ProduceModelPng from '@/assets/imgs/my-model/model-details-type.png'
import PublishStatusPng from '@/assets/imgs/my-model/upload-step.png'
import SectionTitle from '@gce/ui/custom/section-title'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'
import StatisticssPng from '@/assets/imgs/statistics.png'
import { loraAlphaOptions, loraRankOptions, loraTargetModuleOptions, precisionOptions } from './components/constants'
import Loading from '@/components/common/loading'
import SvgIcon from '@/components/common/svg-icon'
import DistillationDetailInfoTab from './components/distillation-detail-info-tab'
import DistillationDetailMetricTab from './components/distillation-detail-metric-tab'
import DistillationDetailLogTab from './components/distillation-detail-log-tab'
import {
  dedupeRecordList,
  formatMetricSeries,
  formatMetricValue,
  formatTimeText,
  formatTokenCount,
  resolveNextSelectedRecordId,
  toDisplayValue,
  type MetricChartDataItem,
} from './utils'
type DetailTabValue = 'info' | 'metric' | 'log'

type DetailSummaryCardProps = {
  label: string
  value: string
  statusType?: 'success' | 'error'
  clickable?: boolean
  icon?: ReactNode
  onClick?: () => void
}

type MetricTableRow = NonNullable<
  ModelDistillationTaskMetricsResponse['table']
>[number]

export default function ModelDistillationDetailsPage() {
  const { taskId, tab } = useSearch({
    from: '/_authenticated/space/model-distillation/details',
  })
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const { dataMap: taskStatusDataMap } = useDict('distillation_task_status')
  const { dataMap: strategyTypeDataMap } = useDict(
    'distillation_task_strategy_type'
  )
  const spaceId = activeSpace?.id ?? ''
  const [activeTab, setActiveTab] = useState<DetailTabValue>(tab || 'info')
  const [loading, setLoading] = useState(false)
  const [detail, setDetail] = useState<DistillationTaskDetailVO>()
  const [recordList, setRecordList] = useState<ModelDistillationTaskRecordResponse[]>([])
  const [selectedRecordId, setSelectedRecordId] = useState('')
  const [selectedRecord, setSelectedRecord] = useState<ModelDistillationTaskDetailResponse>()
  const [checkedRecordIds, setCheckedRecordIds] = useState<string[]>([])
  const [metrics, setMetrics] = useState<ModelDistillationTaskMetricsResponse>()
  const [trainLog, setTrainLog] = useState<ModelTaskLogContentResponse>()
  const [recordsPage, setRecordsPage] = useState(1)
  const [recordsSize] = useState(20)
  const [recordsTotal, setRecordsTotal] = useState(0)
  const [recordsHasMore, setRecordsHasMore] = useState(false)
  const [loadingMoreRecords, setLoadingMoreRecords] = useState(false)
  const recordListScrollRef = useRef<HTMLDivElement | null>(null)
  const detailTexts = {
    tabs: {
      info: t('page.modelDistillation.tabs.info'),
      metric: t('page.modelDistillation.tabs.metric'),
      log: t('page.modelDistillation.tabs.log'),
    },
    summary: {
      outputModel: t('page.modelDistillation.details.summary.outputModel'),
      publishStatus: t('page.modelDistillation.details.summary.publishStatus'),
      published: t('page.modelDistillation.details.summary.published'),
      unpublished: t('page.modelDistillation.details.summary.unpublished'),
    },
    sections: {
      createTime: t('page.modelDistillation.details.sections.createTime'),
      executionRecords: t('page.modelDistillation.details.sections.executionRecords'),
      basicInfo: t('page.modelDistillation.details.sections.basicInfo'),
      trainingData: t('page.modelDistillation.details.sections.trainingData'),
      trainingParameters: t('page.modelDistillation.details.sections.trainingParameters'),
      executionTime: t('page.modelDistillation.details.sections.executionTime'),
      logCreateTime: t('page.modelDistillation.details.sections.logCreateTime'),
      tokenCount: t('page.modelDistillation.details.sections.tokenCount'),
      datasetVersion: t('page.modelDistillation.details.sections.datasetVersion'),
    },
    metrics: {
      empty: t('page.modelDistillation.details.metrics.empty'),
      cards: {
        trainingLoss: t('page.modelDistillation.details.metrics.cards.trainingLoss'),
        validationLoss: t('page.modelDistillation.details.metrics.cards.validationLoss'),
        validationAccuracy: t('page.modelDistillation.details.metrics.cards.validationAccuracy'),
      },
      table: {
        epoch: t('page.modelDistillation.details.metrics.table.epoch'),
        step: t('page.modelDistillation.details.metrics.table.step'),
        trainLoss: t('page.modelDistillation.details.metrics.table.trainLoss'),
        valLoss: t('page.modelDistillation.details.metrics.table.valLoss'),
        learningRate: t('page.modelDistillation.details.metrics.table.learningRate'),
      },
    },
    logs: {
      title: t('page.modelDistillation.details.logs.title'),
      detailTitle: t('page.modelDistillation.details.logs.detailTitle'),
      empty: t('page.modelDistillation.details.logs.empty'),
    },
  }

  const deleteTexts = {
    selectRequired: t('page.modelDistillation.details.delete.selectRequired'),
    confirm: t('page.modelDistillation.details.delete.confirm'),
  }

  const { data: strategyTypeOptions, dataMap: strategyFallbackLabelMap } = useDict('distillation_task_strategy_type')
  const strategyOptions = useMemo(
    () =>
      Object.entries(strategyFallbackLabelMap).map(([value, label]) => ({
        label:
          strategyTypeDataMap[value]?.label ||
          strategyTypeDataMap[Number(value)]?.label ||
          label,
        value,
      })),
    [strategyFallbackLabelMap, strategyTypeDataMap]
  )

  const paramConfig = (selectedRecord?.taskInfo.paramConfig || {}) as Record<string, unknown>
  const taskStatusValue = String(detail?.taskStatus || '')
  const taskStatusLabel =
    taskStatusDataMap[detail?.taskStatus || '']?.label ||
    taskStatusDataMap[taskStatusValue]?.label ||
    '-'
  const publishStatusLabel = detail?.publish
    ? detailTexts.summary.published
    : detailTexts.summary.unpublished

  const strategyTypeValue = String(detail?.strategyType || '1')

  const shouldShowTemperatureCoefficient = strategyTypeValue === '1'
  const trainLossChartData = useMemo(
    () => formatMetricSeries(metrics?.charts?.trainLoss),
    [metrics?.charts?.trainLoss]
  )
  const valLossChartData = useMemo(
    () => formatMetricSeries(metrics?.charts?.valLoss),
    [metrics?.charts?.valLoss]
  )
  const valAccChartData = useMemo(
    () => formatMetricSeries(metrics?.charts?.valAcc),
    [metrics?.charts?.valAcc]
  )
  const metricTableData = metrics?.table || []
  const metricTableColumns = useMemo<TableColumn<MetricTableRow>[]>(
    () => [
      {
        key: 'epoch',
        dataIndex: 'epoch',
        title: detailTexts.metrics.table.epoch,
        render: (value) => toDisplayValue(value),
      },
      {
        key: 'step',
        dataIndex: 'step',
        title: detailTexts.metrics.table.step,
        render: (value) => toDisplayValue(value),
      },
      {
        key: 'trainLoss',
        dataIndex: 'trainLoss',
        title: detailTexts.metrics.table.trainLoss,
        render: (value) => formatMetricValue(value),
      },
      {
        key: 'valLoss',
        dataIndex: 'valLoss',
        title: detailTexts.metrics.table.valLoss,
        render: (value) => formatMetricValue(value),
      },
      {
        key: 'learningRate',
        dataIndex: 'learningRate',
        title: detailTexts.metrics.table.learningRate,
        render: (value) => formatMetricValue(value),
      },
    ],
    [
      detailTexts.metrics.table.epoch,
      detailTexts.metrics.table.learningRate,
      detailTexts.metrics.table.step,
      detailTexts.metrics.table.trainLoss,
      detailTexts.metrics.table.valLoss,
    ]
  )
  const hasMetricData =
    trainLossChartData.length > 0 ||
    valLossChartData.length > 0 ||
    valAccChartData.length > 0 ||
    metricTableData.length > 0

  const executionInfoItems = [
    {
      label: detailTexts.sections.createTime,
      value: formatTimeText(
        selectedRecord?.createdTime
      ),
    },
    {
      label: detailTexts.sections.executionTime,
      value: formatTimeText(
        selectedRecord?.executeCreateTime
      ),
    },
    {
      label: t('page.modelDistillation.fields.taskStatus'),
      value: (
        <StatusCircle
          type={
            distillationStatusCircleMap[
            String(selectedRecord?.status || detail?.taskStatus || '')
            ] || 'default'
          }
        >
          {selectedRecord?.statusDesc || taskStatusLabel}
        </StatusCircle>
      ),
    },
    {
      label: detailTexts.sections.tokenCount,
      value: <div className='flex items-center gap-2'>
        {formatTokenCount(selectedRecord?.tokenCount)}
        <img src={StatisticssPng} width={'18px'}></img>
      </div>,
    },
  ]
  const basicInfoItems: any[] = [
    {
      label: t('page.modelDistillation.fields.teacherModel'),
      value: toDisplayValue(selectedRecord?.taskInfo.teacherModelId),
    },
    {
      label: t('page.modelDistillation.form.fields.teacherModelValidation'),
      value: toDisplayValue(teacherValidationLabelMap[detail?.teacherModelValid || '']),
    },
    {
      label: t('page.modelDistillation.fields.studentModel'),
      value: toDisplayValue(selectedRecord?.taskInfo.studentModelId),
    },

    {
      label: t('page.modelDistillation.form.fields.strategyType'),
      value: toDisplayValue(selectedRecord?.taskInfo.distillationStrategy),
    },
    {
      label: t('page.modelDistillation.form.fields.temperatureCoefficient'),
      value: toDisplayValue(selectedRecord?.taskInfo.temperature),
    },
  ]

  const trainingDataItems = [
    {
      label: t('page.modelDistillation.form.fields.dataset'),
      value: toDisplayValue(detail?.datasetName),
    },
  ]

  // 获取详情数据（编辑回显接口）
  const getDetailData = async () => {
    setLoading(true)
    const { error: detailError, data: detailData } = await distillationTaskDetailGet({
      id: taskId,
    })
    setLoading(false)
    if (!detailError) {
      setDetail(detailData)
    }
  }
  // 获取执行记录分页列表
  const getRunRecordList = async (
    { page = 1, size = recordsSize } = { page: 1, size: recordsSize },
    isSetSelectId = false,
    append = false
  ): Promise<ModelDistillationTaskRecordResponse[]> => {
    if (append) {
      setLoadingMoreRecords(true)
    } else {
      setLoading(true)
    }

    const { error: recordsError, data: recordsData } = await feignApiDistillationRecordsGet({
      taskId,
      page,
      size,
    })

    if (append) {
      setLoadingMoreRecords(false)
    } else {
      setLoading(false)
    }

    if (!recordsError) {
      const nextRecordList = recordsData?.records || []
      const mergedRecordList = append
        ? dedupeRecordList([...recordList, ...nextRecordList])
        : nextRecordList

      setRecordList(mergedRecordList)
      setRecordsPage(page)
      setRecordsTotal(Number(recordsData?.total || 0))
      setRecordsHasMore(
        mergedRecordList.length < Number(recordsData?.total || 0)
      )

      if (!append) {
        setCheckedRecordIds([])
      }
      if (isSetSelectId) {
        setSelectedRecordId(mergedRecordList[0]?.id || '')
      }

      return mergedRecordList
    }

    return append ? recordList : []
  }
  // 获取选中的数据详情
  const getSelectedDetails = async (selectedId: string = selectedRecordId) => {
    if (!selectedId) return
    setLoading(true)
    const { error, data } = await feignApiDistillationDetailGet({
      taskId: taskId,
      id: selectedId,
    })
    setLoading(false)
    if (!error) {
      setSelectedRecord(data)
    }
  }
  // 获取训练指标
  const getMetricsData = async (selectedId: string = selectedRecordId) => {
    if (!selectedId) return
    setLoading(true)
    const { error, data } = await feignApiDistillationMetricsGet(
      {
        id: selectedId,
        taskId: taskId,
      }
    )
    setLoading(false)
    if (!error) {
      // if (import.meta.env.DEV) {
      //   // @ts-ignore
      //   setMetrics(DemoData || data)
      //   return
      // }
      setMetrics(data)

    }
  }
  // 获取训练日志
  const getTrainLogContent = async (selectedId: string = selectedRecordId) => {
    if (!selectedId) return
    setLoading(true)
    const { error, data } = await feignApiDistillationLogContentGet({
      id: selectedId,
      taskId: taskId,
    })
    setLoading(false)
    if (!error) {
      setTrainLog(data)
    }
  }

  const fetchByActiveTab = async (
    selectedId: string = selectedRecordId,
    tabValue: DetailTabValue = activeTab
  ) => {
    if (!selectedId) {
      return
    }

    if (tabValue === 'info') {
      await getSelectedDetails(selectedId)
      return
    }

    if (tabValue === 'metric') {
      await getMetricsData(selectedId)
      return
    }

    if (tabValue === 'log') {
      await getTrainLogContent(selectedId)
    }
  }

  const loadNextRecordPage = async () => {
    if (!recordsHasMore || loadingMoreRecords || loading) {
      return
    }

    await getRunRecordList(
      { page: recordsPage + 1, size: recordsSize },
      false,
      true
    )
  }

  const handleRecordListScroll = (event: UIEvent<HTMLDivElement>) => {
    if (!recordsHasMore || loadingMoreRecords || loading) {
      return
    }

    const target = event.currentTarget
    const distanceToBottom =
      target.scrollHeight - (target.scrollTop + target.clientHeight)

    if (distanceToBottom <= 24) {
      void loadNextRecordPage()
    }
  }

  useEffect(() => {
    if (!spaceId || !taskId) {
      return
    }
    void getDetailData()
    void getRunRecordList({ page: 1, size: recordsSize }, true, false)
  }, [recordsSize, spaceId, taskId])

  useEffect(() => {
    if (!selectedRecordId) {
      setSelectedRecord(undefined)
      setMetrics(undefined)
      setTrainLog(undefined)
      return
    }

    void fetchByActiveTab(selectedRecordId, activeTab)
  }, [activeTab, selectedRecordId])

  const handleModelJump = () => {
    if (!detail?.modelName) {
      return
    }

    navigate({
      to: '/space/my-model',
      search: {
        tabType: 'fine-tune',
        name: detail.modelName,
      },
    })
  }

  const handleToggleRecordCheck = (recordId: string) => {
    setCheckedRecordIds((prev) =>
      prev.includes(recordId)
        ? prev.filter((item) => item !== recordId)
        : [...prev, recordId]
    )
  }

  /* const handleDownloadLog = async () => {
    if (!selectedRecordId) return

    setDownloadLogLoading(true)
    const { error, data } = await feignApiDistillationLogGet(
      {
        id: selectedRecordId,
        taskId,
      },
      { responseType: 'blob', hideToast: true }
    )
    setDownloadLogLoading(false)
    console.log('error', error)
    if (error || !data) {
      return message({
        type: 'error',
        title: '下载出错或该记录无日志文件'
      })
    }

    downloadBlob(data as Blob, getLogFileName())
    message({
      variant: 'success',
      description: t('common.operateSuccess'),
    })
  }

  } */

  // Batch delete selected records by calling the single-delete API sequentially.
  const handleBatchDelete = () => {
    if (!checkedRecordIds.length) {
      message({
        description: deleteTexts.selectRequired,
        variant: 'error',
      })
      return
    }

    confirm({
      title: t('common.tip'),
      desc: deleteTexts.confirm,
      destructive: false,
      async onOk() {
        const previousRecordList = [...recordList]
        const previousSelectedRecordId = selectedRecordId
        const deletedRecordIdSet = new Set(checkedRecordIds)
        const preferredSelectedRecordId = resolveNextSelectedRecordId(
          previousRecordList,
          previousSelectedRecordId,
          deletedRecordIdSet
        )
        const { error } = await feignApiDistillationDeletePost(
          {ids:checkedRecordIds as any}
        )

        if (!error) {
          message({
            description:
              checkedRecordIds.length > 1
                ? t('common.batchDeleteSuccess')
                : t('common.deleteSuccess'),
            variant: 'success',
          })
          const refreshedRecordList = await getRunRecordList(
            { page: 1, size: recordsSize },
            false,
            false
          )
          const refreshedSelectedRecordId =
            refreshedRecordList.find(
              (item) => item.id === preferredSelectedRecordId
            )?.id ||
            (!deletedRecordIdSet.has(previousSelectedRecordId)
              ? refreshedRecordList.find(
                (item) => item.id === previousSelectedRecordId
              )?.id
              : undefined) ||
            refreshedRecordList[0]?.id ||
            ''

          setSelectedRecordId(refreshedSelectedRecordId)
          if (!refreshedSelectedRecordId) {
            setSelectedRecord(undefined)
            setMetrics(undefined)
            setTrainLog(undefined)
          }
        }
      },
    })
  }

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }

  return (
    <ViewLayout
      // loading={loading}
      scrollable={false}
      header={
        <SubBack
          className='mb-6'
          finalBackPath='/space/model-distillation'
          title={t('page.modelDistillation.detailTitle')}
        ></SubBack>
      }
    >
      <div className='flex h-full flex-col gap-6 overflow-auto'>
        <div className='text-text-primary text-[24px] font-[500]'>
          {detail?.taskName || '-'}
        </div>

        <div className='grid gap-x-4 gap-y-6 xl:grid-cols-2 '>
          <DetailSummaryCard
            label={detailTexts.summary.outputModel}
            value={toDisplayValue(detail?.modelName)}
            clickable={Boolean(detail?.modelName)}
            onClick={handleModelJump}
            icon={<img className='size-10' src={ProduceModelPng}></img>}
          />
          <DetailSummaryCard
            label={detailTexts.summary.publishStatus}
            value={publishStatusLabel}
            statusType={detail?.publish ? 'success' : 'error'}
            icon={<img className='size-10' src={PublishStatusPng}></img>}
          />
        </div>

        <div className='bg-background min-h-0 flex-1 rounded-lg'>
          <div className='flex h-full min-h-[640px] gap-4 xl:flex-row'>
            <aside className='w-[220px] shrink-0 rounded-lg border bg-background p-4 sm:w-[220px] md:w-[260px] 2xl:w-[300px]'>
              <div className='mb-4 flex items-center justify-between gap-2'>
                <SectionTitle className='mb-0!'>
                  {detailTexts.sections.executionRecords}
                </SectionTitle>
                <Button
                  variant='outline'
                  className='bg-[#f1f2f9] dark:bg-layout'
                  disabled={!checkedRecordIds.length}
                  onClick={handleBatchDelete}
                >
                  <SvgIcon name='remove1' size={14}></SvgIcon>
                  {t('common.batchDelete')}
                </Button>
              </div>

              <div
                ref={recordListScrollRef}
                onScroll={handleRecordListScroll}
                className='h-[calc(100%-44px)] space-y-2 overflow-y-auto pr-1'
              >
                {recordList.length > 0 ? (
                  <>
                    {recordList.map((item) => (
                      <ExecutionRecordCard
                        key={item.id}
                        title={
                          item.outputModelName ||
                          detail?.modelName ||
                          detail?.taskName ||
                          '-'
                        }
                        time={formatTimeText(
                          item.logCreateTime ||
                          item.executeCreateTime ||
                          item.createdTime
                        )}
                        selected={item.id === selectedRecordId}
                        checked={checkedRecordIds.includes(item.id)}
                        onClick={() => {
                          setSelectedRecordId(item.id)
                        }}
                        onToggleCheck={() => {
                          handleToggleRecordCheck(item.id)
                        }}
                      />
                    ))}
                    {loadingMoreRecords ? (
                      <div className='py-2 text-center text-xs text-text-regular'>
                        {t('common.loading')}
                      </div>
                    ) : null}
                    {!recordsHasMore && recordList.length >= recordsTotal ? (
                      <div className='h-1 w-full'></div>
                    ) : null}
                  </>
                ) : (
                  <div className='my-4 text-center text-text-regular'>
                    No Data
                  </div>
                )}
              </div>
            </aside>

            <section className='min-w-[300px] flex-1 flex flex-col gap-6  rounded-lg border p-4 overflow-hidden'>
              <Tabs
                value={activeTab}
                onValueChange={(value) => {
                  setActiveTab(value as DetailTabValue)
                }}
              >
                <TabsList className='h-8 gap-6 bg-transparent p-0 dark:bg-transparent'>
                  <TabsTrigger
                    value='info'
                    className={cn(
                      'text-text-regular h-8 rounded-none border-b-[2px] border-b-transparent bg-transparent! p-0 text-base transition-all data-[state=active]:text-primary data-[state=active]:shadow-none',
                      activeTab === 'info' ? 'border-primary' : ''
                    )}
                  >
                    {detailTexts.tabs.info}
                  </TabsTrigger>
                  <TabsTrigger
                    value='metric'
                    className={cn(
                      'text-text-regular h-8 rounded-none border-b-[2px] border-b-transparent bg-transparent! p-0 text-base transition-all data-[state=active]:text-primary data-[state=active]:shadow-none',
                      activeTab === 'metric' ? 'border-primary' : ''
                    )}
                  >
                    {detailTexts.tabs.metric}
                  </TabsTrigger>
                  <TabsTrigger
                    value='log'
                    className={cn(
                      'text-text-regular h-8 rounded-none border-b-[2px] border-b-transparent bg-transparent! p-0 text-base transition-all data-[state=active]:text-primary data-[state=active]:shadow-none',
                      activeTab === 'log' ? 'border-primary' : ''
                    )}
                  >
                    {detailTexts.tabs.log}
                  </TabsTrigger>
                </TabsList>
              </Tabs>

              <div className='h-full overflow-auto pr-1 flex flex-col relative'>
                <Loading loading={loading}></Loading>
                {activeTab === 'info' && (
                  <DistillationDetailInfoTab
                    detailTexts={detailTexts}
                    executionInfoItems={executionInfoItems}
                    basicInfoItems={basicInfoItems}
                    trainingDataItems={trainingDataItems}
                    strategyTypeValue={strategyTypeValue}
                    strategyOptions={strategyOptions as any}
                    shouldShowTemperatureCoefficient={shouldShowTemperatureCoefficient}
                    temperatureCoefficient={detail?.temperatureCoefficient}
                    paramConfig={paramConfig}
                    precisionOptions={precisionOptions}
                    loraTargetModuleOptions={loraTargetModuleOptions}
                    loraRankOptions={loraRankOptions}
                    loraAlphaOptions={loraAlphaOptions}
                  />
                )}

                {activeTab === 'metric' && (
                  <DistillationDetailMetricTab
                    detailTexts={detailTexts}
                    hasMetricData={hasMetricData}
                    trainLossChartData={trainLossChartData}
                    valLossChartData={valLossChartData}
                    valAccChartData={valAccChartData}
                    trainLossLatestValue={formatMetricValue(
                      metrics?.summary?.latestTrainLoss
                    )}
                    valLossLatestValue={formatMetricValue(
                      metrics?.summary?.latestValLoss
                    )}
                    valAccLatestValue={formatMetricValue(
                      metrics?.summary?.latestValAcc
                    )}
                    metricTableData={metricTableData as MetricTableRow[]}
                    metricTableColumns={metricTableColumns}
                    onRefreshMetrics={() => {
                      void getMetricsData(selectedRecordId)
                    }}
                  />
                )}

                {activeTab === 'log' && (
                  <DistillationDetailLogTab
                    detailTexts={detailTexts}
                    taskId={taskId}
                    selectedRecordId={selectedRecordId}
                    taskName={detail?.taskName}
                    trainLog={trainLog}
                  />
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </ViewLayout>
  )
}

function DetailSummaryCard({
  label,
  value,
  statusType = 'success',
  clickable = false,
  onClick,
  icon = null
}: DetailSummaryCardProps) {
  return (
    <div className='bg-background mx-[2px] flex items-center justify-between gap-4 rounded-md  p-4 shadow-[0_2px_12px_rgba(0,0,0,0.06)]'>
      <div className='min-w-0 flex-1'>
        <div className='text-text-regular text-sm'>{label}</div>
        {clickable ? (
          <button
            type='button'
            className='text-text-primary mt-3 cursor-pointer text-left text-base font-[500] underline underline-offset-4'
            onClick={onClick}
          >
            {value}
          </button>
        ) : (
          <div className='mt-3 flex items-center gap-2 text-base font-[500]'>
            <StatusCircle type={statusType === 'success' ? 'success' : 'error'}>
              {value}
            </StatusCircle>
          </div>
        )}
      </div>
      {icon && icon}
    </div>
  )
}

function ExecutionRecordCard({
  title,
  time,
  selected = false,
  checked = false,
  onClick,
  onToggleCheck,
}: {
  title: string
  time: string
  selected?: boolean
  checked?: boolean
  onClick?: () => void
  onToggleCheck?: () => void
}) {
  return (
    <div
      role='button'
      tabIndex={0}
      className={cn(
        'w-full rounded-[8px] bg-[#f5f7fE] dark:bg-layout border p-4 py-2 text-left transition-all',
        selected
          ? 'border-primary shadow-[0_2px_10px_rgba(22,93,255,0.12)]'
          : 'border-transparent   hover:border-primary/40'
      )}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onClick?.()
        }
      }}
    >
      <div className='flex items-start justify-between gap-3'>
        <div className={
          cn('text-text-primary text-base font-[500]',
            selected && 'text-[#5252FF]'
          )
        }>
          <LineClampTooltip content={title}>
            {title}
          </LineClampTooltip>
        </div>
        <div onClick={(e) => e.stopPropagation()}>
          <Checkbox checked={checked} onCheckedChange={(val) => onToggleCheck?.()}></Checkbox>
        </div>
      </div>
      <div className='text-text-regular mt-2 text-xs'>{time}</div>
    </div>
  )
}
