import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { PANEL_ANIMATION_MS } from '../constants'
import {
  DRAG_TRIGGER_DISTANCE,
  LAUNCHER_SIZE,
  applyDockSide,
  clampLauncherPos,
  getDefaultLauncherPos,
  getPanelPlacement,
  getSnapResult,
  getViewportSize,
  type DockSide,
  type LauncherPosition,
  type ViewportSize,
} from '../launcher-layout'

/**
 * 悬浮球交互状态管理：
 * 1) 管理开关、拖拽、吸附与视口变化；
 * 2) 管理面板 mount/visible 动画态；
 * 3) 输出 UI 层可直接绑定的事件处理器与样式。
 */
type DragMeta = {
  pointerId: number
  startClientX: number
  startClientY: number
  startX: number
  startY: number
  moved: boolean
}

type UseAssistantLauncherStateParams = {
  onBeforeClose?: () => void
}

export const useAssistantLauncherState = ({
  onBeforeClose,
}: UseAssistantLauncherStateParams = {}) => {
  const launcherRef = useRef<HTMLButtonElement | null>(null)
  const suppressClickRef = useRef(false)
  const dragMetaRef = useRef<DragMeta | null>(null)
  const openRef = useRef(false)
  const dockSideRef = useRef<DockSide>('none')
  const panelUnmountTimerRef = useRef<number | null>(null)

  const [open, setOpen] = useState(false)
  const [panelMounted, setPanelMounted] = useState(false)
  const [panelVisible, setPanelVisible] = useState(false)
  const [viewport, setViewport] = useState<ViewportSize>(() =>
    getViewportSize()
  )
  const [launcherPos, setLauncherPos] = useState<LauncherPosition>(() =>
    getDefaultLauncherPos(getViewportSize())
  )
  const [dockSide, setDockSide] = useState<DockSide>('none')
  const [isDragging, setIsDragging] = useState(false)
  const [hovering, setHovering] = useState(false)

  useEffect(() => {
    openRef.current = open
  }, [open])

  useEffect(() => {
    dockSideRef.current = dockSide
  }, [dockSide])

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (panelUnmountTimerRef.current !== null) {
      window.clearTimeout(panelUnmountTimerRef.current)
      panelUnmountTimerRef.current = null
    }

    if (open) {
      setPanelMounted(true)
      window.requestAnimationFrame(() => {
        setPanelVisible(true)
      })
      return
    }

    setPanelVisible(false)
    panelUnmountTimerRef.current = window.setTimeout(() => {
      setPanelMounted(false)
      panelUnmountTimerRef.current = null
    }, PANEL_ANIMATION_MS)
  }, [open])

  useEffect(() => {
    return () => {
      if (typeof window === 'undefined') return
      if (panelUnmountTimerRef.current !== null) {
        window.clearTimeout(panelUnmountTimerRef.current)
        panelUnmountTimerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleResize = () => {
      const nextViewport = getViewportSize()
      setViewport(nextViewport)
      setLauncherPos((prev) =>
        applyDockSide(prev, dockSideRef.current, nextViewport)
      )
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  const closePanel = useCallback(() => {
    onBeforeClose?.()
    setOpen(false)
  }, [onBeforeClose])

  const openPanel = useCallback(() => {
    setOpen(true)
  }, [])

  const finalizeLauncherDrag = useCallback(
    (event?: ReactPointerEvent<HTMLButtonElement>) => {
      const dragMeta = dragMetaRef.current
      if (!dragMeta) return
      if (event && dragMeta.pointerId !== event.pointerId) return

      if (event) {
        try {
          event.currentTarget.releasePointerCapture(event.pointerId)
        } catch {
          // 某些浏览器/边界场景会抛错，忽略即可
        }
      }

      if (dragMeta.moved) {
        const nextPosition = event
          ? clampLauncherPos(
              {
                x: dragMeta.startX + (event.clientX - dragMeta.startClientX),
                y: dragMeta.startY + (event.clientY - dragMeta.startClientY),
              },
              viewport
            )
          : clampLauncherPos(launcherPos, viewport)
        const snapped = getSnapResult(nextPosition, viewport)
        setLauncherPos(snapped.position)
        setDockSide(snapped.dockSide)
      } else {
        setLauncherPos(
          clampLauncherPos({ x: dragMeta.startX, y: dragMeta.startY }, viewport)
        )
      }

      dragMetaRef.current = null
      setIsDragging(false)
    },
    [launcherPos, viewport]
  )

  const handleLauncherPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)
      dragMetaRef.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startX: launcherPos.x,
        startY: launcherPos.y,
        moved: false,
      }
      suppressClickRef.current = false
      setIsDragging(true)
    },
    [launcherPos.x, launcherPos.y]
  )

  const handleLauncherPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const dragMeta = dragMetaRef.current
      if (!dragMeta || dragMeta.pointerId !== event.pointerId) return
      const dx = event.clientX - dragMeta.startClientX
      const dy = event.clientY - dragMeta.startClientY
      const movedDistance = Math.hypot(dx, dy)
      const nextPosition = clampLauncherPos(
        {
          x: dragMeta.startX + dx,
          y: dragMeta.startY + dy,
        },
        viewport
      )

      if (!dragMeta.moved && movedDistance > DRAG_TRIGGER_DISTANCE) {
        // 发生真实拖拽后，阻止 click 事件触发“开关面板”。
        dragMeta.moved = true
        suppressClickRef.current = true
        setDockSide('none')
        if (openRef.current) {
          closePanel()
        }
      }

      if (dragMeta.moved) {
        setLauncherPos(nextPosition)
      }
    },
    [closePanel, viewport]
  )

  const handleLauncherPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      finalizeLauncherDrag(event)
    },
    [finalizeLauncherDrag]
  )

  const handleLauncherPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      finalizeLauncherDrag(event)
    },
    [finalizeLauncherDrag]
  )

  const handleLauncherClick = useCallback(() => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    if (openRef.current) {
      closePanel()
      return
    }
    openPanel()
  }, [closePanel, openPanel])

  const launcherCursor = isDragging ? 'grabbing' : hovering ? 'grab' : 'pointer'
  const panelStyle = useMemo(
    () => getPanelPlacement({ launcherPos, dockSide, viewport }),
    [dockSide, launcherPos, viewport]
  )

  return {
    launcherRef,
    open,
    panelMounted,
    panelVisible,
    launcherPos,
    dockSide,
    isDragging,
    hovering,
    launcherCursor,
    panelStyle,
    setHovering,
    closePanel,
    openPanel,
    handleLauncherPointerDown,
    handleLauncherPointerMove,
    handleLauncherPointerUp,
    handleLauncherPointerCancel,
    handleLauncherClick,
    launcherSize: LAUNCHER_SIZE,
  }
}
