import type { ReactNode } from 'react'
import { Button } from '@gce/ui'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ChatHeader({
  headerLabel,
  modelName,
  modelIcon,
  modelControl,
  onModelClick,
  trailing,
  height,
  className,
}: {
  headerLabel: ReactNode
  modelName: ReactNode
  modelIcon?: ReactNode
  modelControl?: ReactNode
  onModelClick?: () => void
  trailing?: ReactNode
  height?: number | string
  className?: string
}) {
  return (
    <div
      className={cn(
        'border-b1 flex items-center justify-between border-b px-3',
        className
      )}
      style={{ height }}
    >
      <div className='flex min-w-0 items-center gap-3'>
        <span className='text-text-primary shrink-0 text-[16px] font-medium'>
          {headerLabel}
        </span>
        {modelControl ? (
          modelControl
        ) : (
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={onModelClick}
            className='text-text-primary hover:bg-layout flex min-w-0 items-center gap-2 rounded-[6px] border border-transparent px-2 py-1 text-[14px] transition-colors'
          >
            {modelIcon ? (
              <span className='flex size-5 shrink-0 items-center justify-center rounded-full bg-[linear-gradient(135deg,#eef2ff_0%,#d4d9ff_100%)] text-[#5d62ff] dark:bg-[linear-gradient(135deg,#253252_0%,#1b2440_100%)]'>
                {modelIcon}
              </span>
            ) : null}
            <span className='truncate'>{modelName}</span>
            <ChevronDown className='text-text-regular size-4 shrink-0' />
          </Button>
        )}
      </div>
      <div className='shrink-0'>{trailing}</div>
    </div>
  )
}
