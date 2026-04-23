import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Maximize2, Minimize2, RefreshCw } from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from 'recharts'
import SectionTitle from '@gce/ui/custom/section-title'
import type { TableColumn } from '@/components/table/type'
import TableCom from '@/components/table'
import EmptyComp from '@/components/common/empty-comp'
import { cn } from '@/lib/utils'
import { useTheme } from '@/context/theme-provider'
import { toDisplayValue, type MetricChartDataItem } from '../utils'

type MetricCardProps = {
  title: string
  latestValue?: string
  data?: MetricChartDataItem[]
  emptyDescription?: string
  className?: string
  onRefresh?: () => void
}

type DistillationDetailMetricTabProps<T> = {
  detailTexts: {
    metrics: {
      cards: {
        trainingLoss: string
        validationLoss: string
        validationAccuracy: string
      }
    }
  }
  hasMetricData: boolean
  trainLossChartData: MetricChartDataItem[]
  valLossChartData: MetricChartDataItem[]
  valAccChartData: MetricChartDataItem[]
  trainLossLatestValue: string
  valLossLatestValue: string
  valAccLatestValue: string
  metricTableData: T[]
  metricTableColumns: TableColumn<T>[]
  onRefreshMetrics: () => void
}

const MetricCard = ({
  title,
  latestValue,
  data = [],
  emptyDescription = '',
  className,
  onRefresh,
}: MetricCardProps) => {
  const { resolvedTheme } = useTheme()
  const cardRef = useRef<HTMLDivElement | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const gridStroke = resolvedTheme === 'dark' ? '#3D4553' : '#D7DDE8'

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === cardRef.current)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  const handleToggleFullscreen = async () => {
    if (!cardRef.current) return

    if (document.fullscreenElement === cardRef.current) {
      await document.exitFullscreen()
      return
    }

    await cardRef.current.requestFullscreen()
  }

  const renderTooltipContent = ({
    payload,
  }: {
    payload?: Array<{ value?: number }>
    label?: string | number
  }) => {
    if (!payload?.length) return null

    return (
      <div className='rounded-[10px] border bg-background px-4 py-3 shadow-[0_8px_20px_rgba(0,0,0,0.08)]'>
        <div className='mt-2 flex items-center gap-2 text-base font-medium'>
          <span className='inline-block size-2 rounded-full border-2 border-[#2D7CE6]' />
          <span>{toDisplayValue(payload[0]?.value)}</span>
        </div>
      </div>
    )
  }

  return (
    <div
      ref={cardRef}
      className={cn(
        'overflow-hidden rounded-[16px] bg-[#F6F8FA] dark:bg-layout p-4',
        isFullscreen && 'h-screen w-screen rounded-none',
        className
      )}
    >
      <div className='mb-4 flex items-start justify-between gap-3'>
        <div className='flex min-w-0 items-center gap-3'>
          <SectionTitle className='mb-0!'>{title}</SectionTitle>
        </div>
        <div className='flex shrink-0 items-center gap-2'>
          <button
            type='button'
            className='flex size-6 items-center justify-center rounded-[8px] border bg-background text-text-regular transition-colors hover:bg-[#F1F4FA]'
            onClick={() => {
              void handleToggleFullscreen()
            }}
          >
            {isFullscreen ? (
              <Minimize2 className='size-3' />
            ) : (
              <Maximize2 className='size-3' />
            )}
          </button>
          <button
            type='button'
            className='flex size-6 items-center justify-center rounded-[8px] border bg-background text-text-regular transition-colors hover:bg-[#F1F4FA]'
            onClick={() => {
              onRefresh?.()
            }}
          >
            <RefreshCw className='size-3' />
          </button>
        </div>
      </div>
      <div className={cn('h-[220px]', isFullscreen && 'h-[calc(100vh-180px)]')}>
        {data.length > 0 ? (
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart
              data={data}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              accessibilityLayer={false}
            >
              <defs>
                <linearGradient
                  id='metric-card-area-fill'
                  x1='0'
                  y1='0'
                  x2='0'
                  y2='1'
                >
                  <stop offset='0%' stopColor='#2D7CE6' stopOpacity={0.35} />
                  <stop offset='100%' stopColor='#2D7CE6' stopOpacity={0.08} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={gridStroke} strokeDasharray='4 4' />
              <YAxis
                tick={{ fill: '#4E5969', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                trigger='hover'
                cursor={{ stroke: '#D7DDE8', strokeDasharray: '4 4' }}
                content={(props) =>
                  renderTooltipContent({
                    payload: props.payload as Array<{ value?: number }>,
                    label: props.label,
                  })
                }
              />
              <Area
                type='monotone'
                dataKey='value'
                stroke='#2D7CE6'
                strokeWidth={2}
                fill='url(#metric-card-area-fill)'
                dot={{ r: 0 }}
                activeDot={{
                  r: 6,
                  fill: '#EAF2FF',
                  stroke: '#2D7CE6',
                  strokeWidth: 3,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className='flex h-full items-center justify-center'>
            <EmptyComp title='No Data' description={emptyDescription}></EmptyComp>
          </div>
        )}
      </div>
    </div>
  )
}

const DistillationDetailMetricTab = <T,>({
  detailTexts,
  hasMetricData,
  trainLossChartData,
  valLossChartData,
  valAccChartData,
  trainLossLatestValue,
  valLossLatestValue,
  valAccLatestValue,
  metricTableData,
  metricTableColumns,
  onRefreshMetrics,
}: DistillationDetailMetricTabProps<T>) => {
  const { t } = useTranslation()

  return (
    <div className='space-y-4'>
      {hasMetricData ? (
        <>
          <div className='grid gap-4 md:grid-cols-2 sm:grid-cols-1'>
            <MetricCard
              title={detailTexts.metrics.cards.trainingLoss}
              latestValue={trainLossLatestValue}
              data={trainLossChartData}
              onRefresh={onRefreshMetrics}
            />
            <MetricCard
              title={detailTexts.metrics.cards.validationLoss}
              latestValue={valLossLatestValue}
              data={valLossChartData}
              onRefresh={onRefreshMetrics}
            />
          </div>

          <MetricCard
            title={detailTexts.metrics.cards.validationAccuracy}
            latestValue={valAccLatestValue}
            data={valAccChartData}
            onRefresh={onRefreshMetrics}
          />

          <div className='overflow-hidden'>
            <TableCom
              data={metricTableData as any[]}
              columns={metricTableColumns as any}
              className='text-sm'
              boxClassName='max-h-[320px]'
              pagination={false as any}
              emptyText={
                <div className='flex h-[180px] items-center justify-center'>
                  <EmptyComp title={t('common.noData')}></EmptyComp>
                </div>
              }
            />
          </div>
        </>
      ) : (
        <div className='flex items-center justify-center rounded-[8px]'>
          <EmptyComp title={t('common.noData')}></EmptyComp>
        </div>
      )}
    </div>
  )
}

export default DistillationDetailMetricTab
