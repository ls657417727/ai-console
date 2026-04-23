import { describe, expect, it } from 'vitest'
import {
  type ChatMessageType,
  type ChatSearchResultItem,
} from '../../../flow/FlowChat/chat-type'
import {
  buildPreviewMessages,
  getPreviewMessageText,
  resolvePreviewMetaOrder,
} from './previewMessageAdapter'

const buildMessage = (
  overrides: Partial<ChatMessageType> = {}
): ChatMessageType => ({
  message: '',
  category: '',
  end: true,
  ...overrides,
})

describe('buildPreviewMessages', () => {
  it('相邻 assistant 消息 search_results 相同，仅保留一份搜索结果块', () => {
    const results: ChatSearchResultItem[] = [
      { title: '文档1', url: 'https://example.com/1', snippet: '片段1' },
    ]

    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '问题' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'a1',
        message: '第一段答案',
        search_results: results,
      }),
      buildMessage({
        id: 'a2',
        message: '第二段答案',
        search_results: results,
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(3)
    expect(output[1].search_results).toHaveLength(1)
    expect(output[2].search_results).toHaveLength(0)
  })

  it('meta-only 与文本消息相邻时可合并', () => {
    const results: ChatSearchResultItem[] = [
      { title: '文档2', url: 'https://example.com/2' },
    ]
    const list: ChatMessageType[] = [
      buildMessage({
        id: 'm1',
        message: '',
        reasoning_log: '推理过程',
        search_results: results,
      }),
      buildMessage({
        id: 'm2',
        message: '最终答案',
        reasoning_log: '推理过程',
        search_results: results,
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(1)
    expect(getPreviewMessageText(output[0])).toBe('最终答案')
    expect(output[0].reasoning_log).toBe('推理过程')
    expect(output[0].search_results).toHaveLength(1)
  })

  it('推理日志重复时后续消息不重复展示 reasoning', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        id: 'r1',
        message: '第一段答案',
        reasoning_log: '同一段推理',
      }),
      buildMessage({
        id: 'r2',
        message: '第二段答案',
        reasoning_log: '同一段推理',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(2)
    expect(output[0].reasoning_log).toBe('同一段推理')
    expect(output[1].reasoning_log).toBe('')
  })

  it('runLog 消息不参与 assistant meta 合并', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        id: 't1',
        category: 'tool',
        message: { msg: '调用工具 A' },
      }),
      buildMessage({
        id: 't2',
        category: 'tool',
        message: { msg: '调用工具 B' },
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(2)
    expect(output[0].category).toBe('tool')
    expect(output[1].category).toBe('tool')
    expect(output[0].message).toEqual({ msg: '调用工具 A' })
    expect(output[1].message).toEqual({ msg: '调用工具 B' })
  })

  it('工具调用后会移除前置空 assistant 占位框', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '问题' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'placeholder',
        message: '',
        end: false,
      }),
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: { msg: '调用工具' },
      }),
      buildMessage({
        id: 'answer-1',
        message: '最终答案',
        category: 'answer',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(3)
    expect(output.map((item) => item.id)).toEqual([
      undefined,
      'tool-1',
      'answer-1',
    ])
  })

  it('纯工具调用说明已在 runLog 展示时不再重复渲染为 assistant 回复', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '请查询 tt1' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: {
          tool_key: 'query_database_table_tt1',
          tool_name: 'query_database_table_tt1',
          msg: '已使用 query_database_table_tt1',
        },
      }),
      buildMessage({
        id: 'answer-1',
        message: '用户需要查询tt1表中的数据，调用query_database_table_tt1。',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(2)
    expect(output.map((item) => item.id)).toEqual([undefined, 'tool-1'])
  })

  it('工具调用叙述型回复与 runLog 重复时不再额外渲染气泡', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '帮我查询tt1库重ttt1表的信息' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: {
          tool_key: 'query_database_table_ttt1',
          tool_name: 'query_database_table_ttt1',
          msg: '已使用 query_database_table_ttt1',
        },
      }),
      buildMessage({
        id: 'answer-1',
        message:
          '用户需要查询tt1库中ttt1表的信息，调用query_database_table_ttt1函数执行查询。',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(2)
    expect(output.map((item) => item.id)).toEqual([undefined, 'tool-1'])
  })

  it('工具卡片前的助手调用说明会被折叠，只保留 runLog 和最终结果', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '帮我分析tt1库中ttt1表的数据' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'answer-prepare',
        message:
          '为了分析tt1库中ttt1表的数据，调用query_database_table_ttt1函数执行SQL查询，获取表中数据。',
      }),
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: {
          tool_key: 'query_database_table_ttt1',
          tool_name: 'query_database_table_ttt1',
          msg: '已使用 query_database_table_ttt1',
        },
      }),
      buildMessage({
        id: 'answer-final',
        message: '执行查询时出现错误，错误信息为 host name 无法解析。',
        category: 'answer',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(3)
    expect(output.map((item) => item.id)).toEqual([
      undefined,
      'tool-1',
      'answer-final',
    ])
  })

  it('纯工具调用计划说明不会先显示为单独回复框', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '帮我分析tt1库中test2表的数据' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'answer-prepare',
        message:
          '用户需要分析tt1库中test2表的数据，调用query_database_table_test2函数查询该表的基本数据情况。',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(1)
    expect(output.map((item) => item.id)).toEqual([undefined])
  })

  it('assistant 正文包含 tool_key 但给出真实结果时会并入工具下拉', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '请查询 tt1' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: {
          tool_key: 'query_database_table_tt1',
          tool_name: 'query_database_table_tt1',
          msg: '已使用 query_database_table_tt1',
        },
      }),
      buildMessage({
        id: 'answer-1',
        message: '已使用 query_database_table_tt1 查询到 3 条数据。',
        category: 'answer',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(3)
    expect(output.map((item) => item.id)).toEqual([
      undefined,
      'tool-1',
      'answer-1',
    ])
    expect(getPreviewMessageText(output[2])).toBe(
      '已使用 query_database_table_tt1 查询到 3 条数据。'
    )
  })

  it('同一轮存在多个工具中间回复时，并入各自工具下拉', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '帮我排查 tt1 视图查询失败原因' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: {
          tool_key: 'query_database_table_ttt1',
          tool_name: 'query_database_table_ttt1',
          msg: '已使用 query_database_table_ttt1',
        },
      }),
      buildMessage({
        id: 'answer-mid',
        message:
          '对数据库 tt1 中 view_ttt1 视图的查询执行失败，接下来我将尝试对 view_test2 视图进行查询。',
      }),
      buildMessage({
        id: 'tool-2',
        category: 'tool',
        message: {
          tool_key: 'query_database_table_test2',
          tool_name: 'query_database_table_test2',
          msg: '已使用 query_database_table_test2',
        },
      }),
      buildMessage({
        id: 'answer-final',
        message: '最终结论：当前数据库连接存在异常，暂时无法获得视图数据。',
        category: 'answer',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output.map((item) => item.id)).toEqual([
      undefined,
      'tool-1',
      'tool-2',
      'answer-final',
    ])
    expect(output.some((item) => item.id === 'answer-mid')).toBe(false)
    expect(output[1].thought).toContain('接下来我将尝试对 view_test2 视图进行查询')
  })

  it('不会跨用户轮次删除上一轮的 answer', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '第一轮问题' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'answer-round-1',
        message: '第一轮最终答案',
        category: 'answer',
      }),
      buildMessage({
        isSend: true,
        message: { input: '第二轮问题' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: {
          tool_key: 'query_database_table_test2',
          tool_name: 'query_database_table_test2',
          msg: '已使用 query_database_table_test2',
        },
      }),
      buildMessage({
        id: 'answer-round-2',
        message: '第二轮最终答案',
        category: 'answer',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output.some((item) => item.id === 'answer-round-1')).toBe(true)
    expect(output.some((item) => item.id === 'answer-round-2')).toBe(true)
  })

  it('processing 流式中间消息在工具出现前不会先渲染到回复框', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '帮我查数据库性能测试方法' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'processing-1',
        category: 'processing',
        message: '用户需要了解数据库性能测试的方法',
        end: false,
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output.map((item) => item.id)).toEqual([undefined])
  })

  it('工具后的 processing 总结会并入工具卡，回复框仅保留 answer', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        isSend: true,
        message: { input: '测试数据库性能' },
        chatKey: 'input',
      }),
      buildMessage({
        id: 'tool-1',
        category: 'tool',
        message: {
          tool_key: 'query_database_table_ttt1',
          tool_name: 'query_database_table_ttt1',
          msg: '已使用 query_database_table_ttt1',
        },
      }),
      buildMessage({
        id: 'processing-summary',
        category: 'processing',
        message: '联网搜索和数据库查询均失败，建议检查网络和配置。',
        end: true,
      }),
      buildMessage({
        id: 'answer-final',
        category: 'answer',
        message: '当前无法完成数据库性能测试，请先修复网络和数据库连接。',
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output.map((item) => item.id)).toEqual([
      undefined,
      'tool-1',
      'answer-final',
    ])
    expect(output.some((item) => item.id === 'processing-summary')).toBe(false)
    expect(output[1].thought).toContain('联网搜索和数据库查询均失败')
  })

  it('chart-only 消息不会被当成空消息折叠掉', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        id: 'chart-only',
        message: '',
        chart: {
          active_tab: 'chart',
          tabs: {
            chart: {
              charts: [
                {
                  key: 'sales_bar',
                  render_type: 'echarts',
                  chart_type: 'bar',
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
        },
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(1)
    expect(output[0].chart?.tabs?.chart?.charts?.[0]?.chart_type).toBe('bar')
  })

  it('meta 渲染顺序与 payload.content 保持一致（search 在 reasoning 前）', () => {
    const list: ChatMessageType[] = [
      buildMessage({
        id: 'o1',
        message: {
          content: [
            {
              type: 'search_result',
              search_result: [
                { title: '搜索结果', url: 'https://example.com/search' },
              ],
            },
            {
              type: 'think',
              think: '推理内容',
            },
          ],
        },
      }),
    ]

    const output = buildPreviewMessages(list)
    expect(output).toHaveLength(1)
    expect(resolvePreviewMetaOrder(output[0])).toEqual([
      'searchResults',
      'reasoning',
    ])
  })
})
