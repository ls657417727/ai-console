import { describe, expect, it } from 'vitest'
import { formatToolRunLogDetail } from './tool-run-log-detail'

describe('formatToolRunLogDetail', () => {
  it('Tool input 含 query 时仅展示 query', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `Tool input:
{'api_key': 'your_api_key', 'query': '帮我制定基础英语学习计划', 'search_engine': 'None'}`,
      queryLabel: '查询内容：',
    })

    expect(output.hasSanitizedDetail).toBe(true)
    expect(output.detailLines).toEqual(['查询内容：帮我制定基础英语学习计划'])
    expect(output.detailLines.join('\n')).not.toContain('api_key')
    expect(output.detailLines.join('\n')).not.toContain('search_engine')
  })

  it('同一条日志中的重复 query 仅保留一份', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `Tool input: {"query":"测试问题"}
Tool input: {"query":"测试问题"}`,
      queryLabel: '查询内容：',
    })

    expect(output.detailLines).toEqual(['查询内容：测试问题'])
  })

  it('识别到 Tool input 但没有 query 时隐藏详情', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `Tool input:
{"api_key":"your_api_key","search_engine":"None"}`,
      queryLabel: '查询内容：',
    })

    expect(output.hasSanitizedDetail).toBe(true)
    expect(output.detailLines).toEqual([])
  })

  it('清洗 Tool input 时会保留后续人工可读结果', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `Tool input:
{"query":"查询 tt1 视图"}
查询执行失败，错误信息为连接异常。`,
      queryLabel: '查询内容：',
    })

    expect(output.hasSanitizedDetail).toBe(true)
    expect(output.detailLines).toEqual([
      '查询内容：查询 tt1 视图',
      '查询执行失败，错误信息为连接异常。',
    ])
  })

  it('非原始工具输入时保留人工可读文本', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `已命中工具缓存
准备整理查询结果`,
      queryLabel: '查询内容：',
    })

    expect(output.hasSanitizedDetail).toBe(false)
    expect(output.detailLines).toEqual(['已命中工具缓存', '准备整理查询结果'])
  })

  it('直接 JSON 字符串也会提取 query', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: '{"query":"直接 JSON 查询"}',
      queryLabel: 'Query: ',
    })

    expect(output.hasSanitizedDetail).toBe(true)
    expect(output.detailLines).toEqual(['Query: 直接 JSON 查询'])
  })

  it('message 对象中的 output 会展示在工具下拉中', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: '',
      message: {
        tool_key: 'query_database_table_ttt1',
        output: '查询执行失败: Task <Task pending name=Task-269043>',
      },
      queryLabel: '查询内容：',
    })

    expect(output.hasSanitizedDetail).toBe(false)
    expect(output.detailLines).toEqual([
      '查询执行失败: Task <Task pending name=Task-269043>',
    ])
  })

  it('Tool input 与 message.output 同时存在时，会同时展示 query 与 output', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `Tool input:
{"query":"查询 tt1 视图"}`,
      message: {
        output: 'Tool output:\n\n查询执行失败：连接超时',
      },
      queryLabel: '查询内容：',
    })

    expect(output.hasSanitizedDetail).toBe(true)
    expect(output.detailLines).toEqual([
      '查询内容：查询 tt1 视图',
      '查询执行失败：连接超时',
    ])
  })

  it('message.query 优先级高于 thought 中的 Tool input query', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `Tool input:
{"query":"旧 query"}`,
      message: {
        query: '新 query',
        output: '查询到 3 条记录',
      },
      queryLabel: '查询内容：',
    })

    expect(output.hasSanitizedDetail).toBe(true)
    expect(output.input).toBe('新 query')
    expect(output.output).toBe('查询到 3 条记录')
    expect(output.detailLines[0]).toBe('查询内容：新 query')
    expect(output.detailLines).toContain('查询到 3 条记录')
  })

  it('message.query 缺失时回退到 thought 的 Tool input 解析', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `Tool input:
{"query":"兜底 query"}`,
      message: {
        output: 'ok',
      },
      queryLabel: '查询内容：',
    })

    expect(output.input).toBe('兜底 query')
    expect(output.output).toBe('ok')
  })

  it('严格模式下 message.error 不作为工具输出展示', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      message: {
        query: '测试 error 输出',
        error: '数据库连接失败',
      },
      queryLabel: '查询内容：',
    })

    expect(output.input).toBe('测试 error 输出')
    expect(output.output).toBeUndefined()
    expect(output.detailLines).toEqual(['查询内容：测试 error 输出'])
  })

  it('message.input_str 中的 query 会作为工具输入展示', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      message: {
        output: 'Error: unhandled errors in a TaskGroup (1 sub-exception)',
        input_str:
          "{'api_key': 'your_api_key', 'query': '如何进行数据库的性能测试', 'search_engine': None}",
      },
      queryLabel: '查询内容：',
    })

    expect(output.input).toBe('如何进行数据库的性能测试')
    expect(output.output).toBe(
      'Error: unhandled errors in a TaskGroup (1 sub-exception)'
    )
    expect(output.detailLines).toEqual([
      '查询内容：如何进行数据库的性能测试',
      'Error: unhandled errors in a TaskGroup (1 sub-exception)',
    ])
  })

  it('tool 输出严格取 message.output，不使用 thought 补充文本', () => {
    const output = formatToolRunLogDetail({
      category: 'tool',
      thought: `Tool input:\n{"query":"查询 tt1 视图"}\n查询执行失败，错误信息为连接异常。`,
      message: {
        output: '真正输出',
      },
      queryLabel: '查询内容：',
    })

    expect(output.input).toBe('查询 tt1 视图')
    expect(output.output).toBe('真正输出')
    expect(output.detailLines).toEqual([
      '查询内容：查询 tt1 视图',
      '查询执行失败，错误信息为连接异常。',
      '真正输出',
    ])
  })
})
