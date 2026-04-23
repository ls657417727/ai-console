import { describe, expect, it } from 'vitest'
import { handleHistoryMsg } from './messageStore'

describe('handleHistoryMsg', () => {
  it('会保留仅通过 extra.visualization 返回的历史可视化消息', () => {
    const messages = handleHistoryMsg([
      {
        id: 'history_1',
        category: 'output_msg',
        is_bot: true,
        message: '',
        extra: JSON.stringify({
          visualization: {
            type: 'query_result',
            active_tab: 'data',
            tabs: {
              sql: {
                text: 'SELECT 1',
              },
              data: {
                columns: [{ key: 'value', title: 'value' }],
                rows: [{ value: 1 }],
              },
            },
          },
        }),
      },
    ])

    expect(messages).toHaveLength(1)
    expect(messages[0].chart?.type).toBe('query_result')
    expect(messages[0].chart?.tabs?.sql?.text).toBe('SELECT 1')
  })
})
