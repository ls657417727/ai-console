import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ThinkingPanel({
  title,
  content,
  trailing,
  loading = false,
  animate = false,
  collapsible = false,
  defaultCollapsed = false,
  autoCollapseOnComplete = false,
}: {
  title?: ReactNode
  content: ReactNode
  trailing?: ReactNode
  loading?: boolean
  animate?: boolean
  collapsible?: boolean
  defaultCollapsed?: boolean
  autoCollapseOnComplete?: boolean
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed)
  const wasLoadingRef = useRef(loading)

  useEffect(() => {
    if (!collapsible) {
      setCollapsed(false)
      return
    }

    if (loading) {
      setCollapsed(false)
    } else if (wasLoadingRef.current && autoCollapseOnComplete) {
      setCollapsed(true)
    }

    wasLoadingRef.current = loading
  }, [autoCollapseOnComplete, collapsible, loading])

  const toggleCollapsed = () => {
    if (!collapsible) return
    setCollapsed((previous) => !previous)
  }

  return (
    <div
      data-loading={loading ? '1' : '0'}
      className={cn(
        'border-b1 dark:bg-layout rounded-[6px] border bg-[#f8faff]',
        animate
          ? 'animate-in fade-in-0 slide-in-from-bottom-2 duration-200'
          : ''
      )}
    >
      <div className='border-b1 flex items-center justify-between gap-3 border-b px-3 py-2'>
        <div className='text-text-primary flex min-w-0 items-center gap-2 text-[14px] font-medium'>
          {title}
        </div>
        <div className='flex shrink-0 items-center gap-2'>
          {trailing ? <div className='shrink-0'>{trailing}</div> : null}
          {collapsible ? (
            <button
              type='button'
              onClick={toggleCollapsed}
              className='text-text-hint hover:text-text-regular inline-flex size-7 items-center justify-center rounded-[4px] transition-colors hover:bg-[#eef3fb] dark:hover:bg-[#253252]'
            >
              {collapsed ? (
                <Maximize2 className='size-4' strokeWidth={2} />
              ) : (
                <Minimize2 className='size-4' strokeWidth={2} />
              )}
            </button>
          ) : null}
        </div>
      </div>
      {!collapsed ? (
        <div className='text-text-regular px-3 py-3 text-[13px] leading-5 whitespace-pre-line'>
          {content}
        </div>
      ) : null}
    </div>
  )
}
