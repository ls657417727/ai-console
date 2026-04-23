export type ChartPoint = {
  x: number
  y: number
}

type BuildChartPointsOptions = {
  values: number[]
  width: number
  height: number
  min?: number
  max?: number
}

export const buildChartPoints = ({
  values,
  width,
  height,
  min = 0,
  max,
}: BuildChartPointsOptions) => {
  if (!values.length) return [] as ChartPoint[]

  const rangeMax = max ?? Math.max(...values)
  const safeRange = rangeMax - min || 1
  const stepX = values.length === 1 ? 0 : width / (values.length - 1)

  return values.map((value, index) => ({
    x: stepX * index,
    y: height - ((value - min) / safeRange) * height,
  }))
}

export const buildPolylinePoints = (points: ChartPoint[]) =>
  points.map((point) => `${point.x},${point.y}`).join(' ')

export const buildAreaPoints = (
  points: ChartPoint[],
  width: number,
  height: number
) => {
  if (!points.length) return ''

  const polylinePoints = buildPolylinePoints(points)
  return `0,${height} ${polylinePoints} ${width},${height}`
}
