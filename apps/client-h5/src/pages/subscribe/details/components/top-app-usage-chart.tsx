import ChartSectionCard from './chart-section-card'
import { TOP_USER_USAGE } from '../constants'

export default function TopAppUsageChart() {
  const percent = Math.round((TOP_USER_USAGE.value / TOP_USER_USAGE.max) * 100)

  return (
    <ChartSectionCard
      title={TOP_USER_USAGE.title}
      description={TOP_USER_USAGE.description}
      contentClassName='space-y-4'
    >
      <div className='space-y-3'>
        <div className='inline-flex items-center gap-1 rounded-[16px] border border-[#E1E3EF] bg-white px-2 py-[2px] text-[12px] text-[#303133]'>
          <span className='size-2 rounded-[1px] bg-[#489DFF]' />
          <span>{TOP_USER_USAGE.legend}</span>
        </div>

        <div className='rounded-[4px] bg-white p-4'>
          <div className='mb-3 flex items-center justify-between'>
            <span className='text-sm font-medium text-[#111827]'>
              {TOP_USER_USAGE.label}
            </span>
            <span className='text-sm font-semibold text-[#489DFF]'>
              {TOP_USER_USAGE.value}
            </span>
          </div>

          <div className='h-3 overflow-hidden rounded-none bg-[#EBEEF5]'>
            <div
              className='h-full bg-[#489DFF]'
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
      <div className='flex items-center justify-between rounded-[4px] border border-[#E1E3EF] bg-white px-3 py-2 text-sm'>
        <span className='text-[#667085]'>{TOP_USER_USAGE.legend}</span>
        <span className='font-semibold text-[#111827]'>{percent}%</span>
      </div>
    </ChartSectionCard>
  )
}
