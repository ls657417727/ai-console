import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@gce/ui'
import { cn } from '@/lib/utils'

type PurpleButtonProps = ComponentProps<typeof Button> & {
  isActive?: boolean
  /**需要开启isActive */
  gradation?: boolean

  children: ReactNode
}

export default function PurpleButton({
  isActive = false,
  className,
  children,
  type = 'button',
  variant = 'ghost',
  gradation = false,
  ...props
}: PurpleButtonProps) {
  return (
    <Button
      type={type}
      variant={variant}
      className={cn(
        'rounded-[4px] px-4 py-1.5 text-[14px] font-[500] transition',
        isActive
          ? `bg-[linear-gradient(232.65deg,#9091FF_14.46%,#4F75FF_85.54%)] ${gradation && 'bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]'} text-white shadow-[0_2px_16px_rgba(38,126,240,0.20)] hover:text-white hover:opacity-95`
          : 'dark:bg-layout bg-[rgba(182,188,199,0.20)] hover:bg-[#EEF3FA] dark:hover:bg-white/10',
        className
      )}
      {...props}
    >
      {children}
    </Button>
  )
}
