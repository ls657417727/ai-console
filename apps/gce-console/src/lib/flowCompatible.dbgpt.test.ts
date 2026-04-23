import { describe, expect, it } from 'vitest'
import { flowVersionCompatible } from './flowCompatible'

const createLegacyDbgptFlow = () => ({
  nodes: [
    {
      id: 'db_schema_retriever_1',
      data: {
        id: 'db_schema_retriever_1',
        name: 'Schema检索',
        description: '检索数据库 schema 中间态。',
        type: 'db_schema_retriever',
        source: 'dbgpt' as const,
        category: 'database',
        nodeKind: 'operator' as const,
        v: '1',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                label: '输出',
                type: 'var',
                value: [{ key: 'schema_context' }, { key: 'schema_items' }],
                readonly: true,
                connectable: true,
              },
            ],
          },
        ],
      },
    },
    {
      id: 'schema_linking_1',
      data: {
        id: 'schema_linking_1',
        name: 'Schema Linking',
        description: '将查询与 schema 做关联。',
        type: 'schema_linking',
        source: 'dbgpt' as const,
        category: 'database',
        nodeKind: 'operator' as const,
        v: '1',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                label: '输出',
                type: 'var',
                value: [
                  { key: 'linked_schema' },
                  { key: 'linked_context' },
                  { key: 'view_names' },
                ],
                readonly: true,
                connectable: true,
              },
            ],
          },
        ],
      },
    },
    {
      id: 'output_parser_1',
      data: {
        id: 'output_parser_1',
        name: '解析SQL',
        description: '解析 LLM 输出。',
        type: 'output_parser',
        source: 'dbgpt' as const,
        category: 'output_parser',
        nodeKind: 'operator' as const,
        v: '1',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                label: '结果',
                type: 'var',
                value: [{ key: 'result' }],
                readonly: true,
                connectable: true,
              },
            ],
          },
        ],
      },
    },
    {
      id: 'sql_executor_1',
      data: {
        id: 'sql_executor_1',
        name: '执行SQL',
        description: '执行 SQL 查询。',
        type: 'sql_executor',
        source: 'dbgpt' as const,
        category: 'database',
        nodeKind: 'operator' as const,
        v: '1',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                label: 'SQL结果',
                type: 'var',
                value: [{ key: 'sql_result' }],
                readonly: true,
                connectable: true,
                dataType: 'table',
              },
            ],
          },
        ],
      },
    },
  ],
  edges: [
    { id: 'e1', source: 'db_schema_retriever_1', target: 'schema_linking_1' },
    { id: 'e2', source: 'schema_linking_1', target: 'output_parser_1' },
  ],
  viewport: { x: 0, y: 0, zoom: 1 },
})

const createLegacyExcelDbgptFlow = () => ({
  nodes: [
    {
      id: 'excel_loader_1',
      data: {
        id: 'excel_loader_1',
        name: 'Excel解析',
        description: '装载 Excel 文件。',
        type: 'excel_duckdb_loader',
        source: 'dbgpt' as const,
        category: 'database',
        nodeKind: 'operator' as const,
        v: '1',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                label: '输出',
                type: 'var',
                value: [
                  { key: 'duckdb_path' },
                  { key: 'schema_items' },
                  { key: 'schema_context' },
                  { key: 'view_names' },
                  { key: 'sheet_infos' },
                  { key: 'relation_map' },
                ],
                readonly: true,
                connectable: true,
              },
            ],
          },
        ],
      },
    },
    {
      id: 'duckdb_sql_executor_1',
      data: {
        id: 'duckdb_sql_executor_1',
        name: 'DuckDB执行SQL',
        description: '执行 DuckDB SQL 查询。',
        type: 'duckdb_sql_executor',
        source: 'dbgpt' as const,
        category: 'database',
        nodeKind: 'operator' as const,
        v: '1',
        group_params: [
          {
            name: '输出',
            sectionType: 'output',
            params: [
              {
                key: 'output',
                label: 'SQL结果',
                type: 'var',
                value: [{ key: 'sql_result' }],
                readonly: true,
                connectable: true,
                dataType: 'table',
              },
            ],
          },
        ],
      },
    },
  ],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },
})

const createLegacyInputFlow = () => ({
  nodes: [
    {
      id: 'input_1',
      data: {
        id: 'input_1',
        name: '输入',
        description: '旧版输入节点',
        type: 'input',
        v: 1,
        tab: {
          value: 'dialog_input',
          options: [
            { key: 'dialog_input', label: '对话框输入' },
            { key: 'form_input', label: '表单输入' },
          ],
        },
        group_params: [
          {
            name: '',
            params: [
              {
                key: 'user_input',
                global: 'key',
                label: '输入文本内容',
                type: 'var',
                tab: 'dialog_input',
              },
              {
                key: 'form_input',
                global: 'item:form_input',
                label: '+ 添加表单项',
                type: 'form',
                tab: 'form_input',
                value: [],
              },
            ],
          },
        ],
      },
    },
  ],
})

describe('flowVersionCompatible - 问数节点迁移兼容', () => {
  it('为旧问数节点输出变量补齐 label，且不扩容历史输出项', () => {
    const flow = createLegacyDbgptFlow()

    const compatibleFlow = flowVersionCompatible(
      structuredClone(flow) as any
    ) as typeof flow

    const schemaRetrieverOutput = compatibleFlow.nodes[0].data.group_params[0]
      .params[0].value as Array<{ key: string; label: string }>
    const schemaLinkingOutput = compatibleFlow.nodes[1].data.group_params[0]
      .params[0].value as Array<{ key: string; label: string }>
    const outputParserOutput = compatibleFlow.nodes[2].data.group_params[0]
      .params[0].value as Array<{ key: string; label: string }>
    const sqlExecutorOutput = compatibleFlow.nodes[3].data.group_params[0]
      .params[0].value as Array<{ key: string; label: string }>

    expect(schemaRetrieverOutput).toEqual([
      { key: 'schema_context', label: 'schema_context' },
      { key: 'schema_items', label: 'schema_items' },
    ])
    expect(schemaRetrieverOutput).toHaveLength(2)
    expect(schemaLinkingOutput).toEqual([
      { key: 'linked_schema', label: 'linked_schema' },
      { key: 'linked_context', label: 'linked_context' },
      { key: 'view_names', label: 'view_names' },
    ])
    expect(outputParserOutput).toEqual([{ key: 'result', label: 'result' }])
    expect(sqlExecutorOutput).toEqual([
      { key: 'sql_result', label: 'sql_result' },
    ])
  })

  it('兼容导入型问数工作流时保持图结构不变，只补展示元数据', () => {
    const flow = createLegacyDbgptFlow()

    const compatibleFlow = flowVersionCompatible(
      structuredClone(flow) as any
    ) as typeof flow

    expect(compatibleFlow.nodes).toHaveLength(flow.nodes.length)
    expect(compatibleFlow.edges).toEqual(flow.edges)
    expect(compatibleFlow.viewport).toEqual(flow.viewport)
    expect(
      compatibleFlow.nodes[2].data.group_params[0].params[0].value
    ).toEqual([{ key: 'result', label: 'result' }])
  })

  it('会为 Excel 临时问数节点补齐输出变量 label', () => {
    const flow = createLegacyExcelDbgptFlow()

    const compatibleFlow = flowVersionCompatible(
      structuredClone(flow) as any
    ) as typeof flow
    const excelLoaderOutput = compatibleFlow.nodes[0].data.group_params[0]
      .params[0].value as Array<{ key: string; label: string }>
    const duckdbSqlOutput = compatibleFlow.nodes[1].data.group_params[0]
      .params[0].value as Array<{ key: string; label: string }>

    expect(excelLoaderOutput).toEqual([
      { key: 'duckdb_path', label: 'duckdb_path' },
      { key: 'schema_items', label: 'schema_items' },
      { key: 'schema_context', label: 'schema_context' },
      { key: 'view_names', label: 'view_names' },
      { key: 'sheet_infos', label: 'sheet_infos' },
      { key: 'relation_map', label: 'relation_map' },
    ])
    expect(duckdbSqlOutput).toEqual([
      { key: 'sql_result', label: 'sql_result' },
    ])
  })

  it('旧版输入节点兼容后会补齐 file_path 变量', () => {
    const flow = createLegacyInputFlow()

    const compatibleFlow = flowVersionCompatible(
      structuredClone(flow) as any
    ) as typeof flow
    const inputParams = compatibleFlow.nodes[0].data.group_params[0].params

    expect(inputParams.some((param) => param.key === 'file_path')).toBe(true)
  })

  it('已升级到 v2 的输入节点兼容后也会补齐 file_path 变量', () => {
    const flow = createLegacyInputFlow()
    flow.nodes[0].data.v = 2
    flow.nodes[0].data.group_params[0].params.push(
      {
        key: 'dialog_files_content',
        global: 'key',
        label: '上传文件内容',
        type: 'var',
        tab: 'dialog_input',
      } as any,
      {
        key: 'dialog_files_content_size',
        label: '文件内容长度上限',
        type: 'char_number',
        min: 0,
        value: 15000,
        tab: 'dialog_input',
      } as any,
      {
        key: 'dialog_file_accept',
        label: '上传文件类型',
        type: 'select_fileaccept',
        value: 'all',
        tab: 'dialog_input',
      } as any,
      {
        key: 'dialog_image_files',
        global: 'key',
        label: '上传图片文件',
        type: 'var',
        tab: 'dialog_input',
      } as any
    )

    const compatibleFlow = flowVersionCompatible(
      structuredClone(flow) as any
    ) as typeof flow
    const inputParams = compatibleFlow.nodes[0].data.group_params[0].params

    expect(inputParams.some((param) => param.key === 'file_path')).toBe(true)
    expect(compatibleFlow.nodes[0].data.v).toBe(3)
  })

  it('不会把问数节点兼容逻辑应用到原生基础节点', () => {
    const nativeFlow = {
      nodes: [
        {
          id: 'llm_1',
          data: {
            id: 'llm_1',
            name: '大模型',
            description: '原生基础节点',
            type: 'llm',
            v: 2,
            group_params: [
              { name: '输入', params: [] },
              { name: '模型设置', params: [] },
              {
                name: '提示词',
                params: [
                  {
                    key: 'image_prompt',
                    label: '视觉',
                    type: 'image_prompt',
                    value: [],
                  },
                ],
              },
              {
                name: '输出',
                params: [
                  {
                    key: 'output_user',
                    label: '将输出结果展示在会话中',
                    type: 'switch',
                    value: false,
                  },
                  {
                    key: 'output',
                    label: '输出变量',
                    type: 'var',
                    value: [{ key: 'output', label: 'output' }],
                  },
                ],
              },
            ],
          },
        },
      ],
    }

    const compatibleFlow = flowVersionCompatible(
      structuredClone(nativeFlow) as any
    ) as typeof nativeFlow

    expect(compatibleFlow).toEqual(nativeFlow)
  })
})
