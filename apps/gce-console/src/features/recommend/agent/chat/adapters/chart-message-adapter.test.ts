import { describe, expect, it } from 'vitest'
import type { ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'
import { buildAssistantMessages } from './assistant-adapter'
import { buildFlowMessages } from './flow-adapter'

const createChart = () => ({
  active_tab: 'chart',
  tabs: {
    chart: {
      charts: [
        {
          key: 'sales_bar',
          render_type: 'echarts',
          chart_type: 'bar' as const,
          options: {},
          columns: ['日期', '销量'],
          rows: [
            { 日期: '04-01', 销量: 12 },
            { 日期: '04-02', 销量: 18 },
          ],
        },
      ],
    },
  },
})

const buildMessage = (overrides: Partial<ChatMessageType> = {}): ChatMessageType => ({
  message: '',
  category: 'output_msg',
  end: true,
  ...overrides,
})

describe('聊天图表消息适配', () => {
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

  it('buildAssistantMessages 会保留 chart-only 消息', () => {
    const output = buildAssistantMessages([
      buildMessage({
        id: 'assistant-chart',
        chart: createChart(),
      }),
    ])

    expect(output).toHaveLength(1)
    expect(output[0].chart?.tabs?.chart?.charts?.[0]?.render_type).toBe('echarts')
  })
})
