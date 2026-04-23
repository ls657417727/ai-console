const DEFAULT_EXPORT_WIDTH = 800
const DEFAULT_EXPORT_HEIGHT = 360

const parseSvgLength = (value: string | null): number => {
  if (!value) return 0
  const normalized = value.trim()
  if (!normalized) return 0
  const parsed = Number.parseFloat(normalized)
  return Number.isFinite(parsed) ? parsed : 0
}

export const getSvgExportSize = (
  svgElement: SVGElement
): { width: number; height: number } => {
  const rect = svgElement.getBoundingClientRect()
  if (rect.width > 0 && rect.height > 0) {
    return {
      width: rect.width,
      height: rect.height,
    }
  }

  const attributeWidth = parseSvgLength(svgElement.getAttribute('width'))
  const attributeHeight = parseSvgLength(svgElement.getAttribute('height'))
  if (attributeWidth > 0 && attributeHeight > 0) {
    return {
      width: attributeWidth,
      height: attributeHeight,
    }
  }

  const viewBoxParts = (svgElement.getAttribute('viewBox') || '')
    .trim()
    .split(/\s+/)
    .map((item) => Number.parseFloat(item))
  const viewBoxWidth = viewBoxParts[2] || 0
  const viewBoxHeight = viewBoxParts[3] || 0
  if (viewBoxWidth > 0 && viewBoxHeight > 0) {
    return {
      width: viewBoxWidth,
      height: viewBoxHeight,
    }
  }

  return {
    width: DEFAULT_EXPORT_WIDTH,
    height: DEFAULT_EXPORT_HEIGHT,
  }
}

const getSvgArea = (svgElement: SVGElement): number => {
  const { width, height } = getSvgExportSize(svgElement)
  return width * height
}

export const findChartSvgElement = (
  root: HTMLElement | null
): SVGElement | null => {
  if (!root) return null

  const svgElements = Array.from(root.querySelectorAll<SVGSVGElement>('svg'))
  if (!svgElements.length) return null

  return svgElements.reduce((best, current) =>
    getSvgArea(current) > getSvgArea(best) ? current : best
  )
}
