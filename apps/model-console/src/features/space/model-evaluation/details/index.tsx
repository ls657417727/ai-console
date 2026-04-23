import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  modelEvaluationTaskDataDetailExportGet,
  modelEvaluationTaskDataDetailPageGet,
  modelEvaluationTaskDetailGet,
  type ModelEvaluationTaskDataDetailPageVO,
  type ModelEvaluationTaskDetailVO,
} from '@/servers'
import { Button, downloadBlob } from '@gce/ui'
import StatusCircle from '@gce/ui/custom/status-circle'
import { Award, ChevronLeft, Download } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import accuracyRate1 from '@/assets/svgs/accuracy-rate-1.svg'
import accuracyRate2 from '@/assets/svgs/accuracy-rate-2.svg'
import averageDelay1 from '@/assets/svgs/average-delay-1.svg'
import averageDelay2 from '@/assets/svgs/average-delay-2.svg'
import averageScore1 from '@/assets/svgs/average-score-1.svg'
import averageScore2 from '@/assets/svgs/average-score-2.svg'
import totalCost1 from '@/assets/svgs/total-cost-1.svg'
import totalCost2 from '@/assets/svgs/total-cost-2.svg'
import { useAuth } from '@/context/auth-provider'
import { useTheme } from '@/context/theme-provider'
import { useToast } from '@/hooks/use-toast'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { ViewLayout } from '@/components/layout/view-layout'
import TableCom from '@/components/table'
import type { TableColumn } from '@/components/table/type'

const taskStatusTypeMap: Record<
  number,
  'default' | 'primary' | 'success' | 'warning' | 'error' | 'info'
> = {
  1: 'default',
  2: 'info',
  3: 'primary',
  4: 'warning',
  5: 'success',
  6: 'error',
  7: 'default',
}

type ExecutionStatus = 0 | 1

type DetailPaginationState = {
  current: number
  size: number
  total: number
}

type ScoreDistributionItem = {
  label: string
  value: number
}

const executionStatusTypeMap: Record<ExecutionStatus, 'success' | 'error'> = {
  0: 'error',
  1: 'success',
}

const getDisplayValue = (value?: string | number | null) => {
  if (value === null || value === undefined || value === '') return '-'
  return String(value)
}

const getErrorTypeText = (value?: string[] | null) => {
  if (!value?.length) return '-'
  return value.join('、')
}

const getExecutionStatusValue = (value?: number | null): ExecutionStatus => {
  return value === 1 ? 1 : 0
}

const toDistributionList = (scoreDistribution?: Record<string, number>) => {
  if (!scoreDistribution) return []

  return Object.entries(scoreDistribution)
    .map(([label, value]) => ({
      label,
      value: Number(value),
    }))
    .filter((item) => Number.isFinite(item.value))
}

export default function EvaluationDetails() {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const navigate = useNavigate()
  const { taskId } = useSearch({
    from: '/_authenticated/space/model-evaluation/details',
  })
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  const { message } = useToast()
  const [loading, setLoading] = useState(false)
  const [detailListLoading, setDetailListLoading] = useState(false)
  const [exportLoading, setExportLoading] = useState(false)
  const [detail, setDetail] = useState<ModelEvaluationTaskDetailVO>()
  const [detailList, setDetailList] = useState<
    ModelEvaluationTaskDataDetailPageVO[]
  >([])
  const [detailPagination, setDetailPagination] =
    useState<DetailPaginationState>({
      current: 1,
      size: 10,
      total: 0,
    })

  const evalModeTextMap = useMemo<Record<number, string>>(
    () => ({
      1: t('page.space.modelEvaluation.detail.evalModeCustom'),
      2: t('page.space.modelEvaluation.detail.evalModeBaseline'),
    }),
    [t]
  )

  const judgeModeTextMap = useMemo<Record<number, string>>(
    () => ({
      1: t('page.space.modelEvaluation.detail.judgeModeAuto'),
      2: t('page.space.modelEvaluation.detail.judgeModeManual'),
      3: t('page.space.modelEvaluation.detail.judgeModeMix'),
    }),
    [t]
  )

  const taskStatusTextMap = useMemo<Record<number, string>>(
    () => ({
      1: t('page.space.modelEvaluation.status.draft'),
      2: t('page.space.modelEvaluation.status.pending'),
      3: t('page.space.modelEvaluation.status.running'),
      4: t('page.space.modelEvaluation.status.awaitingManual'),
      5: t('page.space.modelEvaluation.status.completed'),
      6: t('page.space.modelEvaluation.status.failed'),
      7: t('page.space.modelEvaluation.status.canceled'),
    }),
    [t]
  )

  const executionStatusTextMap = useMemo<Record<ExecutionStatus, string>>(
    () => ({
      0: t('page.space.modelEvaluation.detail.execFailed'),
      1: t('page.space.modelEvaluation.detail.execSuccess'),
    }),
    [t]
  )

  const detailColumns = useMemo<
    TableColumn<ModelEvaluationTaskDataDetailPageVO>[]
  >(
    () => [
      {
        key: 'index',
        dataIndex: 'index',
        title: t('page.space.modelEvaluation.detail.colIndex'),
        width: 80,
      },
      {
        key: 'question',
        dataIndex: 'question',
        title: t('page.space.modelEvaluation.detail.colQuestion'),
        width: 280,
        render: (value) => getDisplayValue(value),
      },
      {
        key: 'answer',
        dataIndex: 'answer',
        title: t('page.space.modelEvaluation.detail.colAnswer'),
        width: 320,
        render: (value) => getDisplayValue(value),
      },
      {
        key: 'status',
        dataIndex: 'status',
        title: t('page.space.modelEvaluation.detail.colExecStatus'),
        width: 120,
        render: (value) => {
          const status = getExecutionStatusValue(value)
          return (
            <StatusCircle type={executionStatusTypeMap[status]}>
              {executionStatusTextMap[status]}
            </StatusCircle>
          )
        },
      },
      {
        key: 'errorType',
        dataIndex: 'errorType',
        title: t('page.space.modelEvaluation.detail.colErrorType'),
        width: 220,
        render: (value) => getErrorTypeText(value),
      },
      {
        key: 'score',
        dataIndex: 'score',
        title: t('page.space.modelEvaluation.detail.colScore'),
        width: 100,
        render: (value) => getDisplayValue(value),
      },
      {
        key: 'delay',
        dataIndex: 'delay',
        title: t('page.space.modelEvaluation.detail.colDelay'),
        width: 100,
        render: (value) => getDisplayValue(value),
      },
      {
        key: 'token',
        dataIndex: 'token',
        title: t('page.space.modelEvaluation.detail.colToken'),
        width: 100,
        render: (value) => getDisplayValue(value),
      },
      {
        key: 'judgeToken',
        dataIndex: 'judgeToken',
        title: t('page.space.modelEvaluation.detail.colJudgeToken'),
        width: 120,
        render: (value) => getDisplayValue(value),
      },
    ],
    [t, executionStatusTextMap]
  )

  const distributionList = useMemo<ScoreDistributionItem[]>(() => {
    return toDistributionList(detail?.scoreDistribution)
  }, [detail?.scoreDistribution])
  const chartColors = useMemo(() => {
    const isDark = resolvedTheme === 'dark'
    return {
      grid: isDark ? '#3D4553' : '#e1e3ef',
      tick: isDark ? '#cfcfcf' : '#5f6873',
      tooltipCursor: isDark ? '#2a3346' : '#f6f8fa',
      tooltipBorder: isDark ? '#444444' : '#e1e3ef',
      tooltipBackground: isDark ? '#1b1b1b' : '#ffffff',
      bar: '#4660ff',
    }
  }, [resolvedTheme])

  const getExportFileName = (taskName?: string) => {
    const safeTaskName = (
      taskName || t('page.space.modelEvaluation.detail.defaultTaskName')
    ).replace(/[\\/:*?"<>|]/g, '_')
    return `${safeTaskName}-${t('page.space.modelEvaluation.detail.exportFileName')}.xlsx`
  }

  const loadDetail = useCallback(async () => {
    if (!taskId || !spaceId) return

    setLoading(true)
    const { error, data } = await modelEvaluationTaskDetailGet({
      taskId,
      spaceId,
    })
    setLoading(false)

    if (error) return
    setDetail(data)
  }, [taskId, spaceId])

  const loadDetailList = useCallback(
    async (current: number, size: number) => {
      if (!taskId || !spaceId) return

      setDetailListLoading(true)
      const { error, data } = await modelEvaluationTaskDataDetailPageGet({
        taskId,
        spaceId,
        current,
        size,
      })
      setDetailListLoading(false)

      if (error) return

      setDetailList(data?.content || [])
      setDetailPagination({
        current,
        size,
        total: data?.page?.total || 0,
      })
    },
    [taskId, spaceId]
  )

  const handleExport = async () => {
    if (!taskId || !spaceId) return

    setExportLoading(true)
    const { error, data } = await modelEvaluationTaskDataDetailExportGet(
      { taskId, spaceId },
      { responseType: 'blob' }
    )
    setExportLoading(false)

    if (error || !data) return

    downloadBlob(data as Blob, getExportFileName(detail?.taskName))
    message({
      variant: 'success',
      description: t('page.space.modelEvaluation.detail.exportSuccess'),
    })
  }

  useEffect(() => {
    if (!taskId || !spaceId) return
    void loadDetail()
  }, [taskId, spaceId, loadDetail])

  useEffect(() => {
    if (!taskId || !spaceId) return

    setDetailPagination((prev) => ({
      ...prev,
      current: 1,
    }))
    void loadDetailList(1, detailPagination.size)
  }, [taskId, spaceId, detailPagination.size, loadDetailList])

  if (!spaceId) {
    return <SelectSpacePlaceholder />
  }

  if (!taskId) {
    return (
      <div className='bg-background flex h-full w-full items-center justify-center'>
        <EmptyComp
          title={t('page.space.modelEvaluation.detail.missingTaskId')}
        />
      </div>
    )
  }

  const taskStatus = detail?.taskStatus || 1

  return (
    <ViewLayout
      header={
        <div className='flex w-full items-center justify-between'>
          <div className='flex items-center gap-4'>
            <button
              className='text-text-primary hover:bg-layout flex items-center justify-center rounded-md p-1 transition-all'
              onClick={() => navigate({ to: '/space/model-evaluation' })}
            >
              <ChevronLeft className='h-6 w-6' />
            </button>

            <div className='flex items-center gap-2'>
              <div className='flex h-10 w-10 items-center justify-center rounded-md border border-white/50 bg-gradient-to-b from-[#4660ff] to-[#6e83ff] dark:border-white/10'>
                <Award className='h-5 w-5 text-white' />
              </div>
              <div className='flex flex-col gap-1'>
                <span className='text-text-primary text-[20px] leading-[normal] font-medium'>
                  {detail?.taskName ||
                    t('page.space.modelEvaluation.detail.evalTaskDetail')}
                </span>
                <div className='text-text-regular flex items-center gap-2 text-[12px]'>
                  <span>
                    {t('page.space.modelEvaluation.detail.model')}：
                    {detail?.modelName || '-'}
                  </span>
                  <span>|</span>
                  <span>
                    {t('page.space.modelEvaluation.detail.dataset')}：
                    {detail?.datasetName || '-'}
                  </span>
                  <span>|</span>
                  <StatusCircle
                    type={taskStatusTypeMap[taskStatus] || 'default'}
                  >
                    {taskStatusTextMap[taskStatus] || '-'}
                  </StatusCircle>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    >
      <Loading loading={loading} />

      <div className='flex w-full flex-col gap-6 pt-4'>
        <div className='grid w-full grid-cols-4 gap-4'>
          {[
            {
              label: t('page.space.modelEvaluation.detail.correctRatio'),
              value: detail?.correctRatio || '-',
              bg: accuracyRate1,
              inner: accuracyRate2,
            },
            {
              label: t('page.space.modelEvaluation.detail.avgScore'),
              value: detail?.avgScore || '-',
              bg: averageScore1,
              inner: averageScore2,
            },
            {
              label: t('page.space.modelEvaluation.detail.avgDelay'),
              value: detail?.avgDelay || '-',
              bg: averageDelay1,
              inner: averageDelay2,
            },
            {
              label: t('page.space.modelEvaluation.detail.countCost'),
              value: detail?.countCost || '-',
              bg: totalCost1,
              inner: totalCost2,
            },
          ].map((card) => (
            <div
              key={card.label}
              className='bg-background flex items-center gap-3 rounded-[6px] border border-transparent p-4 shadow-[0_2px_12px_0_rgba(0,0,0,0.06)] dark:border-white/8 dark:shadow-none'
            >
              <div className='relative flex h-[40px] w-[40px] shrink-0 items-center justify-center'>
                <img
                  src={card.bg}
                  alt=''
                  className='pointer-events-none absolute inset-0 h-full w-full object-contain'
                />
                <img
                  src={card.inner}
                  alt=''
                  className='pointer-events-none relative z-10 h-[20px] w-[20px] object-contain'
                />
              </div>
              <div className='flex flex-col justify-center gap-1'>
                <span className='text-text-primary text-[14px] leading-none'>
                  {card.label}
                </span>
                <span className='text-text-primary text-[16px] leading-none font-medium'>
                  {card.value}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className='border-b1 bg-background flex flex-col gap-6 rounded-[8px] border p-5'>
          <div className='flex flex-col gap-3'>
            <span className='text-text-primary text-[16px] font-medium'>
              {t('page.space.modelEvaluation.detail.evalConfig')}
            </span>
            <div className='grid w-full grid-cols-2 gap-x-8 gap-y-3 text-[14px]'>
              <div className='flex items-center'>
                <span className='text-text-regular w-24'>
                  {t('page.space.modelEvaluation.detail.taskNameLabel')}
                </span>
                <span className='text-text-primary'>
                  {detail?.taskName || '-'}
                </span>
              </div>
              <div className='flex items-center'>
                <span className='text-text-regular w-24'>
                  {t('page.space.modelEvaluation.detail.taskDescLabel')}
                </span>
                <span className='text-text-primary'>
                  {detail?.taskDescription || '-'}
                </span>
              </div>
              <div className='flex items-center'>
                <span className='text-text-regular w-24'>
                  {t('page.space.modelEvaluation.detail.evalMethod')}
                </span>
                <span className='text-text-primary'>
                  {evalModeTextMap[detail?.evalMode || 1] || '-'}
                </span>
              </div>
              <div className='flex items-center'>
                <span className='text-text-regular w-24'>
                  {t('page.space.modelEvaluation.detail.evalModel')}
                </span>
                <span className='text-text-primary'>
                  {detail?.modelName || '-'}
                </span>
              </div>
              <div className='flex items-center'>
                <span className='text-text-regular w-24'>
                  {t('page.space.modelEvaluation.detail.verifyMethod')}
                </span>
                <span className='text-text-primary'>
                  {judgeModeTextMap[detail?.judgeMode || 1] || '-'}
                </span>
              </div>
              <div className='flex items-center'>
                <span className='text-text-regular w-24'>
                  {t('page.space.modelEvaluation.detail.judgeModel')}
                </span>
                <span className='text-text-primary'>
                  {detail?.judgeModelName || '-'}
                </span>
              </div>
              <div className='flex items-center'>
                <span className='text-text-regular w-24'>
                  {t('page.space.modelEvaluation.detail.evalDataset')}
                </span>
                <span className='text-text-primary'>
                  {detail?.datasetName || '-'}
                </span>
              </div>
            </div>
          </div>

          <div className='flex flex-col gap-3'>
            <span className='text-text-primary text-[16px] font-medium'>
              {t('page.space.modelEvaluation.detail.scoreDistribution')}
            </span>
            <div className='bg-layout rounded-[6px] p-6'>
              {distributionList.length > 0 ? (
                <div className='h-[272px] w-full'>
                  <ResponsiveContainer width='100%' height='100%'>
                    <BarChart
                      data={distributionList}
                      margin={{ top: 20, right: 0, left: -20, bottom: 0 }}
                      barSize={32}
                    >
                      <CartesianGrid
                        strokeDasharray='3 3'
                        vertical={false}
                        stroke={chartColors.grid}
                      />
                      <XAxis
                        dataKey='label'
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: chartColors.tick, fontSize: 12 }}
                        dy={10}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: chartColors.tick, fontSize: 12 }}
                      />
                      <Tooltip
                        cursor={{ fill: chartColors.tooltipCursor }}
                        contentStyle={{
                          borderRadius: '6px',
                          border: `1px solid ${chartColors.tooltipBorder}`,
                          backgroundColor: chartColors.tooltipBackground,
                          boxShadow: '0 2px 12px 0 rgba(0,0,0,0.06)',
                        }}
                      />
                      <Bar
                        name={t('page.space.modelEvaluation.detail.dataCount')}
                        dataKey='value'
                        fill={chartColors.bar}
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className='h-[272px]'>
                  <EmptyComp
                    title={t('page.space.modelEvaluation.detail.noScoreData')}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className='border-b1 bg-background flex flex-col gap-4 rounded-[8px] border p-5'>
          <div className='flex items-center justify-between gap-4'>
            <span className='text-text-primary text-[16px] font-medium'>
              {t('page.space.modelEvaluation.detail.execDetail')}
            </span>
            <Button
              variant='outline'
              className='border-b1 text-text-primary bg-background hover:bg-layout h-[32px] px-4 text-[14px] font-medium'
              onClick={() => {
                void handleExport()
              }}
              disabled={exportLoading}
            >
              <Download className='h-4 w-4' />
              {exportLoading
                ? t('page.space.modelEvaluation.detail.exporting')
                : t('page.space.modelEvaluation.detail.exportDetail')}
            </Button>
          </div>

          <div className=''>
            <TableCom
              loading={detailListLoading}
              columns={detailColumns}
              data={detailList}
              rowKey='id'
              pagination={{
                current: detailPagination.current,
                pageSize: detailPagination.size,
                total: detailPagination.total,
                onChange: (page, pageSize) => {
                  void loadDetailList(page, pageSize)
                },
              }}
              emptyText={
                <EmptyComp
                  title={t('page.space.modelEvaluation.detail.noExecData')}
                />
              }
            />
          </div>
        </div>
      </div>
    </ViewLayout>
  )
}
