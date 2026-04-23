import { useEffect, useRef, type ReactNode } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

type MessageCollapsibleCardProps = {
  icon: ReactNode
  title: ReactNode
  expanded: boolean
  onToggle: () => void
  children: ReactNode
  rightMeta?: ReactNode
  bodyClassName?: string
  wrapperClassName?: string
}

// MessageCollapsibleCard: 负责渲染 Message Collapsible Card 相关界面与交互。
export default function MessageCollapsibleCard({
  icon,
  title,
  expanded,
  onToggle,
  children,
  rightMeta,
  bodyClassName,
  wrapperClassName,
}: MessageCollapsibleCardProps) {
  const textRef = useRef<HTMLDivElement>(null)
  const collapseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (collapseTimerRef.current) {
      clearTimeout(collapseTimerRef.current)
      collapseTimerRef.current = null
    }

    if (expanded) {
      textRef.current?.classList.remove('w-0')
      textRef.current?.classList.add('w-auto')

      return
    }

    // 防抖：200ms 内状态再次变化则取消本次收起宽度切换
    collapseTimerRef.current = setTimeout(() => {
      textRef.current?.classList.remove('w-auto')
      textRef.current?.classList.add('w-0')

      collapseTimerRef.current = null
    }, 200)

    return () => {
      if (collapseTimerRef.current) {
        clearTimeout(collapseTimerRef.current)
        collapseTimerRef.current = null
      }
    }
  }, [expanded])
  return (
    <div
      className={cn(
        'mb-3 rounded-md bg-[#F5F6FB] px-3 py-2 text-sm dark:bg-muted inline-flex flex-col',

        wrapperClassName
      )}
    >
      <div className='inline-flex items-center gap-1 h-5 overflow-hidden'>
        {icon}
        <div className='min-w-0'>
          <button
            type='button'
            className='flex  cursor-pointer items-center justify-between gap-2 text-left text-foreground'
            onClick={(event) => {
              event.stopPropagation()
              onToggle()
            }}
          >
            <span className='inline-flex min-w-0 flex-1 items-center gap-1.5'>
              {title}

              <span className='inline-flex items-center text-muted-foreground mt-[2px]'>
                {expanded ? (
                  <ChevronDown className='size-4' />
                ) : (
                  <ChevronRight className='size-4' />
                )}
              </span>
            </span>
            {/* <span className='inline-flex shrink-0 items-center gap-2'>
              {rightMeta}

            </span> */}
          </button>
        </div>
      </div>
      <div
        ref={textRef}
        className={cn(
          //  w-[calc(100%-24px)]
          'relative grid transition-all duration-200 ease-in-out ml-6',
          expanded
            ? 'mt-[10px] grid-rows-[1fr] opacity-100'
            : 'mt-0 grid-rows-[0fr] opacity-0'
        )}
      >
        <div className='bg-[#E1E3EF] pointer-events-none absolute left-[-14.5px] top-0 h-full w-[1px]'></div>
        <div className='overflow-hidden'>
          <div
            className={cn(
              'whitespace-pre-wrap break-words text-[#999] dark:text-foreground/70',
              bodyClassName
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
