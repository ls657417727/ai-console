import { useMemo, type CSSProperties, type HTMLAttributes } from 'react'
import { useSidebar } from '@gce/ui'
import { cn } from '@/lib/utils'
import { useLayout } from '@/context/layout-provider'

type FixedActionBarProps = HTMLAttributes<HTMLDivElement> & {
  /** 与主内容区保持的左右间距，默认 0 */
  pagePadding?: string
}

export function FixedActionBar({
  children,
  className,
  style,
  pagePadding = '0rem',
  ...rest
}: FixedActionBarProps) {
  const { state: sidebarState } = useSidebar()
  const { collapsible } = useLayout()

  const actionBarStyle = useMemo<CSSProperties>(() => {
    const sidebarWidth =
      sidebarState === 'collapsed'
        ? (collapsible === 'icon' ? 'var(--sidebar-width-icon)' : '0px')
        : 'var(--sidebar-width)'

    return {
      left: `calc(${sidebarWidth} + ${pagePadding})`,
      right: pagePadding,
      ...style,
    }
  }, [collapsible, pagePadding, sidebarState, style])

  return (
    <div
      className={cn(
        'transition-all shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)] bg-background fixed bottom-0 py-4 flex items-center justify-center gap-x-2',
        className,
      )}
      style={actionBarStyle}
      {...rest}
    >
      {children}
    </div>
  )
}

export default FixedActionBar
