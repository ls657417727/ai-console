import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import aiLogo from '@/assets/imgs/ai-logo.png'
import { cn } from '@/lib/utils'
import type { DockSide, LauncherPosition } from '../launcher-layout'

/**
 * 悬浮球展示组件。
 * 仅负责渲染与事件透传，不处理业务状态。
 */
type GlobalAssistantLauncherProps = {
  launcherRef: RefObject<HTMLButtonElement | null>
  launcherSize: number
  launcherPos: LauncherPosition
  launcherCursor: string
  dockSide: DockSide
  isDragging: boolean
  onHoveringChange: (hovering: boolean) => void
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerCancel: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onClick: () => void
}

export const GlobalAssistantLauncher = ({
  launcherRef,
  launcherSize,
  launcherPos,
  launcherCursor,
  dockSide,
  isDragging,
  onHoveringChange,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClick,
}: GlobalAssistantLauncherProps) => {
  return (
    <button
      ref={launcherRef}
      type='button'
      aria-label='打开全局 AI 助手'
      className={cn(
        'global-assistant-launcher group fixed z-45 select-none rounded-full border border-white/70 bg-white p-[1px]',
        'shadow-[0_16px_38px_rgba(59,130,246,0.38)]',
        isDragging && 'is-dragging',
        dockSide === 'left' && 'dock-left',
        dockSide === 'right' && 'dock-right',
        dockSide === 'top' && 'dock-top',
        dockSide === 'bottom' && 'dock-bottom'
      )}
      style={{
        width: `${launcherSize}px`,
        height: `${launcherSize}px`,
        left: `${launcherPos.x}px`,
        top: `${launcherPos.y}px`,
        cursor: launcherCursor,
        willChange: 'transform,left,top',
      }}
      onMouseEnter={() => onHoveringChange(true)}
      onMouseLeave={() => onHoveringChange(false)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
    >
      <span className='global-assistant-launcher-body relative block h-full w-full overflow-hidden rounded-full transition-transform duration-300 group-hover:scale-[1.01] group-active:scale-[0.98]'>
        <img
          src={aiLogo}
          alt='AI助手'
          className='pointer-events-none h-full w-full rounded-full object-cover'
        />
      </span>
    </button>
  )
}
