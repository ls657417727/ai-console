import { useTranslation } from 'react-i18next'
import { TOP_USER_USAGE } from '../constants'
import ChartSectionCard from './chart-section-card'

export default function TopAppUsageChart() {
  const { t } = useTranslation()
  const ticks = [50, 40, 30, 20, 10, 0]
  const heightPercent = (TOP_USER_USAGE.value / TOP_USER_USAGE.max) * 100

  return (
    <ChartSectionCard
      title={TOP_USER_USAGE.title}
      description={TOP_USER_USAGE.description}
      contentClassName='relative'
    >
      <div className='mb-4 inline-flex items-center gap-1 rounded-full border border-[#E1E3EF] px-2 py-1 text-[12px] leading-none dark:border-white/10'>
        <span className='size-[8px] rounded-[2px] bg-[#489DFF]' />
        <span>{t('subscribe.appClickCount')}</span>
      </div>

      <div className='flex h-[220px] items-stretch gap-2'>
        <div className='text-text-regular flex w-8 shrink-0 flex-col justify-between pt-2 pb-6 text-right text-[12px] leading-none'>
          {ticks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>

        <div className='relative flex-1 pb-6'>
          <div className='absolute inset-x-0 top-2 bottom-6'>
            {ticks.slice(0, -1).map((tick) => (
              <div
                key={tick}
                className='absolute right-0 left-0 border-t border-dashed border-[#DCE7FA] dark:border-white/10'
                style={{
                  top: `${((TOP_USER_USAGE.max - tick) / TOP_USER_USAGE.max) * 100}%`,
                }}
              />
            ))}
          </div>

          <div className='relative flex h-full items-end justify-center'>
            <div
              className='w-[78%] rounded-t-[2px] bg-[#1783FF]'
              style={{ height: `calc(${heightPercent}% - 6px)` }}
            />
          </div>

          <div className='text-text-regular absolute inset-x-0 bottom-0 text-center text-[12px] leading-none'>
            {TOP_USER_USAGE.label}
          </div>
        </div>
      </div>
    </ChartSectionCard>
  )
}
