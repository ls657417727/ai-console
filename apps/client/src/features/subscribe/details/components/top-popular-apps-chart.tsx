import { TOP_POPULAR_APPS } from '../constants'
import ChartSectionCard from './chart-section-card'

export default function TopPopularAppsChart() {
  const axisTicks = [0, 10, 20, 30, 40, 50]

  return (
    <ChartSectionCard
      title={TOP_POPULAR_APPS.title}
      description={TOP_POPULAR_APPS.description}
      contentClassName='relative'
    >
      <div className='mb-4 inline-flex items-center gap-1 rounded-full border border-[#E1E3EF] px-2 py-1 text-[12px] leading-none dark:border-white/10'>
        <span className='bg-primary size-[8px] rounded-[2px]' />
        <span>{TOP_POPULAR_APPS.legend}</span>
      </div>

      <div className='pl-[2px]'>
        <div className='relative'>
          <div className='absolute inset-y-0 right-0 left-[116px]'>
            {axisTicks.slice(1).map((tick) => (
              <div
                key={tick}
                className='absolute top-0 bottom-0 border-l border-dashed border-[#DCE7FA] dark:border-white/10'
                style={{ left: `${(tick / TOP_POPULAR_APPS.max) * 100}%` }}
              />
            ))}
          </div>

          <div className='relative flex flex-col gap-2.5'>
            {TOP_POPULAR_APPS.items.map((item) => (
              <div key={item.label} className='flex items-center gap-3'>
                <div className='text-text-regular w-[104px] shrink-0 truncate text-[12px] leading-4'>
                  {item.label}
                </div>

                <div className='flex-1'>
                  <div
                    className='h-4 rounded-r-[2px] bg-[#1783FF]'
                    style={{
                      width: `${(item.value / TOP_POPULAR_APPS.max) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className='text-text-regular mt-3 ml-[117px] flex justify-between text-[12px] leading-none'>
          {axisTicks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
      </div>
    </ChartSectionCard>
  )
}
