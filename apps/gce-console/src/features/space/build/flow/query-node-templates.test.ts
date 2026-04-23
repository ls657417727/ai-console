import { describe, expect, it } from 'vitest'
import {
  isQueryOperatorType,
  selectQueryOperatorTemplates,
} from './query-node-templates'

describe('query-node-templates', () => {
  it('问数面板只接纳基础节点之外的问数专用节点类型', () => {
    expect(isQueryOperatorType('llm')).toBe(false)
    expect(isQueryOperatorType('agent')).toBe(false)
    expect(isQueryOperatorType('qa_retriever')).toBe(false)
    expect(isQueryOperatorType('knowledge_retriever')).toBe(false)
    expect(isQueryOperatorType('rag')).toBe(false)
    expect(isQueryOperatorType('code')).toBe(false)
    expect(isQueryOperatorType('report')).toBe(false)
    expect(isQueryOperatorType('db_schema_retriever')).toBe(true)
    expect(isQueryOperatorType('excel_duckdb_loader')).toBe(true)
    expect(isQueryOperatorType('duckdb_sql_executor')).toBe(true)
    expect(isQueryOperatorType('base_db')).toBe(false)
    expect(isQueryOperatorType('dbgpt_trigger_http')).toBe(false)
  })

  it('相同 type 时优先使用 source=dbgpt 的模板', () => {
    const templates = selectQueryOperatorTemplates([
      {
        id: 'db_schema_retriever_native',
        name: '原生 Schema 检索',
        description: 'native',
        type: 'db_schema_retriever',
        group_params: [],
      },
      {
        id: 'db_schema_retriever_dbgpt',
        name: '问数 Schema 检索',
        description: 'dbgpt',
        type: 'db_schema_retriever',
        source: 'dbgpt',
        group_params: [],
      },
      {
        id: 'base_db_x',
        name: '旧问数',
        description: 'blocked',
        type: 'base_db',
        source: 'dbgpt',
        group_params: [],
      },
    ])

    expect(templates).toHaveLength(1)
    expect(templates[0].id).toBe('db_schema_retriever_dbgpt')
  })
})
