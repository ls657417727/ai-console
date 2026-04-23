import { useEffect, useRef, useState } from 'react'
import { useDrag } from '@use-gesture/react'
import { cn } from '@/lib/utils'

export interface SwipeActionItem {
  key: string
  label: string
  className?: string
  onClick: () => void
}

interface SwipeActionRowProps {
  actions: SwipeActionItem[]
  actionWidth?: number
  children: React.ReactNode
  className?: string
  contentClassName?: string
  dragClassName?: string
  isOpen: boolean
  onOpenChange: (next: boolean) => void
}

/**
 * 将滑动偏移值限制在合法区间。
 */
function clampOffset(offset: number, maxOffset: number): number {
  return Math.min(0, Math.max(-maxOffset, offset))
}

/**
 * 根据释放时位移与速度判断最终开合状态。
 */
function resolveNextOpenState(
  offset: number,
  maxOffset: number,
  velocityX: number,
  directionX: number
): boolean {
  if (directionX < 0 && velocityX > 0.2) {
    return true
  }

  if (directionX > 0 && velocityX > 0.2) {
    return false
  }

  return Math.abs(offset) > maxOffset / 2
}

/**
 * 通用左滑操作容器，可用于会话列表等场景。
 */
export function SwipeActionRow({
  actions,
  actionWidth = 92,
  children,
  className,
  contentClassName,
  isOpen,
  dragClassName,
  onOpenChange,
}: SwipeActionRowProps) {
  const actionAreaWidth = actions.length * actionWidth
  const [offset, setOffset] = useState(isOpen ? -actionAreaWidth : 0)
  const [isDragging, setIsDragging] = useState(false)
  const startOffsetRef = useRef(isOpen ? -actionAreaWidth : 0)

  /**
   * 在外部开关状态变化时同步内容位移。
   */
  useEffect(() => {
    const nextOffset = isOpen ? -actionAreaWidth : 0
    setOffset(nextOffset)
    startOffsetRef.current = nextOffset
  }, [actionAreaWidth, isOpen])

  const bind = useDrag(
    /**
     * 处理横向拖拽并控制操作区显隐。
     */
    function handleDrag({
      first,
      last,
      movement: [moveX],
      velocity: [velocityX],
      direction: [directionX],
    }) {
      if (last === undefined) return setIsDragging(false)
      
      if (first) {
        startOffsetRef.current = offset
      }

      setIsDragging(!last)

      const nextOffset = clampOffset(
        startOffsetRef.current + moveX,
        actionAreaWidth
      )

      if (!last) {
        setOffset(nextOffset)
        return
      }

      const nextOpen = resolveNextOpenState(
        nextOffset,
        actionAreaWidth,
        velocityX,
        directionX
      )
      onOpenChange(nextOpen)
      setOffset(nextOpen ? -actionAreaWidth : 0)
    },
    {
      axis: 'x',
      filterTaps: true,
      pointer: { touch: true },
      rubberband: true,
    }
  )

  return (
    <div className={cn('relative overflow-hidden select-none', className)}>
      <div className='absolute inset-y-0 right-0 h-full overflow-hidden flex'>
        {actions.map((action) => (
          <button
            key={action.key}
            style={{ width: actionWidth }}
            className={cn(
              'h-full shrink-0 px-4 text-[14px] leading-5 text-white touch-manipulation',
              action.className,
            )}
            onTouchEnd={function handleActionTouchEnd(event) {
              event.preventDefault()
              event.stopPropagation()
              action.onClick()
            }}
            onClick={function handleActionClick(event) {
              event.preventDefault()
              event.stopPropagation()
              action.onClick()
            }}
          >
            {action.label}
          </button>
        ))}
      </div>

      <div
        {...bind()}
        className={cn(
          'relative z-[1] touch-pan-y bg-white will-change-transform select-none h-full',
          isDragging &&
            (dragClassName ??
              'cursor-grabbing bg-[#F5F8FF] shadow-[0_6px_18px_rgba(22,93,255,0.16)]'),
          contentClassName
        )}
        style={{
          transform: `translateX(${offset}px) scale(${isDragging ? 1.01 : 1})`,
          transition: isDragging ? 'none' : 'transform 180ms ease-out',
        }}
      >
        {children}
      </div>
    </div>
  )
}
