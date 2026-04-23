import { AlertCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export function ChatErrorMessage({
  description,
  animate = false,
}: {
  description?: string
  animate?: boolean
}) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        'border-b1 bg-background dark:bg-layout rounded-[6px] border',
        animate
          ? 'animate-in fade-in-0 slide-in-from-bottom-3 duration-200'
          : ''
      )}
    >
      <div className='border-b1 flex items-center gap-2 border-b px-3 py-2'>
        <div className='flex size-5 shrink-0 items-center justify-center rounded-full bg-[#fff1f1] text-[#d14343]'>
          <AlertCircle className='size-3' strokeWidth={2.2} />
        </div>
        <div className='text-text-primary text-[14px] font-medium'>
          {t('page.modelExperience.message.replyFailed')}
        </div>
      </div>
      <div className='text-text-regular px-3 py-3 text-[13px] leading-5 whitespace-pre-line'>
        {description || t('page.modelExperience.message.replyFailedRetry')}
      </div>
    </div>
  )
}
