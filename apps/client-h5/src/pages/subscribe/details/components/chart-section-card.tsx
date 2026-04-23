import type { PropsWithChildren } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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
    <Card
      className={cn(
        'rounded-[8px] border-0 bg-[#FCFDFE] shadow-none',
        className
      )}
    >
      <CardHeader className='space-y-2 p-4 pb-0'>
        <div className='flex items-center gap-2'>
          <span className='h-4 w-[3px] rounded-full bg-[#165DFF]' />
          <CardTitle className='text-[16px] font-medium text-[#22262B]'>
            {title}
          </CardTitle>
        </div>
        <p className='pl-[11px] text-[14px] leading-6 text-[#5F6873]'>
          {description}
        </p>
      </CardHeader>
      <CardContent className={cn('p-4', contentClassName)}>{children}</CardContent>
    </Card>
  )
}
