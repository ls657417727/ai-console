import { useTranslation } from 'react-i18next'
import { ACTIVITY_TREND } from '../constants'
import {
  buildAreaPoints,
  buildChartPoints,
  buildPolylinePoints,
} from '../utils'
import ChartSectionCard from './chart-section-card'

const CHART_WIDTH = 1020
const CHART_HEIGHT = 180
const Y_TICKS = [50, 40, 30, 20, 10, 0]

export default function ActivityTrendChart() {
  const { t } = useTranslation()
  const points = buildChartPoints({
    values: ACTIVITY_TREND.values,
    width: CHART_WIDTH,
    height: CHART_HEIGHT,
    max: 50,
  })

  const focusPoint = points.at(-1)

  return (
    <ChartSectionCard
      title={ACTIVITY_TREND.title}
      description={ACTIVITY_TREND.description}
      className='min-h-[356px]'
      contentClassName='relative'
    >
      <div className='mb-4 inline-flex items-center gap-1 rounded-full border border-[#E1E3EF] px-2 py-1 text-[12px] leading-none dark:border-white/10'>
        <span className='size-[8px] rounded-[2px] bg-[#489DFF]' />
        <span>{ACTIVITY_TREND.legend}</span>
      </div>

      <div className='relative flex gap-2'>
        <div className='text-text-regular flex w-8 shrink-0 flex-col justify-between pt-[18px] pb-[30px] text-right text-[12px] leading-none'>
          {Y_TICKS.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>

        <div className='relative flex-1 pb-[30px]'>
          <div className='absolute inset-x-0 top-[18px] bottom-[30px]'>
            {Y_TICKS.slice(0, -1).map((tick) => (
              <div
                key={tick}
                className='absolute right-0 left-0 border-t border-dashed border-[#DCE7FA] dark:border-white/10'
                style={{ top: `${((50 - tick) / 50) * 100}%` }}
              />
            ))}
          </div>

          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            className='block h-[180px] w-full overflow-visible'
            preserveAspectRatio='none'
          >
            <defs>
              <linearGradient
                id='subscribe-trend-fill'
                x1='0'
                x2='0'
                y1='0'
                y2='1'
              >
                <stop offset='0%' stopColor='#BFD9FF' stopOpacity='0.92' />
                <stop offset='100%' stopColor='#BFD9FF' stopOpacity='0' />
              </linearGradient>
            </defs>

            <polygon
              points={buildAreaPoints(points, CHART_WIDTH, CHART_HEIGHT)}
              fill='url(#subscribe-trend-fill)'
            />

            <polyline
              points={buildPolylinePoints(points)}
              fill='none'
              stroke='#2F7DFF'
              strokeWidth='3'
              strokeLinejoin='round'
              strokeLinecap='round'
            />

            {focusPoint ? (
              <>
                <line
                  x1={focusPoint.x}
                  x2={focusPoint.x}
                  y1='0'
                  y2={CHART_HEIGHT}
                  stroke='#7FA2FF'
                  strokeDasharray='4 4'
                />
                <circle
                  cx={focusPoint.x}
                  cy={focusPoint.y}
                  r='6'
                  fill='#2F7DFF'
                  stroke='white'
                  strokeWidth='3'
                />
              </>
            ) : null}
          </svg>

          {focusPoint ? (
            <div
              className='bg-background absolute bottom-[66px] w-[148px] rounded-[4px] p-2 shadow-[0_2px_12px_rgba(0,0,0,0.08)] dark:border dark:border-white/10 dark:bg-[#1C2330]'
              style={{
                left: `clamp(24px, calc(${(focusPoint.x / CHART_WIDTH) * 100}% - 74px), calc(100% - 172px))`,
              }}
            >
              <div className='text-text-regular text-[13px] leading-5'>
                {ACTIVITY_TREND.tooltipDate}
              </div>
              <div className='mt-2 flex items-center gap-1.5 text-[14px] leading-5 font-[600]'>
                <span className='size-[10px] rounded-full bg-[#489DFF]' />
                <span>
                  {t('subscribe.ugcPublishCount')}
                  {ACTIVITY_TREND.tooltipValue}
                </span>
              </div>
            </div>
          ) : null}

          <div className='text-text-regular mt-2 flex justify-between text-[12px] leading-none'>
            {ACTIVITY_TREND.dates.map((date) => (
              <span key={date}>{date}</span>
            ))}
          </div>
        </div>
      </div>
    </ChartSectionCard>
  )
}
