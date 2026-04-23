import * as React from 'react'

import { cn } from '@/lib/utils'

/**
 * 全局蒙版组件，统一遮罩颜色与开关动画。
 */
export const Mask = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(function Mask({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={cn(
        'fixed inset-0 bg-black/30',
        'data-[state=open]:animate-in data-[state=closed]:animate-out',
        'data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0',
        'duration-300',
        className
      )}
      {...props}
    />
  )
})
