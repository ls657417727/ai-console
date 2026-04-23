import { describe, expect, it } from 'vitest'
import { applyAssistantChunk } from './message-merge'

describe('全局助手图表消息合并', () => {
  it('chart-only 消息会被保留为 assistant 消息', () => {
    const result = applyAssistantChunk({
      prevMessages: [],
      tracker: {
        assistantMessageId: null,
        runLogMessageIds: {},
      },
      category: 'answer',
      chunkText: '',
      chunkReasoning: '',
      markEnd: true,
      chart: {
        active_tab: 'chart',
        tabs: {
          chart: {
            charts: [
              {
                key: 'sales_line',
                render_type: 'echarts',
                chart_type: 'line',
                options: {},
                columns: ['日期', '销量'],
                rows: [
                  { 日期: '04-01', 销量: 20 },
                  { 日期: '04-02', 销量: 28 },
                ],
              },
            ],
          },
        },
      },
    })

    expect(result.messages).toHaveLength(1)
    expect(result.messages[0].chart?.tabs?.chart?.charts?.[0]?.chart_type).toBe('line')
    expect(result.messages[0].text).toBe('')
  })
})
