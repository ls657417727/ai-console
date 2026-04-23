import { describe, expect, it } from 'vitest'
import { isVarInFlow } from './flowUtils'

type TestNode = Parameters<typeof isVarInFlow>[1][number]

const createTestNodes = (): Parameters<typeof isVarInFlow>[1] =>
  [
    {
      id: 'output_parser_1',
      data: {
        id: 'output_parser_1',
        name: '结构化解析',
        type: 'output_parser',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                global: 'key',
                type: 'var',
                value: [{ key: 'result', label: 'result' }],
              },
            ],
          },
        ],
      },
    } as TestNode,
    {
      id: 'sql_executor_1',
      data: {
        id: 'sql_executor_1',
        name: 'SQL 执行',
        type: 'sql_executor',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                global: 'key',
                type: 'var',
                value: [{ key: 'sql_result', label: 'sql_result' }],
              },
            ],
          },
        ],
      },
    } as TestNode,
    {
      id: 'db_schema_retriever_1',
      data: {
        id: 'db_schema_retriever_1',
        name: '库表检索',
        type: 'db_schema_retriever',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                global: 'key',
                type: 'var',
                value: [{ key: 'resources', label: 'resources' }],
              },
            ],
          },
        ],
      },
    } as TestNode,
    {
      id: 'llm_1',
      data: {
        id: 'llm_1',
        name: '大模型',
        type: 'llm',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                global: 'key',
                type: 'var',
                value: [
                  {
                    key: 'output_start_d377c.chat_history',
                    label: 'output_start_d377c.chat_history',
                  },
                ],
              },
            ],
          },
        ],
      },
    } as TestNode,
  ]

describe('isVarInFlow', () => {
  it('支持问数节点对象字段路径', () => {
    const nodes = createTestNodes()

    expect(isVarInFlow('current_node', nodes, 'output_parser_1.result.sql')).toBe('')
  })

  it('支持问数节点数组索引后继续取字段', () => {
    const nodes = createTestNodes()

    expect(
      isVarInFlow(
        'current_node',
        nodes,
        'sql_executor_1.sql_result.rows#0.total_amount'
      )
    ).toBe('')
  })

  it('支持问数节点新增输出变量 resources', () => {
    const nodes = createTestNodes()

    expect(isVarInFlow('current_node', nodes, 'db_schema_retriever_1.resources')).toBe('')
  })

  it('兼容历史上根变量本身带点号的变量名', () => {
    const nodes = createTestNodes()

    expect(
      isVarInFlow('current_node', nodes, 'llm_1.output_start_d377c.chat_history')
    ).toBe('')
  })

  it('根变量不存在时仍返回错误', () => {
    const nodes = createTestNodes()

    expect(
      isVarInFlow('current_node', nodes, 'sql_executor_1.not_exists.total_amount')
    ).toBeTruthy()
  })
})
