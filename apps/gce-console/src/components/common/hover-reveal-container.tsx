import * as React from 'react'
import { cn } from '@/lib/utils'

type HoverRevealContainerProps = React.ComponentProps<'div'>

/**
 * 基于父级 `group` 的悬停显隐容器：
 * - 显示：从下向上位移 + 透明度 0 -> 1
 * - 隐藏：反向过渡
 */
export function HoverRevealContainer({ className, ...props }: HoverRevealContainerProps) {
  return (
    <div
      className={cn(
        'pointer-events-none translate-y-5 opacity-0 transition-all duration-300 ease-in-out',
        'group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100',
        'group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100',
        className
      )}
      {...props}
    />
  )
}
