import type { WorkflowNode } from './flow'

export const DBGPT_SUPPORTED_QUERY_NODE_TYPES = [
  'datasource_retriever',
  'sql_executor',
  'output_parser',
  'openai_streaming_output',
  'common_streaming_output',
  'converter',
  'query_rewrite',
  'rerank',
  'intent_detection',
  'merge_string_to_dict',
  'string_join',
  'code_dict_to_model_request',
  'chunk_manager',
  'summary_assembler',
  'prompt_builder',
  'dynamic_prompt_builder',
  'history_prompt_builder',
  'request_builder',
  'merged_request_builder',
  'conversation_composer',
  'chat_history_prompt_composer',
  'pre_chat_history_load',
  'db_schema_retriever',
  'db_schema_assembler',
  'schema_linking',
  'excel_duckdb_loader',
  'duckdb_sql_executor',
  'streaming_llm',
  'embedding_retriever',
  'embedding_assembler',
] as const

export const DBGPT_BLOCKED_QUERY_NODE_TYPES = [
  'base_db',
  'dbgpt_trigger_http',
  'http_trigger',
  'ext_http_trigger',
] as const

const QUERY_NODE_TYPE_SET = new Set<string>(DBGPT_SUPPORTED_QUERY_NODE_TYPES)

export const isQueryOperatorType = (type: string) =>
  QUERY_NODE_TYPE_SET.has(type)

const preferDbgptTemplate = <T extends WorkflowNode>(
  current: T | undefined,
  next: T
) => {
  if (!current) return next
  if (next.source === 'dbgpt' && current.source !== 'dbgpt') return next
  return current
}

export const selectQueryOperatorTemplates = <T extends WorkflowNode>(
  templates: T[]
) => {
  const templateMap = new Map<string, T>()

  templates.forEach((template) => {
    if (!isQueryOperatorType(template.type)) return
    templateMap.set(
      template.type,
      preferDbgptTemplate(templateMap.get(template.type), template)
    )
  })

  return Array.from(templateMap.values())
}
