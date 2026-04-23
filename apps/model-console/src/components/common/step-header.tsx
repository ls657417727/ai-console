import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

export type StepHeaderItem = {
  key: number
  label: string
}

type StepHeaderProps = {
  steps: StepHeaderItem[]
  currentStep: number
  className?: string
  lineWidthClassName?: string
  lineClassName?: string
}

export function StepHeader({
  steps,
  currentStep,
  className,
  lineWidthClassName = 'flex-1 min-w-[16px]',
  lineClassName,
}: StepHeaderProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 mb-6 px-6 py-4 border border-black/10 rounded-[44px] bg-white mx-[100px] dark:border-white/15 dark:bg-layout',
        className,
      )}
    >
      {steps.map((item, idx) => {
        const isDone = currentStep > item.key
        const isActive = currentStep === item.key
        const circleClass = isDone
          ? 'bg-[#316DF2] dark:bg-[#4F75FF]'
          : isActive
            ? 'bg-[#316DF2] dark:bg-[#4F75FF]'
            : 'bg-[#999999] dark:bg-[#4B5563]'
        const labelClass = isActive
          ? 'text-[#22262B] font-medium dark:text-text-primary'
          : 'text-[#5F6873] font-normal dark:text-text-regular'
        const lineClass =
          currentStep > item.key ? 'bg-[#316DF2] dark:bg-[#4F75FF]' : 'bg-[#C0C7D1] dark:bg-[#2A3346]'
        return (
          <div key={item.key} className={cn("flex items-center gap-2", item.key === steps.length ? "" : 'flex-1')}>
            <div
              className={cn(
                'size-6 rounded-full flex items-center justify-center ring-1 ring-white shadow-[0_2px_8px_rgba(0,0,0,0.2)] dark:ring-white/20 dark:shadow-none',
                circleClass
              )}
            >
              {isDone ? (
                <Check size={12} className="text-white" strokeWidth={3} />
              ) : (
                <span className="text-[14px] leading-[1.4] font-medium text-white">{item.key}</span>
              )}
            </div>
            <span
              className={cn(
                'text-[16px] leading-[1.4] font-[PingFang SC] whitespace-nowrap shrink-0',
                labelClass,
              )}
            >
              {item.label}
            </span>
            {idx !== steps.length - 1 && (
              <div className={cn('mx-2 h-[1.5px]', lineWidthClassName, lineClass, lineClassName)} />
            )}
          </div>
        )
      })}
    </div>
  )
}

export default StepHeader
