import ChartSectionCard from './chart-section-card'
import { ACTIVITY_TREND } from '../constants'
import {
  buildTrendChartPath,
  buildTrendChartPoints,
  formatShortDate,
} from '../utils'

const CHART_WIDTH = 300
const CHART_HEIGHT = 120

export default function ActivityTrendChart() {
  const chartPoints = buildTrendChartPoints(
    ACTIVITY_TREND.values,
    CHART_WIDTH,
    CHART_HEIGHT
  )
  const chartPath = buildTrendChartPath(chartPoints)
  const latestValue =
    ACTIVITY_TREND.values[ACTIVITY_TREND.values.length - 1] ?? 0

  return (
    <ChartSectionCard
      title={ACTIVITY_TREND.title}
      description={ACTIVITY_TREND.description}
      contentClassName='space-y-4'
    >
      <div className='rounded-[4px] bg-white p-4'>
        <div className='mb-4 flex items-end justify-between'>
          <div>
            <div className='text-sm text-[#667085]'>{ACTIVITY_TREND.legend}</div>
            <div className='mt-1 text-2xl font-semibold text-[#111827]'>
              {latestValue}
            </div>
          </div>
          <div className='text-right text-xs text-[#667085]'>
            <div>{ACTIVITY_TREND.tooltipDate}</div>
            <div className='mt-1 font-medium text-[#4F7DFF]'>
              峰值 {ACTIVITY_TREND.tooltipValue}
            </div>
          </div>
        </div>

        <div className='overflow-hidden rounded-[4px] bg-[#FCFDFE] p-3'>
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            className='h-[140px] w-full'
            preserveAspectRatio='none'
          >
            <defs>
              <linearGradient id='subscribe-trend-stroke' x1='0%' x2='100%'>
                <stop offset='0%' stopColor='#4F7DFF' />
                <stop offset='100%' stopColor='#8B5CF6' />
              </linearGradient>
            </defs>

            {chartPoints.map((point) => (
              <line
                key={`grid-${point.x}`}
                x1={point.x}
                x2={point.x}
                y1={0}
                y2={CHART_HEIGHT}
                stroke='rgba(235,238,245,1)'
                strokeDasharray='4 4'
              />
            ))}

            <path
              d={chartPath}
              fill='none'
              stroke='url(#subscribe-trend-stroke)'
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeWidth='4'
            />

            {chartPoints.map((point) => (
              <circle
                key={`point-${point.x}`}
                cx={point.x}
                cy={point.y}
                r='4'
                fill='#FFFFFF'
                stroke='#4F7DFF'
                strokeWidth='3'
              />
            ))}
          </svg>

          <div className='mt-3 grid grid-cols-7 gap-2 text-center text-[11px] text-[#667085]'>
            {ACTIVITY_TREND.dates.map((date) => (
              <span key={date}>{formatShortDate(date)}</span>
            ))}
          </div>
        </div>
      </div>
    </ChartSectionCard>
  )
}
