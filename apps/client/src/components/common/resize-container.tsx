import React, { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, FC, ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface ResizeContainerProps {
  children?: ReactNode
  className?: string
  style?: CSSProperties
  minItemWidth?: number
  gap?: number
  minColumns?: number
  maxColumns?: number
  scrollable?: boolean
  top?: number
  bottom?: number
  enableTopLoad?: boolean
  enableBottomLoad?: boolean
  onScrollLoadTop?: () => void | Promise<void>
  onScrollLoadBottom?: () => void | Promise<void>
  onPageCapacityChange?: (e:{count: number, columns: number,rows:number}) => void
}

const ResizeContainer: FC<ResizeContainerProps> = ({
  children,
  className,
  style,
  minItemWidth = 280,
  gap = 16,
  minColumns = 1,
  maxColumns = Number.POSITIVE_INFINITY,
  scrollable = false,
  top = 24,
  bottom = 24,
  enableTopLoad = false,
  enableBottomLoad = false,
  onScrollLoadTop,
  onScrollLoadBottom,
  onPageCapacityChange,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [columns, setColumns] = useState(0)
  const topLoadingRef = useRef(false)
  const bottomLoadingRef = useRef(false)
  const lastCapacityRef = useRef(0)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return

    const calcColumns = () => {
      const width = container.clientWidth
      
      if (!width) return

      const raw = Math.floor((width + gap) / (minItemWidth + gap))
      const nextColumns = Math.max(
        minColumns,
        Math.min(maxColumns, raw > 0 ? raw : 1)
      )
      setColumns((prev) => (prev === nextColumns ? prev : nextColumns))
    }

     
    calcColumns()

    const observer = new ResizeObserver(() => {
      calcColumns()
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [gap, maxColumns, minColumns, minItemWidth])

  const handleScroll = async () => {
    const container = containerRef.current
    if (!container) return

    if (
      enableTopLoad &&
      onScrollLoadTop &&
      container.scrollTop <= top &&
      !topLoadingRef.current
    ) {
      topLoadingRef.current = true
      try {
        await onScrollLoadTop()
      } finally {
        topLoadingRef.current = false
      }
    }

    const distanceToBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight

    if (
      enableBottomLoad &&
      onScrollLoadBottom &&
      distanceToBottom <= bottom &&
      !bottomLoadingRef.current
    ) {
      bottomLoadingRef.current = true
      try {
        await onScrollLoadBottom()
      } finally {
        bottomLoadingRef.current = false
      }
    }
  }

  useEffect(() => {
    if (!onPageCapacityChange || !columns) return

    const calcPageCapacity = () => {
      const container = containerRef.current
      if (!container) return

      const firstItem = container.firstElementChild as HTMLElement | null
      if (!firstItem) return

      const itemHeight = firstItem.offsetHeight
      if (!itemHeight) return

      const rect = container.getBoundingClientRect()
      const visibleHeight = scrollable
        ? container.clientHeight
        : Math.max(0, window.innerHeight - Math.max(rect.top, 0))

      if (!visibleHeight) return

      const rows = Math.max(1, Math.floor((visibleHeight + gap) / (itemHeight + gap)))
      const capacity = Math.max(columns, rows * columns)

      if (capacity !== lastCapacityRef.current) {
        lastCapacityRef.current = capacity
        onPageCapacityChange({count: capacity, columns,rows})
      }
    }

    const raf = window.requestAnimationFrame(calcPageCapacity)
    window.addEventListener('resize', calcPageCapacity)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', calcPageCapacity)
    }
  }, [children, columns, gap, onPageCapacityChange, scrollable])

  return (
   <div
      ref={containerRef}
      className={cn('grid w-full', className,columns ? '' : 'opacity-0')}
      onScroll={scrollable ? () => void handleScroll() : undefined}
      style={{
        ...style,
        gap: `${gap}px`,
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        overflowY: scrollable ? 'auto' : style?.overflowY,
      }}
    >
      {children}
    </div>
  )
}

export default memo(ResizeContainer)
