import { Expand, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { cn } from '@/lib/utils'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import type {
  FineTuningTrainingMetricPoint,
  FineTuningTrainingMetricTableRow,
} from '../type'

/**
 * 训练指标 Tab 内容区，包含图表和明细表格。
 */
export function TrainingMetricsTabContent({
  loading,
  trainingLossChartData,
  validationLossChartData,
  validationAccChartData,
  trainingMetricTableRows,
  onRefresh,
}: {
  loading: boolean
  trainingLossChartData: FineTuningTrainingMetricPoint[]
  validationLossChartData: FineTuningTrainingMetricPoint[]
  validationAccChartData: FineTuningTrainingMetricPoint[]
  trainingMetricTableRows: FineTuningTrainingMetricTableRow[]
  onRefresh: () => void
}) {
  const { t } = useTranslation()
  const trainingMetricTableColumns = [
    t('page.modelFineTuning.metrics.table.epoch'),
    t('page.modelFineTuning.metrics.table.step'),
    t('page.modelFineTuning.metrics.table.trainLoss'),
    t('page.modelFineTuning.metrics.table.valLoss'),
    t('page.modelFineTuning.metrics.table.trainAcc'),
    t('page.modelFineTuning.metrics.table.valAcc'),
    t('page.modelFineTuning.metrics.table.learningRate'),
  ]

  return (
    <div className='space-y-4'>
      <Loading loading={loading}></Loading>
      <div className='grid grid-cols-1 gap-4 xl:grid-cols-2'>
        <MetricChartCard
          title={t('page.modelFineTuning.metrics.chart.trainingLoss')}
          data={trainingLossChartData}
          onRefresh={onRefresh}
          tooltipValueLabel={t(
            'page.modelFineTuning.metrics.tooltip.valueLabel'
          )}
        ></MetricChartCard>
        <MetricChartCard
          title={t('page.modelFineTuning.metrics.chart.validationLoss')}
          data={validationLossChartData}
          onRefresh={onRefresh}
          tooltipValueLabel={t(
            'page.modelFineTuning.metrics.tooltip.valueLabel'
          )}
        ></MetricChartCard>
      </div>

      <MetricChartCard
        title={t('page.modelFineTuning.metrics.chart.validationTokenAccuracy')}
        className='min-h-[240px]'
        data={validationAccChartData}
        onRefresh={onRefresh}
        tooltipValueLabel={t('page.modelFineTuning.metrics.tooltip.valueLabel')}
      ></MetricChartCard>

      <TrainingMetricsTable
        rows={trainingMetricTableRows}
        columns={trainingMetricTableColumns}
      ></TrainingMetricsTable>
    </div>
  )
}

/**
 * 训练指标图表卡片，统一折线和交互样式。
 */
function MetricChartCard({
  title,
  className,
  data,
  onRefresh,
  tooltipValueLabel,
}: {
  title: string
  className?: string
  data: FineTuningTrainingMetricPoint[]
  onRefresh: () => void
  tooltipValueLabel: string
}) {
  const { t } = useTranslation()
  return (
    <section
      className={cn(
        'rounded-[6px] border border-[#e1e3ef] bg-[#f6f8fa] p-4',
        className
      )}
    >
      <div className='mb-2 flex items-center justify-between gap-2'>
        <div className='flex items-center gap-2'>
          <div className='h-4 w-[3px] rounded-full bg-[#165dff]'></div>
          <h4 className='text-[14px] leading-none font-medium text-[#22262b]'>
            {title}
          </h4>
        </div>
        <div className='flex items-center gap-2 text-[#5f6873]'>
          <button
            type='button'
            className='flex size-5 items-center justify-center rounded-[4px] border border-[#e1e3ef] bg-white'
          >
            <Expand className='size-3'></Expand>
          </button>
          <button
            type='button'
            className='flex size-5 items-center justify-center rounded-[4px] border border-[#e1e3ef] bg-white'
            onClick={() => {
              onRefresh()
            }}
          >
            <RefreshCw className='size-3'></RefreshCw>
          </button>
        </div>
      </div>

      <div className='mb-2 text-[12px] text-[#5f6873]'>
        {t('page.modelFineTuning.metrics.chart.scoreAxisLabel')}
      </div>

      <div className='h-[140px] w-full'>
        <ResponsiveContainer width='100%' height='100%'>
          <AreaChart
            data={data}
            margin={{ top: 6, right: 0, left: -16, bottom: 0 }}
          >
            <defs>
              <linearGradient
                id='trainingMetricFill'
                x1='0'
                y1='0'
                x2='0'
                y2='1'
              >
                <stop offset='0%' stopColor='#95BEFF' stopOpacity={0.65} />
                <stop offset='100%' stopColor='#CBE2FF' stopOpacity={0.35} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray='4 4'
              vertical={false}
              stroke='#d8dde6'
            />
            <XAxis dataKey='label' axisLine={false} tickLine={false} hide />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#5f6873', fontSize: 12 }}
              domain={['auto', 'auto']}
              width={24}
            />
            <Tooltip
              cursor={{ stroke: '#99b8ff', strokeDasharray: '4 4' }}
              content={<TrainingMetricTooltip valueLabel={tooltipValueLabel} />}
            />
            <Area
              type='monotone'
              dataKey='value'
              stroke='#1664ff'
              strokeWidth={2}
              fill='url(#trainingMetricFill)'
              dot={{
                r: 3,
                fill: '#ffffff',
                stroke: '#1664ff',
                strokeWidth: 1.5,
              }}
              activeDot={{
                r: 4,
                fill: '#ffffff',
                stroke: '#1664ff',
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

/**
 * 训练指标图表 tooltip。
 */
function TrainingMetricTooltip({
  active,
  label,
  payload,
  valueLabel,
}: {
  active?: boolean
  label?: string
  payload?: Array<{ value?: number }>
  valueLabel: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className='rounded-[6px] border border-[#e1e3ef] bg-white px-3 py-2 shadow-[0_2px_12px_rgba(0,0,0,0.08)]'>
      <div className='text-[12px] text-[#5f6873]'>{label || '-'}</div>
      <div className='mt-1 flex items-center gap-1 text-[14px] font-medium text-[#22262b]'>
        <span className='inline-block size-[8px] rounded-full border border-[#1664ff] bg-white'></span>
        <span>
          {valueLabel}：{payload[0]?.value ?? '-'}
        </span>
      </div>
    </div>
  )
}

/**
 * 训练指标表格，使用滚动容器模拟设计稿中的宽表布局。
 */
function TrainingMetricsTable({
  rows,
  columns,
}: {
  rows: FineTuningTrainingMetricTableRow[]
  columns: string[]
}) {
  const { t } = useTranslation()
  if (!rows.length) {
    return (
      <EmptyComp title={t('page.modelFineTuning.metrics.empty')}></EmptyComp>
    )
  }

  const tableColumns: TableColumn<FineTuningTrainingMetricTableRow>[] = [
    {
      key: 'epoch',
      title: columns[0],
      dataIndex: 'epoch',
      width: 140,
    },
    {
      key: 'step',
      title: columns[1],
      dataIndex: 'step',
      width: 140,
    },
    {
      key: 'trainLoss',
      title: columns[2],
      dataIndex: 'trainLoss',
      width: 180,
    },
    {
      key: 'valLoss',
      title: columns[3],
      dataIndex: 'valLoss',
      width: 180,
    },
    {
      key: 'trainAcc',
      title: columns[4],
      dataIndex: 'trainAcc',
      width: 180,
    },
    {
      key: 'valAcc',
      title: columns[5],
      dataIndex: 'valAcc',
      width: 180,
    },
    {
      key: 'learningRate',
      title: columns[6],
      dataIndex: 'learningRate',
      width: 180,
    },
  ]

  return (
    <div className='rounded-[6px] border border-[#e1e3ef]'>
      <Table
        data={rows}
        columns={tableColumns}
        loading={false}
        rowSelection={null}
        rowKey='step'
        emptyText={
          <EmptyComp
            title={t('page.modelFineTuning.metrics.empty')}
          ></EmptyComp>
        }
        boxClassName='rounded-[6px] border-0'
        className='text-[14px] text-[#22262b]'
      ></Table>
    </div>
  )
}
