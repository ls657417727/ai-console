import enFlow from '@/../locales/en/flow.json'
import zhFlow from '@/../locales/zh/flow.json'
import { i18n } from '@/i18n'
import { describe, expect, it } from 'vitest'
import { buildDbgptTemplates } from './workFlow.dbgpt'

const enDbgptNodeMap = enFlow.dbgpt.node as Record<
  string,
  { name: string; desc: string }
>
const zhDbgptNodeMap = zhFlow.dbgpt.node as Record<
  string,
  { name: string; desc: string }
>

const DB_RESOURCE_TYPES = [
  'dbgpt_res_db_mysql',
  'dbgpt_res_db_pg',
  'dbgpt_res_db_sqlite',
  'dbgpt_res_db_clickhouse',
  'dbgpt_res_db_oracle',
  'dbgpt_res_db_mssql',
  'dbgpt_res_db_duckdb',
  'dbgpt_res_db_oceanbase',
  'dbgpt_res_db_gaussdb',
  'dbgpt_res_db_opengauss',
  'dbgpt_res_db_vertica',
  'dbgpt_res_db_starrocks',
  'dbgpt_res_db_spark',
  'dbgpt_res_db_doris',
  'dbgpt_res_db_hive',
  'dbgpt_res_db_tugraph',
  'dbgpt_res_db_neo4j',
] as const

describe('buildDbgptTemplates', () => {
  it('包含全部 17 个数据库资源节点', async () => {
    await i18n.changeLanguage('zh')

    const templates = buildDbgptTemplates()
    const dbResourceTypes = templates
      .filter(
        (item) => item.nodeKind === 'resource' && item.category === 'database'
      )
      .map((item) => item.type)
      .sort()

    expect(dbResourceTypes).toEqual([...DB_RESOURCE_TYPES].sort())
  })

  it('中英文 locale 都包含全部数据库资源文案', () => {
    for (const type of DB_RESOURCE_TYPES) {
      expect(enDbgptNodeMap).toHaveProperty(type)
      expect(zhDbgptNodeMap).toHaveProperty(type)
      expect(enDbgptNodeMap[type].name).toBeTruthy()
      expect(enDbgptNodeMap[type].desc).toBeTruthy()
      expect(zhDbgptNodeMap[type].name).toBeTruthy()
      expect(zhDbgptNodeMap[type].desc).toBeTruthy()
    }
  })

  it('Spark 资源节点使用 path 参数', async () => {
    await i18n.changeLanguage('zh')

    const templates = buildDbgptTemplates()
    const sparkTemplate = templates.find(
      (item) => item.type === 'dbgpt_res_db_spark'
    )
    const parameterGroup = sparkTemplate?.group_params.find(
      (group) => group.sectionType === 'parameter'
    )

    expect(parameterGroup?.params.map((param) => param.key)).toEqual(['path'])
  })

  it('llm_branch 有 2 个独立输出', async () => {
    await i18n.changeLanguage('zh')
    const templates = buildDbgptTemplates()
    const node = templates.find((t) => t.type === 'dbgpt_llm_branch')
    const outputSections = node?.group_params.filter(
      (g) => g.sectionType === 'output'
    )
    expect(outputSections).toHaveLength(2)
    const outputKeys = outputSections
      ?.map((s) => s.params.map((p) => p.key))
      .flat()
    expect(outputKeys).toContain('streaming_request')
    expect(outputKeys).toContain('not_streaming_request')
  })

  it('llm_branch_join 有 2 个独立输入', async () => {
    await i18n.changeLanguage('zh')
    const templates = buildDbgptTemplates()
    const node = templates.find((t) => t.type === 'dbgpt_llm_branch_join')
    const inputSections = node?.group_params.filter(
      (g) => g.sectionType === 'input'
    )
    expect(inputSections).toHaveLength(2)
    const inputKeys = inputSections
      ?.map((s) => s.params.map((p) => p.key))
      .flat()
    expect(inputKeys).toContain('stream_output')
    expect(inputKeys).toContain('not_stream_output')
  })

  it('trigger_http 有 2 个独立输出', async () => {
    await i18n.changeLanguage('zh')
    const templates = buildDbgptTemplates()
    const node = templates.find((t) => t.type === 'dbgpt_trigger_http')
    const outputSections = node?.group_params.filter(
      (g) => g.sectionType === 'output'
    )
    expect(outputSections).toHaveLength(2)
    const outputKeys = outputSections
      ?.map((s) => s.params.map((p) => p.key))
      .flat()
    expect(outputKeys).toContain('request_body')
    expect(outputKeys).toContain('request_string_messages')
  })

  it('新增 5 个多输入/输出节点均已实现且文案完整', async () => {
    await i18n.changeLanguage('zh')
    const newTypes = [
      'dbgpt_history_prompt_builder',
      'dbgpt_knowledge_space_prompt_builder',
      'dbgpt_string_branch_join',
      'dbgpt_merged_request_builder',
      'dbgpt_merge_string_to_dict',
    ]
    const templates = buildDbgptTemplates()
    for (const type of newTypes) {
      const node = templates.find((t) => t.type === type)
      expect(node, `${type} should exist`).toBeTruthy()
      expect(enFlow.dbgpt.node).toHaveProperty(type)
      expect(zhFlow.dbgpt.node).toHaveProperty(type)
      expect(enDbgptNodeMap[type].name).toBeTruthy()
      expect(zhDbgptNodeMap[type].name).toBeTruthy()
    }
  })

  it('后端文档要求的迁移节点别名均已提供', async () => {
    await i18n.changeLanguage('zh')
    const supportedTypes = [
      'code_dict_to_model_request',
      'converter',
      'string_join',
      'chunk_manager',
      'summary_assembler',
      'history_prompt_builder',
      'merged_request_builder',
      'merge_string_to_dict',
    ]
    const templates = buildDbgptTemplates()

    supportedTypes.forEach((type) => {
      expect(
        templates.find((item) => item.type === type),
        `${type} should exist`
      ).toBeTruthy()
      expect(enDbgptNodeMap[type].name).toBeTruthy()
      expect(zhDbgptNodeMap[type].name).toBeTruthy()
    })
  })

  it('数据库链路里要求数组入参的字段使用数组型变量选择器', async () => {
    await i18n.changeLanguage('zh')
    const templates = buildDbgptTemplates()

    const datasourceRetriever = templates.find(
      (item) => item.type === 'datasource_retriever'
    )
    const outputParser = templates.find((item) => item.type === 'output_parser')
    const sqlExecutor = templates.find((item) => item.type === 'sql_executor')

    expect(datasourceRetriever?.group_params[0]?.params[0].type).toBe(
      'var_select_list'
    )
    expect(datasourceRetriever?.group_params[0]?.params[0].value).toEqual([])
    expect(outputParser?.group_params[0]?.params[0].type).toBe(
      'var_select_list'
    )
    expect(sqlExecutor?.group_params[0]?.params[0].type).toBe('var_select_list')
  })

  it('数据库与 Excel 问数链路节点输出符合最新文档口径', async () => {
    await i18n.changeLanguage('zh')
    const templates = buildDbgptTemplates()

    const dbSchemaRetriever = templates.find(
      (item) => item.type === 'db_schema_retriever'
    )
    const schemaLinking = templates.find((item) => item.type === 'schema_linking')
    const excelLoader = templates.find(
      (item) => item.type === 'excel_duckdb_loader'
    )
    const duckdbSqlExecutor = templates.find(
      (item) => item.type === 'duckdb_sql_executor'
    )

    expect(dbSchemaRetriever?.group_params[1]?.params[0].value).toEqual([
      { key: 'schema_context', label: 'schema_context' },
      { key: 'schema_items', label: 'schema_items' },
      { key: 'view_map', label: 'view_map' },
      { key: 'resources', label: 'resources' },
    ])
    expect(schemaLinking?.group_params[2]?.params[0].value).toEqual([
      { key: 'linked_schema', label: 'linked_schema' },
      { key: 'linked_context', label: 'linked_context' },
      { key: 'view_names', label: 'view_names' },
      { key: 'field_names', label: 'field_names' },
      { key: 'schema_items', label: 'schema_items' },
      { key: 'schema_context', label: 'schema_context' },
    ])

    expect(excelLoader?.group_params[0]?.params[0].type).toBe('file_input')
    expect(
      (
        excelLoader?.group_params[0]?.params[0] as
          | { required?: boolean }
          | undefined
      )?.required
    ).toBe(true)
    expect(
      excelLoader?.group_params[1]?.params.map((item) => item.key)
    ).toEqual([
      'sheet_names',
      'header_row',
      'max_sheet_count',
      'max_row_count_per_sheet',
      'max_column_count',
      'sampling_rows_for_infer',
    ])
    expect(excelLoader?.group_params[2]?.params[0].value).toEqual([
      { key: 'duckdb_path', label: 'duckdb_path' },
      { key: 'schema_items', label: 'schema_items' },
      { key: 'schema_context', label: 'schema_context' },
      { key: 'view_names', label: 'view_names' },
      { key: 'sheet_infos', label: 'sheet_infos' },
      { key: 'relation_map', label: 'relation_map' },
    ])

    expect(
      duckdbSqlExecutor?.group_params[0]?.params.map((item) => item.key)
    ).toEqual(['duckdb_path', 'sql_input'])
    expect(duckdbSqlExecutor?.group_params[0]?.params[0].type).toBe(
      'var_select'
    )
    expect(duckdbSqlExecutor?.group_params[0]?.params[1].type).toBe(
      'var_select_list'
    )
    expect(duckdbSqlExecutor?.group_params[2]?.params[0].value).toEqual([
      { key: 'sql_result', label: 'sql_result' },
    ])
  })

  it('文档新增的 7 个节点均已实现且文案完整', async () => {
    await i18n.changeLanguage('zh')
    const newTypes = [
      'db_schema_assembler',
      'embedding_retriever',
      'streaming_llm',
      'openai_streaming_output',
      'common_streaming_output',
      'excel_duckdb_loader',
      'duckdb_sql_executor',
    ]
    const templates = buildDbgptTemplates()

    newTypes.forEach((type) => {
      expect(
        templates.find((item) => item.type === type),
        `${type} should exist`
      ).toBeTruthy()
      expect(enDbgptNodeMap[type].name).toBeTruthy()
      expect(zhDbgptNodeMap[type].name).toBeTruthy()
    })
  })

  it('新增流式节点输出键符合文档口径', async () => {
    await i18n.changeLanguage('zh')
    const templates = buildDbgptTemplates()

    const outputKeys = [
      'streaming_llm',
      'openai_streaming_output',
      'common_streaming_output',
    ]
      .map((type) => templates.find((item) => item.type === type))
      .map(
        (node) =>
          node?.group_params
            .filter((group) => group.sectionType === 'output')
            .flatMap((group) => group.params.map((param) => param.key)) ?? []
      )

    outputKeys.forEach((keys) => {
      expect(keys).toContain('output')
    })
  })
})
