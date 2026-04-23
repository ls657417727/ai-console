import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import type { TrendPanelData, TrendPoint } from '../type'
import { ChevronRight } from 'lucide-react'
import { formatMetricValue, formatTrendTooltipValue } from '../utils'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AnalyticsReport } from '@/servers'

/**
 * 用户中心趋势分析面板。
 * 负责渲染标题、汇总指标及折线趋势图。
 */
export function TrendPanel({
  panel,
  data,
  source
}: {
  panel: TrendPanelData
  data: TrendPoint[]
  source: AnalyticsReport & { [key: string]: any }
}) {
  const latestPoint = data[data.length - 1]
  const { t } = useTranslation()
  return (
    <article className='border-b2 bg-layout/50 rounded-lg border p-3'>
      <div className='flex items-center justify-between gap-3'>
        <div className='flex items-center gap-2'>
          <span className='bg-primary h-4 w-1 rounded-sm' />
          <h3 className='text-text-primary text-base font-semibold'>
            {t(panel.titleKey)}
          </h3>
        </div>
        {/* <button
          type='button'
          className='text-text-regular hover:text-primary inline-flex items-center text-xs transition-colors'
        >
          {t('page.userCenter.viewDetail')}
          <ChevronRight className='size-4' />
        </button> */}
      </div>

      <div className='text-text-regular mt-2 flex flex-wrap items-center gap-4 text-xs'>
        <span>{t(panel.valueLabelKey)}</span>
        <span className='text-primary font-medium'>
          {formatMetricValue(source?.[panel.total] ?? 0)}
        </span>
      </div>

      <div className='mt-2 h-[220px] w-full'>
        <ResponsiveContainer width='100%' height='100%'>
          <LineChart
            data={data}
            margin={{ top: 10, right: 10, left: 4, bottom: 0 }}
          >
            <CartesianGrid
              vertical={false}
              stroke='rgba(144,147,153,0.3)'
              strokeDasharray='3 3'
            />
            <XAxis
              dataKey='label'
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: '#909399' }}
            />
            <YAxis
              width={52}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
              tickMargin={8}
              tickFormatter={formatMetricValue}
              tick={{ fontSize: 12, fill: '#909399' }}
            />
            <Tooltip
              cursor={false}
              content={
                <TrendTooltipContent t={t} valueLabelKey={panel.valueLabelKey} />
              }
            />
            <Line
              dataKey='value'
              type='monotone'
              stroke='#316DF2'
              strokeWidth={2}
              dot={false}
              activeDot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </article>
  )
}

type TrendTooltipContentProps = {
  active?: boolean
  label?: string
  payload?: Array<{ payload?: TrendPoint }>
  t: TFunction
  valueLabelKey: string
}

/**
 * 自定义趋势图 Tooltip 内容。
 * @returns 无有效数据时返回 `null`
 */
function TrendTooltipContent({
  active,
  label,
  payload,
  t,
  valueLabelKey,
}: TrendTooltipContentProps) {
  if (!active || !payload?.length) return null

  const point = payload[0]?.payload as TrendPoint | undefined
  if (!point) return null

  return (
    <div className='rounded-md border border-b2 bg-[var(--background-main-content)] px-3 py-2 text-xs shadow-[0_2px_10px_rgba(0,0,0,0.08)]'>
      <p className='font-medium text-text-primary'>
        {t('page.userCenter.chartTooltipTitle', { label: label || point.label })}
      </p>
      <p className='mt-1 text-text-regular'>{t('page.userCenter.date')}: {point.date}</p>
      <p className='mt-1 text-text-regular'>
        {t(valueLabelKey)}: {formatTrendTooltipValue(point.value)}
      </p>
    </div>
  )
}
