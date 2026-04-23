import type { PropsWithChildren } from 'react'
import { cn } from '@/lib/utils'

type ChartSectionCardProps = PropsWithChildren<{
  title: string
  description: string
  className?: string
  contentClassName?: string
}>

export default function ChartSectionCard({
  title,
  description,
  className,
  contentClassName,
  children,
}: ChartSectionCardProps) {
  return (
    <article
      className={cn(
        'bg-background rounded-[8px] border border-white/70 p-4 shadow-[0_8px_20px_rgba(79,117,255,0.06)] dark:border-white/8 dark:bg-[linear-gradient(180deg,rgba(27,34,47,0.94)_0%,rgba(20,26,37,0.96)_100%)]',
        className
      )}
    >
      <header className='mb-4'>
        <div className='mb-1 flex items-center gap-2'>
          <span className='bg-primary h-4 w-[3px] rounded-full' />
          <h3 className='text-[16px] leading-6 font-[600]'>{title}</h3>
        </div>
        <p className='text-text-regular pl-[11px] text-[14px] leading-5'>
          {description}
        </p>
      </header>

      <div className={contentClassName}>{children}</div>
    </article>
  )
}
