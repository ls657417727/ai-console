// @vitest-environment happy-dom

import { describe, expect, it } from 'vitest'
import { findChartSvgElement, getSvgExportSize } from './chart-export'

const SVG_NS = 'http://www.w3.org/2000/svg'

const createSvgElement = (width: string, height: string): SVGElement => {
  const svgElement = document.createElementNS(SVG_NS, 'svg')
  svgElement.setAttribute('width', width)
  svgElement.setAttribute('height', height)
  return svgElement
}

describe('findChartSvgElement', () => {
  it('优先选择面积最大的 svg 作为导出目标', () => {
    const root = document.createElement('div')
    const legendIcon = createSvgElement('14', '14')
    const chartSvg = createSvgElement('720', '360')

    root.append(legendIcon, chartSvg)

    expect(findChartSvgElement(root)).toBe(chartSvg)
  })
})

describe('getSvgExportSize', () => {
  it('在没有布局信息时回退到 svg 的宽高属性', () => {
    const svgElement = createSvgElement('640', '320')

    expect(getSvgExportSize(svgElement)).toEqual({
      width: 640,
      height: 320,
    })
  })
})
