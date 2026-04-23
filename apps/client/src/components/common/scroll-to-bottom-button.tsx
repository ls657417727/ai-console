import { ArrowDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import TooltipComp from './tooltip'

type ScrollToBottomButtonProps = {
  visible: boolean
  onClick: () => void
  className?: string
  ariaLabel?: string
}

export default function ScrollToBottomButton({
  visible,
  onClick,
  className,
  ariaLabel,
}: ScrollToBottomButtonProps) {
  return (
    <TooltipComp content={ariaLabel}>
      <button
        type='button'
        aria-label={ariaLabel}
        title={ariaLabel}
        onClick={onClick}
        className={cn(
          'border-border/70 bg-background/95 text-foreground hover:text-primary focus-visible:ring-ring absolute z-20 inline-flex size-9 items-center justify-center rounded-full border backdrop-blur transition-all duration-200 focus-visible:outline-none focus-visible:ring-2',
          visible
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-2 opacity-0',
          className
        )}
      >
        <ArrowDown className='size-4' />
      </button>
    </TooltipComp>

  )
}
