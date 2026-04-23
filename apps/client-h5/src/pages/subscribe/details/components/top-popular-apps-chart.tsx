import ChartSectionCard from './chart-section-card'
import { TOP_POPULAR_APPS } from '../constants'

export default function TopPopularAppsChart() {
  return (
    <ChartSectionCard
      title={TOP_POPULAR_APPS.title}
      description={TOP_POPULAR_APPS.description}
      contentClassName='space-y-4'
    >
      <div className='inline-flex items-center gap-1 rounded-[16px] border border-[#E1E3EF] bg-white px-2 py-[2px] text-[12px] text-[#303133]'>
        <span className='size-2 rounded-[1px] bg-[#1BD6E3]' />
        <span>{TOP_POPULAR_APPS.legend}</span>
      </div>

      {TOP_POPULAR_APPS.items.map((item, index) => {
        const percent = Math.round((item.value / TOP_POPULAR_APPS.max) * 100)

        return (
          <div key={item.label} className='space-y-2'>
            <div className='flex items-center justify-between gap-3 text-sm'>
              <div className='flex min-w-0 items-center gap-2'>
                <span className='inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-[#EEF4FF] text-xs font-semibold text-[#165DFF]'>
                  {index + 1}
                </span>
                <span className='truncate text-[#111827]'>{item.label}</span>
              </div>
              <span className='shrink-0 font-semibold text-[#111827]'>
                {item.value}
              </span>
            </div>

            <div className='h-2.5 overflow-hidden rounded-[2px] bg-[#EBEEF5]'>
              <div
                className='h-full rounded-[2px] bg-[#1BD6E3]'
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )
      })}
    </ChartSectionCard>
  )
}
