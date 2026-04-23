import { describe, expect, it } from 'vitest'
import type { ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'
import { buildAssistantMessages } from './assistant-adapter'

const buildMessage = (overrides: Partial<ChatMessageType> = {}): ChatMessageType => ({
  message: '',
  category: 'output_msg',
  end: true,
  ...overrides,
})

describe('assistant-adapter 工具日志详情清洗', () => {
  it('工具 thought 含原始 Tool input 时仅保留 query', () => {
    const output = buildAssistantMessages([
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: { msg: '已使用联网搜索资源' },
        thought: `Tool input:
{'api_key': 'your_api_key', 'query': '帮我制定基础英语学习计划', 'search_engine': 'None'}`,
      }),
    ])

    expect(output).toHaveLength(1)
    expect(output[0].thought).toContain('帮我制定基础英语学习计划')
    expect(output[0].thought).not.toContain('api_key')
    expect(output[0].thought).not.toContain('search_engine')
  })

  it('非工具消息的 thought 保持原样', () => {
    const output = buildAssistantMessages([
      buildMessage({
        id: 'knowledge-1',
        category: 'knowledge',
        message: { msg: '已搜索知识库' },
        thought: '这是人工可读的运行说明',
      }),
    ])

    expect(output).toHaveLength(1)
    expect(output[0].thought).toBe('这是人工可读的运行说明')
  })
})
