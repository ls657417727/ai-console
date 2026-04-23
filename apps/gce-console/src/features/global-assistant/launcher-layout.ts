import type { CSSProperties } from 'react'

/**
 * 悬浮球与面板布局计算。
 * 输入：当前视口、悬浮球坐标、吸附边。
 * 输出：悬浮球新坐标与面板样式，不涉及 React 状态。
 */

export type DockSide = 'left' | 'right' | 'top' | 'bottom' | 'none'

export type LauncherPosition = {
  x: number
  y: number
}

export type ViewportSize = {
  width: number
  height: number
}

type PanelSize = {
  width: number
  height: number
}

export const LAUNCHER_SIZE = 48
export const DEFAULT_OFFSET = 24
export const SCREEN_MARGIN = 12
export const DIALOG_GAP = 16
export const SNAP_THRESHOLD = 60
export const DRAG_TRIGGER_DISTANCE = 3
export const MOBILE_BREAKPOINT = 768
export const PANEL_MAX_WIDTH = 430
export const PANEL_MAX_HEIGHT = 900
export const PANEL_DESKTOP_HEIGHT_RATIO = 0.85
export const PANEL_DESKTOP_WIDTH_GUTTER = 32
export const PANEL_MOBILE_HEIGHT_RATIO = 0.74
export const PANEL_MOBILE_MIN_HEIGHT = 240
export const LAUNCHER_PANEL_SAFE_GAP = 8

const clampValue = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max)

export const getViewportSize = (): ViewportSize => {
  if (typeof window === 'undefined') return { width: 0, height: 0 }
  return { width: window.innerWidth, height: window.innerHeight }
}

export const clampLauncherPos = (
  position: LauncherPosition,
  viewport: ViewportSize
): LauncherPosition => {
  const maxX = Math.max(0, viewport.width - LAUNCHER_SIZE)
  const maxY = Math.max(0, viewport.height - LAUNCHER_SIZE)
  return {
    x: clampValue(position.x, 0, maxX),
    y: clampValue(position.y, 0, maxY),
  }
}

export const applyDockSide = (
  position: LauncherPosition,
  side: DockSide,
  viewport: ViewportSize
): LauncherPosition => {
  const clamped = clampLauncherPos(position, viewport)
  const rightEdge = Math.max(0, viewport.width - LAUNCHER_SIZE)
  const bottomEdge = Math.max(0, viewport.height - LAUNCHER_SIZE)

  if (side === 'left') return { x: 0, y: clamped.y }
  if (side === 'right') return { x: rightEdge, y: clamped.y }
  if (side === 'top') return { x: clamped.x, y: 0 }
  if (side === 'bottom') return { x: clamped.x, y: bottomEdge }
  return clamped
}

export const getSnapResult = (
  position: LauncherPosition,
  viewport: ViewportSize
): { position: LauncherPosition; dockSide: DockSide } => {
  const clamped = clampLauncherPos(position, viewport)
  const rightEdge = Math.max(0, viewport.width - LAUNCHER_SIZE)
  const bottomEdge = Math.max(0, viewport.height - LAUNCHER_SIZE)
  const distLeft = clamped.x
  const distRight = rightEdge - clamped.x
  const distTop = clamped.y
  const distBottom = bottomEdge - clamped.y
  const minDist = Math.min(distLeft, distRight, distTop, distBottom)

  if (minDist >= SNAP_THRESHOLD) {
    return { position: clamped, dockSide: 'none' }
  }

  if (minDist === distLeft) {
    return { position: { x: 0, y: clamped.y }, dockSide: 'left' }
  }
  if (minDist === distRight) {
    return { position: { x: rightEdge, y: clamped.y }, dockSide: 'right' }
  }
  if (minDist === distTop) {
    return { position: { x: clamped.x, y: 0 }, dockSide: 'top' }
  }
  return { position: { x: clamped.x, y: bottomEdge }, dockSide: 'bottom' }
}

export const getDefaultLauncherPos = (viewport: ViewportSize): LauncherPosition =>
  clampLauncherPos(
    {
      x: viewport.width - LAUNCHER_SIZE - DEFAULT_OFFSET,
      y: viewport.height - LAUNCHER_SIZE - DEFAULT_OFFSET,
    },
    viewport
  )

const getDesktopPanelSize = (viewport: ViewportSize): PanelSize => ({
  width: Math.min(
    PANEL_MAX_WIDTH,
    Math.max(0, viewport.width - PANEL_DESKTOP_WIDTH_GUTTER)
  ),
  height: Math.min(
    PANEL_MAX_HEIGHT,
    Math.max(0, viewport.height * PANEL_DESKTOP_HEIGHT_RATIO)
  ),
})

const getMobilePanelSize = (viewport: ViewportSize): PanelSize => {
  const maxHeight = Math.max(
    PANEL_MOBILE_MIN_HEIGHT,
    viewport.height - SCREEN_MARGIN * 2
  )
  return {
    width: Math.max(0, viewport.width - SCREEN_MARGIN * 2),
    height: Math.min(viewport.height * PANEL_MOBILE_HEIGHT_RATIO, maxHeight),
  }
}

/**
 * 计算面板弹出位置。
 * 规则：
 * 1) 移动端固定底部区域；
 * 2) 桌面端按“左右优先/上下兜底”生成候选；
 * 3) 优先选择与悬浮球重叠面积最小、再比较溢出最小的位置。
 */
export const getPanelPlacement = ({
  launcherPos,
  dockSide,
  viewport,
}: {
  launcherPos: LauncherPosition
  dockSide: DockSide
  viewport: ViewportSize
}): CSSProperties => {
  if (!viewport.width || !viewport.height) {
    const fallback: PanelSize = { width: PANEL_MAX_WIDTH, height: PANEL_MAX_HEIGHT }
    return {
      right: `${DEFAULT_OFFSET}px`,
      bottom: `${LAUNCHER_SIZE + DIALOG_GAP + DEFAULT_OFFSET}px`,
      width: `${fallback.width}px`,
      height: `${fallback.height}px`,
      transformOrigin: 'right bottom',
    }
  }

  if (viewport.width < MOBILE_BREAKPOINT) {
    const panelSize = getMobilePanelSize(viewport)
    const top = Math.max(
      SCREEN_MARGIN,
      viewport.height - SCREEN_MARGIN - panelSize.height
    )
    return {
      left: `${SCREEN_MARGIN}px`,
      top: `${top}px`,
      width: `${panelSize.width}px`,
      height: `${panelSize.height}px`,
      transformOrigin: 'center bottom',
    }
  }

  const panelSize = getDesktopPanelSize(viewport)
  const launcherCenterX = launcherPos.x + LAUNCHER_SIZE / 2
  const launcherCenterY = launcherPos.y + LAUNCHER_SIZE / 2
  const minLeft = SCREEN_MARGIN
  const maxLeft = Math.max(
    SCREEN_MARGIN,
    viewport.width - panelSize.width - SCREEN_MARGIN
  )
  const minTop = SCREEN_MARGIN
  const maxTop = Math.max(
    SCREEN_MARGIN,
    viewport.height - panelSize.height - SCREEN_MARGIN
  )
  const horizontalSide = launcherCenterX >= viewport.width / 2 ? 'left' : 'right'
  const verticalSide = launcherCenterY >= viewport.height / 2 ? 'top' : 'bottom'
  const oppositeHorizontal = horizontalSide === 'left' ? 'right' : 'left'
  const oppositeVertical = verticalSide === 'top' ? 'bottom' : 'top'
  const launcherSafeLeft = launcherPos.x - LAUNCHER_PANEL_SAFE_GAP
  const launcherSafeTop = launcherPos.y - LAUNCHER_PANEL_SAFE_GAP
  const launcherSafeRight = launcherPos.x + LAUNCHER_SIZE + LAUNCHER_PANEL_SAFE_GAP
  const launcherSafeBottom = launcherPos.y + LAUNCHER_SIZE + LAUNCHER_PANEL_SAFE_GAP

  const candidateOrder: Array<'left' | 'right' | 'top' | 'bottom'> = (() => {
    if (dockSide === 'left') return ['right', verticalSide, oppositeVertical, 'left']
    if (dockSide === 'right') return ['left', verticalSide, oppositeVertical, 'right']
    if (dockSide === 'top') return ['bottom', horizontalSide, oppositeHorizontal, 'top']
    if (dockSide === 'bottom') return ['top', horizontalSide, oppositeHorizontal, 'bottom']
    return [horizontalSide, oppositeHorizontal, verticalSide, oppositeVertical]
  })()

  const getCandidate = (
    side: 'left' | 'right' | 'top' | 'bottom'
  ): {
    left: number
    top: number
    originX: 'left' | 'right' | 'center'
    originY: 'top' | 'bottom' | 'center'
  } => {
    if (side === 'left') {
      return {
        left: launcherPos.x - panelSize.width - DIALOG_GAP,
        top: launcherCenterY - panelSize.height / 2,
        originX: 'right',
        originY: 'center',
      }
    }
    if (side === 'right') {
      return {
        left: launcherPos.x + LAUNCHER_SIZE + DIALOG_GAP,
        top: launcherCenterY - panelSize.height / 2,
        originX: 'left',
        originY: 'center',
      }
    }
    if (side === 'top') {
      return {
        left: launcherCenterX - panelSize.width / 2,
        top: launcherPos.y - panelSize.height - DIALOG_GAP,
        originX: 'center',
        originY: 'bottom',
      }
    }
    return {
      left: launcherCenterX - panelSize.width / 2,
      top: launcherPos.y + LAUNCHER_SIZE + DIALOG_GAP,
      originX: 'center',
      originY: 'top',
    }
  }

  const candidates = candidateOrder.map((side, index) => {
    const candidate = getCandidate(side)
    const overflowLeft = Math.max(0, minLeft - candidate.left)
    const overflowRight = Math.max(0, candidate.left - maxLeft)
    const overflowTop = Math.max(0, minTop - candidate.top)
    const overflowBottom = Math.max(0, candidate.top - maxTop)
    const left = clampValue(candidate.left, minLeft, maxLeft)
    const top = clampValue(candidate.top, minTop, maxTop)
    const right = left + panelSize.width
    const bottom = top + panelSize.height
    const overlapWidth = Math.max(
      0,
      Math.min(right, launcherSafeRight) - Math.max(left, launcherSafeLeft)
    )
    const overlapHeight = Math.max(
      0,
      Math.min(bottom, launcherSafeBottom) - Math.max(top, launcherSafeTop)
    )
    return {
      ...candidate,
      index,
      overflow: overflowLeft + overflowRight + overflowTop + overflowBottom,
      overlapArea: overlapWidth * overlapHeight,
      left,
      top,
    }
  })

  const best = candidates.reduce((current, candidate) => {
    if (candidate.overlapArea < current.overlapArea) return candidate
    if (
      candidate.overlapArea === current.overlapArea &&
      candidate.overflow < current.overflow
    ) {
      return candidate
    }
    if (candidate.overflow === current.overflow && candidate.index < current.index) {
      return candidate
    }
    return current
  })

  return {
    left: `${best.left}px`,
    top: `${best.top}px`,
    width: `${panelSize.width}px`,
    height: `${panelSize.height}px`,
    transformOrigin: `${best.originX} ${best.originY}`,
  }
}

