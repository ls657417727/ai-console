import { describe, expect, it } from 'vitest'
import type { ChatChartPayload } from '@/components/chat-chart'
import type { ChatMessageType } from '../chat-message-types'
import { buildFlowMessages } from './flow-adapter'

const createChart = (): ChatChartPayload => ({
  active_tab: 'chart',
  tabs: {
    chart: {
      charts: [
        {
          key: 'sales_bar',
          render_type: 'echarts',
          chart_type: 'bar',
          options: {},
          columns: ['date', 'sales'],
          rows: [
            { date: '04-01', sales: 12 },
            { date: '04-02', sales: 18 },
          ],
        },
      ],
    },
  },
})

const buildMessage = (
  overrides: Partial<ChatMessageType> = {}
): ChatMessageType => ({
  message: '',
  category: 'output_msg',
  end: true,
  ...overrides,
})

describe('工作流图表消息适配', () => {
  it('buildFlowMessages 会保留 chart-only 消息', () => {
    const output = buildFlowMessages([
      buildMessage({
        id: 'flow-chart',
        chart: createChart(),
      }),
    ])

    expect(output).toHaveLength(1)
    expect(output[0].chart?.active_tab).toBe('chart')
  })

  it('buildFlowMessages 会从 extra.visualization 对象提取图表', () => {
    const output = buildFlowMessages([
      buildMessage({
        id: 'flow-extra-chart',
        extra: {
          visualization: {
            type: 'query_result',
            active_tab: 'data',
            tabs: {
              data: {
                columns: [{ key: 'sum', title: 'sum' }],
                rows: [{ sum: 34 }],
              },
            },
          },
        },
      }),
    ])

    expect(output).toHaveLength(1)
    expect(output[0].chart?.active_tab).toBe('data')
  })
})
