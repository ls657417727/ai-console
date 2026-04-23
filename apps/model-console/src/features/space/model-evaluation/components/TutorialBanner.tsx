import { useState } from 'react'
import { ChevronUp, ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
// Images correctly moved to their specific domain directory
import tutorialStep1 from '@/assets/imgs/model-evaluation/tutorial-step-1.png'
import tutorialStep2 from '@/assets/imgs/model-evaluation/tutorial-step-2.png'
import tutorialStep3 from '@/assets/imgs/model-evaluation/tutorial-step-3.png'
import { cn } from '@/lib/utils'

export default function TutorialBanner() {
  const { t } = useTranslation()
  const [isExpanded, setIsExpanded] = useState(true)

  const steps = [
    {
      step: t('page.space.modelEvaluation.list.step1'),
      title: t('page.space.modelEvaluation.list.step1Title'),
      desc: t('page.space.modelEvaluation.list.step1Desc'),
      image: tutorialStep1,
    },
    {
      step: t('page.space.modelEvaluation.list.step2'),
      title: t('page.space.modelEvaluation.list.step2Title'),
      desc: t('page.space.modelEvaluation.list.step2Desc'),
      image: tutorialStep2,
    },
    {
      step: t('page.space.modelEvaluation.list.step3'),
      title: t('page.space.modelEvaluation.list.step3Title'),
      desc: t('page.space.modelEvaluation.list.step3Desc'),
      image: tutorialStep3,
    },
  ]

  return (
    <div className='flex w-full flex-col gap-[24px] px-4'>
      <div className='flex w-full items-center justify-between'>
        <div className='text-text-primary flex items-center text-[20px] leading-normal'>
          {t('page.space.modelEvaluation.list.title')}
        </div>
        <div
          className='text-text-regular flex cursor-pointer items-center gap-1 text-[14px]'
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <span>
            {isExpanded
              ? t('page.space.modelEvaluation.list.collapseTutorial')
              : t('page.space.modelEvaluation.list.expandTutorial')}
          </span>
          {isExpanded ? (
            <ChevronUp className='h-4 w-4' />
          ) : (
            <ChevronDown className='h-4 w-4' />
          )}
        </div>
      </div>

      <div
        className={cn(
          'grid w-full transition-all duration-300 ease-in-out',
          isExpanded
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0'
        )}
      >
        <div className='flex w-full flex-col items-end overflow-hidden'>
          <div className='bg-area grid w-full grid-cols-1 gap-6 rounded-[8px] px-[24px] pt-[16px] md:grid-cols-3'>
            {steps.map((item, index) => (
              <div key={index} className='flex h-[139px] w-full min-w-0 gap-4'>
                <div className='flex min-w-0 flex-1 flex-col items-start pb-[16px]'>
                  <div className='mt-2 flex w-full flex-col gap-3'>
                    <p className='text-text-hint text-[12px]'>{item.step}</p>
                    <div className='flex w-full min-w-0 flex-col gap-1'>
                      <p className='text-text-primary truncate text-[16px] font-medium'>
                        {item.title}
                      </p>
                      <p className='text-text-regular hover:text-primary line-clamp-3 text-[13px] leading-snug transition-all duration-300'>
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </div>
                <div className='bg-background dark:bg-layout group relative h-full w-[110px] shrink-0 overflow-hidden rounded-t-[8px] lg:w-[120px]'>
                  <img
                    src={item.image}
                    alt={item.title}
                    className='absolute top-1/2 left-1/2 h-[160px] w-full -translate-x-1/2 -translate-y-1/2 object-cover transition-transform duration-500 group-hover:scale-110'
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
