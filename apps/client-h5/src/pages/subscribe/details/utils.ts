type ChartPoint = {
  x: number
  y: number
}

export const formatShortDate = (value: string) => value.slice(5).replace('-', '/')

export const buildTrendChartPoints = (
  values: readonly number[],
  width: number,
  height: number
) => {
  if (values.length === 0) {
    return []
  }

  const maxValue = Math.max(...values)
  const minValue = Math.min(...values)
  const valueRange = maxValue - minValue || 1
  const stepX = values.length > 1 ? width / (values.length - 1) : 0

  return values.map((value, index) => {
    const x = stepX * index
    const y = height - ((value - minValue) / valueRange) * height

    return { x, y }
  })
}

export const buildTrendChartPath = (points: readonly ChartPoint[]) => {
  if (points.length === 0) {
    return ''
  }

  return points.reduce((path, point, index) => {
    const command = index === 0 ? 'M' : 'L'
    return `${path}${command}${point.x},${point.y} `
  }, '')
}
