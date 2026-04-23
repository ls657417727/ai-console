/**
 * DB-GPT AWEL node templates — i18n powered
 * All display text resolved via i18next.t() at template build time
 */
import i18next from 'i18next'

type TFn = typeof i18next.t

/** Shorthand: resolve node name/desc from i18n */
const n = (t: TFn, type: string) => ({
  name: t(`dbgpt.node.${type}.name`),
  description: t(`dbgpt.node.${type}.desc`),
})
/** Shorthand: resolve param label */
const p = (t: TFn, key: string) => t(`dbgpt.param.${key}`)
/** Shorthand: resolve param placeholder */
const ph = (t: TFn, key: string) => t(`dbgpt.param.${key}_ph`)
/** Shorthand: resolve param help */
const hp = (t: TFn, key: string) => t(`dbgpt.param.${key}_help`)
/** Section name */
const sec = (t: TFn, s: 'input' | 'output' | 'parameter') =>
  t(`dbgpt.section.${s}`)

/** Base fields shared by all DB-GPT nodes */
const base = (
  type: string,
  category: string,
  nodeKind: 'operator' | 'resource'
) => ({
  id: `${type}_xxx`,
  type,
  source: 'dbgpt' as const,
  category,
  nodeKind,
  v: '1',
})

/** Common input section */
const inputSection = (
  t: TFn,
  label: string,
  extra?: Record<string, unknown>
) => ({
  name: sec(t, 'input'),
  sectionType: 'input' as const,
  params: [
    {
      key: 'input_value',
      label,
      type: 'var_select',
      test: 'var',
      value: '',
      required: true,
      placeholder: ph(t, 'input_var'),
      sectionType: 'input' as const,
      dataType: 'string',
      connectable: true,
      ...extra,
    },
  ],
})

/** Common output section */
const outputSection = (
  t: TFn,
  label: string,
  varKey: string,
  extra?: Record<string, unknown>
) => ({
  name: sec(t, 'output'),
  sectionType: 'output' as const,
  params: [
    {
      key: 'output',
      global: 'key',
      label,
      type: 'var',
      value: [{ key: varKey, label: varKey }],
      sectionType: 'output' as const,
      readonly: true,
      connectable: true,
      ...extra,
    },
  ],
})

/** Simple converter node (input → output) */
const converterNode = (t: TFn, type: string) => ({
  ...base(type, 'type_converter', 'operator'),
  ...n(t, type),
  group_params: [
    inputSection(t, p(t, 'input_value')),
    outputSection(t, p(t, 'converted_result'), 'converted'),
  ],
})

// ====================================================================
// Builder function — called once per language switch
// ====================================================================
export function buildDbgptTemplates(): ReturnType<typeof _build> {
  const t = ((key: string) => i18next.t(key, { ns: 'flow' })) as TFn
  return _build(t)
}

function _build(t: TFn) {
  return [
    // ── Trigger ──────────────────────────────────────────
    {
      ...base('dbgpt_trigger_http', 'trigger', 'operator'),
      ...n(t, 'dbgpt_trigger_http'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'endpoint',
              label: p(t, 'endpoint'),
              type: 'input',
              value: '/api/v1/awel/trigger',
              placeholder: ph(t, 'endpoint'),
              required: true,
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
            {
              key: 'methods',
              label: p(t, 'methods'),
              type: 'select',
              value: 'POST',
              options: [
                { label: 'GET', key: 'GET' },
                { label: 'POST', key: 'POST' },
                { label: 'PUT', key: 'PUT' },
              ],
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
            {
              key: 'streaming_response',
              label: p(t, 'streaming_response'),
              type: 'switch',
              value: false,
              help: hp(t, 'streaming_response'),
              sectionType: 'parameter' as const,
              dataType: 'boolean',
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'request_body',
              label: p(t, 'request_body'),
              type: 'var',
              value: [{ key: 'request_body', label: 'request_body' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
              dataType: 'object',
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'request_string_messages',
              label: p(t, 'request_string_messages'),
              type: 'var',
              value: [
                {
                  key: 'request_string_messages',
                  label: 'request_string_messages',
                },
              ],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('dbgpt_trigger_request', 'trigger', 'operator'),
      ...n(t, 'dbgpt_trigger_request'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'endpoint',
              label: p(t, 'endpoint'),
              type: 'input',
              value: '/api/v1/awel/trigger',
              placeholder: ph(t, 'endpoint'),
              required: true,
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
            {
              key: 'methods',
              label: p(t, 'methods'),
              type: 'select',
              value: 'POST',
              options: [
                { label: 'GET', key: 'GET' },
                { label: 'POST', key: 'POST' },
              ],
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
          ],
        },
        outputSection(t, p(t, 'request_data'), 'request_data', {
          dataType: 'object',
        }),
      ],
    },

    // ── LLM ──────────────────────────────────────────────
    {
      ...base('dbgpt_llm', 'llm', 'operator'),
      ...n(t, 'dbgpt_llm'),
      group_params: [
        inputSection(t, p(t, 'model_request')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'model_name',
              label: p(t, 'model_name'),
              type: 'input',
              value: '',
              placeholder: ph(t, 'model_name'),
              required: true,
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
            {
              key: 'temperature',
              label: p(t, 'temperature'),
              type: 'slide',
              scope: [0, 2],
              step: 0.1,
              value: 0.7,
              sectionType: 'parameter' as const,
              dataType: 'number',
            },
            {
              key: 'max_new_tokens',
              label: p(t, 'max_new_tokens'),
              type: 'number',
              value: 2048,
              min: 1,
              sectionType: 'parameter' as const,
              dataType: 'number',
            },
          ],
        },
        outputSection(t, p(t, 'model_output'), 'model_output'),
      ],
    },
    {
      ...base('dbgpt_llm_streaming', 'llm', 'operator'),
      ...n(t, 'dbgpt_llm_streaming'),
      group_params: [
        inputSection(t, p(t, 'model_request')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'model_name',
              label: p(t, 'model_name'),
              type: 'input',
              value: '',
              placeholder: ph(t, 'model_name'),
              required: true,
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
            {
              key: 'temperature',
              label: p(t, 'temperature'),
              type: 'slide',
              scope: [0, 2],
              step: 0.1,
              value: 0.7,
              sectionType: 'parameter' as const,
              dataType: 'number',
            },
            {
              key: 'max_new_tokens',
              label: p(t, 'max_new_tokens'),
              type: 'number',
              value: 2048,
              min: 1,
              sectionType: 'parameter' as const,
              dataType: 'number',
            },
          ],
        },
        outputSection(t, p(t, 'stream_output'), 'stream_output', {
          dataType: 'stream',
        }),
      ],
    },
    {
      ...base('dbgpt_llm_branch', 'llm', 'operator'),
      ...n(t, 'dbgpt_llm_branch'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'streaming_request',
              label: p(t, 'streaming_request'),
              type: 'var',
              value: [{ key: 'streaming_request', label: 'streaming_request' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'not_streaming_request',
              label: p(t, 'not_streaming_request'),
              type: 'var',
              value: [
                {
                  key: 'not_streaming_request',
                  label: 'not_streaming_request',
                },
              ],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('dbgpt_llm_branch_join', 'llm', 'operator'),
      ...n(t, 'dbgpt_llm_branch_join'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'stream_output',
              label: p(t, 'stream_output'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'not_stream_output',
              label: p(t, 'not_stream_output'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'joined_output'), 'joined_output'),
      ],
    },
    {
      ...base('streaming_llm', 'llm', 'operator'),
      ...n(t, 'streaming_llm'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'request_input',
              label: p(t, 'request_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'messages_input',
              label: p(t, 'messages_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'model',
              label: p(t, 'model'),
              type: 'bisheng_model',
              value: '',
              required: true,
              placeholder: ph(t, 'model_name'),
              sectionType: 'parameter' as const,
            },
            {
              key: 'temperature',
              label: p(t, 'temperature'),
              type: 'slide',
              scope: [0, 2],
              step: 0.1,
              value: 0.7,
              sectionType: 'parameter' as const,
              dataType: 'number',
            },
            {
              key: 'stream',
              label: p(t, 'stream'),
              type: 'switch',
              value: true,
              sectionType: 'parameter' as const,
              dataType: 'boolean',
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [{ key: 'output', label: 'output' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── Agent ────────────────────────────────────────────
    {
      ...base('dbgpt_agent', 'agent', 'operator'),
      ...n(t, 'dbgpt_agent'),
      group_params: [
        inputSection(t, p(t, 'user_message')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'agent_profile',
              label: p(t, 'agent_profile'),
              type: 'textarea',
              value: '',
              placeholder: ph(t, 'agent_profile'),
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
            {
              key: 'max_retry',
              label: p(t, 'max_retry'),
              type: 'number',
              value: 3,
              min: 0,
              sectionType: 'parameter' as const,
              dataType: 'number',
            },
          ],
        },
        outputSection(t, p(t, 'agent_output'), 'agent_output'),
      ],
    },
    {
      ...base('dbgpt_agent_branch', 'agent', 'operator'),
      ...n(t, 'dbgpt_agent_branch'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        outputSection(t, p(t, 'branch_output'), 'branch_output'),
      ],
    },
    {
      ...base('dbgpt_agent_branch_join', 'agent', 'operator'),
      ...n(t, 'dbgpt_agent_branch_join'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        outputSection(t, p(t, 'joined_output'), 'joined_output'),
      ],
    },

    // ── RAG ──────────────────────────────────────────────
    {
      ...base('dbgpt_rag_knowledge', 'rag', 'operator'),
      ...n(t, 'dbgpt_rag_knowledge'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'query',
              label: p(t, 'query'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'query'),
              sectionType: 'input' as const,
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'space_name',
              label: p(t, 'space_name'),
              type: 'input',
              value: '',
              placeholder: ph(t, 'space_name'),
              required: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'top_k',
              label: p(t, 'top_k'),
              type: 'number',
              value: 5,
              min: 1,
              sectionType: 'parameter' as const,
              help: hp(t, 'top_k'),
            },
          ],
        },
        outputSection(t, p(t, 'retrieval_result'), 'chunks'),
      ],
    },
    {
      ...base('dbgpt_rag_retrieval', 'rag', 'operator'),
      ...n(t, 'dbgpt_rag_retrieval'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'query',
              label: p(t, 'query'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'query'),
              sectionType: 'input' as const,
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'space_name',
              label: p(t, 'space_name'),
              type: 'input',
              value: '',
              placeholder: ph(t, 'space_name'),
              required: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'top_k',
              label: p(t, 'top_k'),
              type: 'number',
              value: 5,
              min: 1,
              sectionType: 'parameter' as const,
              help: hp(t, 'top_k'),
            },
            {
              key: 'score_threshold',
              label: p(t, 'score_threshold'),
              type: 'slide',
              scope: [0, 1],
              step: 0.01,
              value: 0.3,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'retrieval_result'), 'documents'),
      ],
    },
    {
      ...base('dbgpt_rag_embedding', 'rag', 'operator'),
      ...n(t, 'dbgpt_rag_embedding'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'query',
              label: p(t, 'query'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              sectionType: 'input' as const,
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'top_k',
              label: p(t, 'top_k'),
              type: 'number',
              value: 5,
              min: 1,
              sectionType: 'parameter' as const,
            },
            {
              key: 'score_threshold',
              label: p(t, 'score_threshold'),
              type: 'slide',
              scope: [0, 1],
              step: 0.01,
              value: 0.3,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'retrieval_result'), 'documents'),
      ],
    },
    {
      ...base('dbgpt_rag_rewrite', 'rag', 'operator'),
      ...n(t, 'dbgpt_rag_rewrite'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'query',
              label: p(t, 'original_query'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              sectionType: 'input' as const,
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'nums',
              label: p(t, 'rewrite_nums'),
              type: 'number',
              value: 1,
              min: 1,
              sectionType: 'parameter' as const,
              help: hp(t, 'rewrite_nums'),
            },
          ],
        },
        outputSection(t, p(t, 'rewritten_queries'), 'rewritten_queries'),
      ],
    },
    {
      ...base('dbgpt_rag_summary', 'rag', 'operator'),
      ...n(t, 'dbgpt_rag_summary'),
      group_params: [
        inputSection(t, p(t, 'doc_content')),
        outputSection(t, p(t, 'summary'), 'summary'),
      ],
    },
    {
      ...base('summary_assembler', 'rag', 'operator'),
      ...n(t, 'summary_assembler'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'summary'), 'summary'),
      ],
    },
    {
      ...base('dbgpt_rag_chunk', 'rag', 'operator'),
      ...n(t, 'dbgpt_rag_chunk'),
      group_params: [
        inputSection(t, p(t, 'document')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'chunk_size',
              label: p(t, 'chunk_size'),
              type: 'number',
              value: 512,
              min: 1,
              sectionType: 'parameter' as const,
            },
            {
              key: 'chunk_overlap',
              label: p(t, 'chunk_overlap'),
              type: 'number',
              value: 50,
              min: 0,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'doc_chunks'), 'chunks'),
      ],
    },
    {
      ...base('chunk_manager', 'rag', 'operator'),
      ...n(t, 'chunk_manager'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'chunk_size',
              label: p(t, 'chunk_size'),
              type: 'number',
              value: 512,
              min: 1,
              sectionType: 'parameter' as const,
            },
            {
              key: 'chunk_overlap',
              label: p(t, 'chunk_overlap'),
              type: 'number',
              value: 50,
              min: 0,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'doc_chunks'), 'chunks'),
      ],
    },

    // ── Database（DB-GPT 迁移节点 - 与后端对齐）────────────────────────────

    // ── datasource_retriever: 数据源 schema 检索节点 ──────────────────────
    {
      ...base('datasource_retriever', 'database', 'operator'),
      ...n(t, 'datasource_retriever'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'user_question',
              label: p(t, 'user_question'),
              type: 'var_select_list',
              test: 'var',
              value: [],
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string[]',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'database_id',
              label: p(t, 'database_id'),
              type: 'database_selector',
              value: {
                value: [],
              },
              required: true,
              sectionType: 'parameter' as const,
              help: hp(t, 'database_id'),
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'context'),
              type: 'var',
              value: [{ key: 'context', label: 'context' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── db_schema_retriever: 数据库 schema 中间态检索节点 ──────────────────
    {
      ...base('db_schema_retriever', 'database', 'operator'),
      ...n(t, 'db_schema_retriever'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'database_id',
              label: p(t, 'database_id'),
              type: 'database_selector',
              value: {
                value: [],
              },
              required: true,
              sectionType: 'parameter' as const,
              help: hp(t, 'database_id'),
            },
            {
              key: 'include_rules',
              label: p(t, 'include_rules'),
              type: 'switch',
              value: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'include_field_description',
              label: p(t, 'include_field_description'),
              type: 'switch',
              value: true,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [
                { key: 'schema_context', label: 'schema_context' },
                { key: 'schema_items', label: 'schema_items' },
                { key: 'view_map', label: 'view_map' },
                { key: 'resources', label: 'resources' },
              ],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('db_schema_assembler', 'database', 'operator'),
      ...n(t, 'db_schema_assembler'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'schema_input',
              label: p(t, 'schema_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'database_id',
              label: p(t, 'database_id'),
              type: 'database_selector',
              value: {
                value: [],
              },
              required: false,
              sectionType: 'parameter' as const,
              help: hp(t, 'database_id_optional'),
            },
            {
              key: 'include_rules',
              label: p(t, 'include_rules'),
              type: 'switch',
              value: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'include_field_description',
              label: p(t, 'include_field_description'),
              type: 'switch',
              value: true,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [
                { key: 'schema_context', label: 'schema_context' },
                { key: 'schema_items', label: 'schema_items' },
                { key: 'view_names', label: 'view_names' },
                { key: 'field_names', label: 'field_names' },
              ],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── schema_linking: 数据库 schema linking 节点 ────────────────────────
    {
      ...base('schema_linking', 'database', 'operator'),
      ...n(t, 'schema_linking'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'query_input',
              label: p(t, 'query_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
            {
              key: 'schema_input',
              label: p(t, 'schema_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
              help: hp(t, 'schema_input'),
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'database_id',
              label: p(t, 'database_id'),
              type: 'database_selector',
              value: {
                value: [],
              },
              required: false,
              sectionType: 'parameter' as const,
              help: hp(t, 'database_id_optional'),
            },
            {
              key: 'top_k',
              label: p(t, 'top_k'),
              type: 'number',
              value: 3,
              min: 1,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [
                { key: 'linked_schema', label: 'linked_schema' },
                { key: 'linked_context', label: 'linked_context' },
                { key: 'view_names', label: 'view_names' },
                { key: 'field_names', label: 'field_names' },
                { key: 'schema_items', label: 'schema_items' },
                { key: 'schema_context', label: 'schema_context' },
              ],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── sql_executor: SQL 执行节点 ─────────────────────────────────────────
    {
      ...base('sql_executor', 'database', 'operator'),
      ...n(t, 'sql_executor'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'sql_input',
              label: p(t, 'sql_input'),
              type: 'var_select_list',
              test: 'var',
              value: [],
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string[]',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'database_id',
              label: p(t, 'database_id'),
              type: 'database_selector',
              value: {
                value: [],
              },
              required: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'sql_key',
              label: p(t, 'sql_key'),
              type: 'input',
              value: 'sql',
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'sql_result'),
              type: 'var',
              value: [{ key: 'sql_result', label: 'sql_result' }],
              sectionType: 'output' as const,
              dataType: 'table',
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── excel_duckdb_loader: Excel / CSV 临时 DuckDB 装载节点 ─────────────
    {
      ...base('excel_duckdb_loader', 'database', 'operator'),
      ...n(t, 'excel_duckdb_loader'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'file_input',
              label: p(t, 'file_input'),
              type: 'file_input',
              value: '',
              required: true,
              placeholder: ph(t, 'file_input'),
              help: hp(t, 'file_input'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'sheet_names',
              label: p(t, 'sheet_names'),
              type: 'input_list',
              value: [],
              placeholder: ph(t, 'sheet_names'),
              sectionType: 'parameter' as const,
              dataType: 'string[]',
            },
            {
              key: 'header_row',
              label: p(t, 'header_row'),
              type: 'number',
              value: 1,
              min: 1,
              sectionType: 'parameter' as const,
            },
            {
              key: 'max_sheet_count',
              label: p(t, 'max_sheet_count'),
              type: 'number',
              value: 10,
              min: 1,
              sectionType: 'parameter' as const,
            },
            {
              key: 'max_row_count_per_sheet',
              label: p(t, 'max_row_count_per_sheet'),
              type: 'number',
              value: 50000,
              min: 1,
              sectionType: 'parameter' as const,
            },
            {
              key: 'max_column_count',
              label: p(t, 'max_column_count'),
              type: 'number',
              value: 200,
              min: 1,
              sectionType: 'parameter' as const,
            },
            {
              key: 'sampling_rows_for_infer',
              label: p(t, 'sampling_rows_for_infer'),
              type: 'number',
              value: 200,
              min: 1,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [
                { key: 'duckdb_path', label: 'duckdb_path' },
                { key: 'schema_items', label: 'schema_items' },
                { key: 'schema_context', label: 'schema_context' },
                { key: 'view_names', label: 'view_names' },
                { key: 'sheet_infos', label: 'sheet_infos' },
                { key: 'relation_map', label: 'relation_map' },
              ],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── duckdb_sql_executor: DuckDB SQL 执行节点 ───────────────────────────
    {
      ...base('duckdb_sql_executor', 'database', 'operator'),
      ...n(t, 'duckdb_sql_executor'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'duckdb_path',
              label: p(t, 'duckdb_path'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
            {
              key: 'sql_input',
              label: p(t, 'sql_input'),
              type: 'var_select_list',
              test: 'var',
              value: [],
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string[]',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'sql_key',
              label: p(t, 'sql_key'),
              type: 'input',
              value: 'sql',
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'sql_result'),
              type: 'var',
              value: [{ key: 'sql_result', label: 'sql_result' }],
              sectionType: 'output' as const,
              dataType: 'table',
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── Code ─────────────────────────────────────────────
    {
      ...base('dbgpt_code', 'code', 'operator'),
      ...n(t, 'dbgpt_code'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'code',
              label: p(t, 'code_label'),
              type: 'code',
              value:
                "def main(input_value: str) -> dict:\n    return {'result': input_value}",
              required: true,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'output_label'), 'result'),
      ],
    },
    {
      ...base('dbgpt_code_map', 'code', 'operator'),
      ...n(t, 'dbgpt_code_map'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'code',
              label: p(t, 'mapping_code'),
              type: 'code',
              value:
                'def main(input_value: dict) -> dict:\n    return input_value',
              required: true,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'mapping_result'), 'mapped_result'),
      ],
    },
    {
      ...base('dbgpt_code_dict_req', 'code', 'operator'),
      ...n(t, 'dbgpt_code_dict_req'),
      group_params: [
        inputSection(t, p(t, 'code_dict_input')),
        outputSection(t, p(t, 'model_request'), 'model_request'),
      ],
    },
    {
      ...base('code_dict_to_model_request', 'code', 'operator'),
      ...n(t, 'code_dict_to_model_request'),
      group_params: [
        inputSection(t, p(t, 'code_dict_input')),
        outputSection(t, p(t, 'model_request'), 'model_request'),
      ],
    },

    // ── Common ───────────────────────────────────────────
    {
      ...base('dbgpt_common_prompt', 'common', 'operator'),
      ...n(t, 'dbgpt_common_prompt'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'template',
              label: p(t, 'prompt_template'),
              type: 'var_textarea',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'prompt_template'),
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'full_prompt'), 'prompt'),
      ],
    },
    {
      ...base('dbgpt_common_merge', 'common', 'operator'),
      ...n(t, 'dbgpt_common_merge'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        outputSection(t, p(t, 'dict'), 'merged_dict'),
      ],
    },
    {
      ...base('dbgpt_common_input_parse', 'common', 'operator'),
      ...n(t, 'dbgpt_common_input_parse'),
      group_params: [
        inputSection(t, p(t, 'raw_input')),
        outputSection(t, p(t, 'parsed_result'), 'parsed_input'),
      ],
    },
    {
      ...base('converter', 'type_converter', 'operator'),
      ...n(t, 'converter'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'parsed_result'), 'parsed_input'),
      ],
    },
    {
      ...base('dbgpt_common_join', 'common', 'operator'),
      ...n(t, 'dbgpt_common_join'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'separator',
              label: p(t, 'separator'),
              type: 'input',
              value: '\\n',
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
          ],
        },
        outputSection(t, p(t, 'joined_string'), 'joined'),
      ],
    },
    {
      ...base('string_join', 'common', 'operator'),
      ...n(t, 'string_join'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'separator',
              label: p(t, 'separator'),
              type: 'input',
              value: '\\n',
              sectionType: 'parameter' as const,
              dataType: 'string',
            },
          ],
        },
        outputSection(t, p(t, 'joined_string'), 'joined'),
      ],
    },

    // ── Conversion ───────────────────────────────────────
    {
      ...base('dbgpt_conv_composer', 'conversion', 'operator'),
      ...n(t, 'dbgpt_conv_composer'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'history_key',
              label: p(t, 'history_key'),
              type: 'input',
              value: 'chat_history',
              sectionType: 'parameter' as const,
            },
            {
              key: 'keep_start_rounds',
              label: p(t, 'keep_start_rounds'),
              type: 'number',
              value: 0,
              min: 0,
              sectionType: 'parameter' as const,
            },
            {
              key: 'keep_end_rounds',
              label: p(t, 'keep_end_rounds'),
              type: 'number',
              value: 5,
              min: 0,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'conversation'), 'conversation'),
      ],
    },
    {
      ...base('dbgpt_conv_history', 'conversion', 'operator'),
      ...n(t, 'dbgpt_conv_history'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        outputSection(t, p(t, 'history'), 'history'),
      ],
    },
    // ── Prompt Builder ────────────────────────────────────
    {
      ...base('dbgpt_history_prompt_builder', 'prompt_builder', 'operator'),
      ...n(t, 'dbgpt_history_prompt_builder'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'history',
              label: p(t, 'history'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'prompt_input_dict',
              label: p(t, 'prompt_input_dict'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'formatted_messages'), 'formatted_messages'),
      ],
    },
    {
      ...base('history_prompt_builder', 'prompt_builder', 'operator'),
      ...n(t, 'history_prompt_builder'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'history',
              label: p(t, 'history'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'prompt_input_dict',
              label: p(t, 'prompt_input_dict'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'formatted_messages'), 'formatted_messages'),
      ],
    },
    {
      ...base(
        'dbgpt_knowledge_space_prompt_builder',
        'prompt_builder',
        'operator'
      ),
      ...n(t, 'dbgpt_knowledge_space_prompt_builder'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'user_input',
              label: p(t, 'user_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'related_context',
              label: p(t, 'related_context'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'history',
              label: p(t, 'history'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'formatted_messages'), 'formatted_messages'),
      ],
    },
    // ── Branch & Merge ────────────────────────────────────
    {
      ...base('dbgpt_string_branch_join', 'common', 'operator'),
      ...n(t, 'dbgpt_string_branch_join'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'stream_output',
              label: p(t, 'stream_output'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'not_stream_output',
              label: p(t, 'not_stream_output'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'joined_output'), 'output_value'),
      ],
    },
    {
      ...base('dbgpt_merged_request_builder', 'common', 'operator'),
      ...n(t, 'dbgpt_merged_request_builder'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'model_request',
              label: p(t, 'model_request'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'messages',
              label: p(t, 'messages'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'joined_output'), 'output_value'),
      ],
    },
    {
      ...base('merged_request_builder', 'common', 'operator'),
      ...n(t, 'merged_request_builder'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'request_input',
              label: p(t, 'request_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'messages_input',
              label: p(t, 'messages_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'joined_output'), 'output_value'),
      ],
    },
    {
      ...base('dbgpt_merge_string_to_dict', 'common', 'operator'),
      ...n(t, 'dbgpt_merge_string_to_dict'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'first',
              label: p(t, 'first'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'second',
              label: p(t, 'second'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'dict'), 'output'),
      ],
    },
    {
      ...base('merge_string_to_dict', 'common', 'operator'),
      ...n(t, 'merge_string_to_dict'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'first',
              label: p(t, 'first'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'second',
              label: p(t, 'second'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'dict'), 'output'),
      ],
    },

    // ── Output Parser ────────────────────────────────────
    {
      ...base('dbgpt_parser_streaming', 'output_parser', 'operator'),
      ...n(t, 'dbgpt_parser_streaming'),
      group_params: [
        inputSection(t, p(t, 'stream_input')),
        outputSection(t, p(t, 'formatted_output'), 'formatted_output'),
      ],
    },
    {
      ...base('dbgpt_parser_sql', 'output_parser', 'operator'),
      ...n(t, 'dbgpt_parser_sql'),
      group_params: [
        inputSection(t, p(t, 'model_output_label')),
        outputSection(t, p(t, 'sql_output'), 'sql'),
      ],
    },
    {
      ...base('dbgpt_parser_sql_list', 'output_parser', 'operator'),
      ...n(t, 'dbgpt_parser_sql_list'),
      group_params: [
        inputSection(t, p(t, 'model_output_label')),
        outputSection(t, p(t, 'sql_list_output'), 'sql_list'),
      ],
    },

    // ── output_parser: 结构化输出解析节点 ─────────────────────────────────
    {
      ...base('output_parser', 'output_parser', 'operator'),
      ...n(t, 'output_parser'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'text_input',
              label: p(t, 'text_input'),
              type: 'var_select_list',
              test: 'var',
              value: [],
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string[]',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'parser_type',
              label: p(t, 'parser_type'),
              type: 'select',
              value: 'json',
              options: [
                { label: 'JSON', key: 'json' },
                { label: 'SQL', key: 'sql' },
                { label: 'Regex', key: 'regex' },
              ],
              sectionType: 'parameter' as const,
            },
            {
              key: 'strict',
              label: p(t, 'strict'),
              type: 'switch',
              value: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'schema',
              label: p(t, 'schema'),
              type: 'textarea',
              value: '',
              placeholder: '例如: {"sql": "string", "summary": "string"}',
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'result'), 'result'),
      ],
    },
    {
      ...base('openai_streaming_output', 'output_parser', 'operator'),
      ...n(t, 'openai_streaming_output'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'response_input',
              label: p(t, 'response_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'reasoning_input',
              label: p(t, 'reasoning_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'chunk_size',
              label: p(t, 'chunk_size'),
              type: 'number',
              value: 20,
              min: 1,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [{ key: 'output', label: 'output' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('common_streaming_output', 'output_parser', 'operator'),
      ...n(t, 'common_streaming_output'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'reasoning_input',
              label: p(t, 'reasoning_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'chunk_size',
              label: p(t, 'chunk_size'),
              type: 'number',
              value: 20,
              min: 1,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [{ key: 'output', label: 'output' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── query_rewrite: 查询重写节点 ───────────────────────────────────────
    {
      ...base('query_rewrite', 'rag', 'operator'),
      ...n(t, 'query_rewrite'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'query_input',
              label: p(t, 'query_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
            {
              key: 'context_input',
              label: p(t, 'context_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'rewritten_query'), 'rewritten_query'),
      ],
    },
    {
      ...base('embedding_retriever', 'rag', 'operator'),
      ...n(t, 'embedding_retriever'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'query_input',
              label: p(t, 'query_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'knowledge',
              label: p(t, 'knowledge'),
              type: 'knowledge_select_multi',
              placeholder: ph(t, 'space_name'),
              value: {
                type: 'knowledge',
                value: [],
              },
              required: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'top_k',
              label: p(t, 'top_k'),
              type: 'number',
              value: 5,
              min: 1,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [
                { key: 'documents', label: 'documents' },
                { key: 'context', label: 'context' },
                { key: 'top_1', label: 'top_1' },
              ],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── rerank: 重排节点 ────────────────────────────────────────────────
    {
      ...base('rerank', 'rag', 'operator'),
      ...n(t, 'rerank'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'query_input',
              label: p(t, 'query_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
            {
              key: 'candidates_input',
              label: p(t, 'candidates_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'top_n',
              label: p(t, 'top_n'),
              type: 'number',
              value: 3,
              min: 1,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'reranked_results'), 'reranked_results'),
      ],
    },

    // ── intent_detection: 意图识别节点 ─────────────────────────────────────
    {
      ...base('intent_detection', 'common', 'operator'),
      ...n(t, 'intent_detection'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'user_input',
              label: p(t, 'user_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'intent'), 'intent'),
      ],
    },

    // ── prompt_builder: Prompt 组装节点 ─────────────────────────────────
    {
      ...base('prompt_builder', 'prompt_builder', 'operator'),
      ...n(t, 'prompt_builder'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'human_prompt',
              label: p(t, 'human_prompt'),
              type: 'var_textarea',
              value: '',
              placeholder: ph(t, 'prompt_template'),
              sectionType: 'parameter' as const,
            },
            {
              key: 'system_prompt',
              label: p(t, 'system_prompt'),
              type: 'var_textarea',
              value: '',
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'full_prompt'), 'prompt'),
      ],
    },

    // ── dynamic_prompt_builder: 动态 Prompt 组装节点 ─────────────────────
    {
      ...base('dynamic_prompt_builder', 'prompt_builder', 'operator'),
      ...n(t, 'dynamic_prompt_builder'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'message_templates',
              label: p(t, 'message_templates'),
              type: 'textarea',
              value: '',
              placeholder: ph(t, 'message_templates_ph'),
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'formatted_messages'), 'formatted_messages'),
      ],
    },

    // ── request_builder: 模型请求组装节点 ────────────────────────────────
    {
      ...base('request_builder', 'llm', 'operator'),
      ...n(t, 'request_builder'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        outputSection(t, p(t, 'model_request'), 'model_request'),
      ],
    },

    // ── conversation_composer: 对话组装节点 ────────────────────────────────
    {
      ...base('conversation_composer', 'prompt_builder', 'operator'),
      ...n(t, 'conversation_composer'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'history_count',
              label: p(t, 'history_count'),
              type: 'number',
              value: 10,
              min: 0,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'conversation'), 'conversation'),
      ],
    },

    // ── chat_history_prompt_composer: 历史消息组装节点 ───────────────────
    {
      ...base('chat_history_prompt_composer', 'prompt_builder', 'operator'),
      ...n(t, 'chat_history_prompt_composer'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
            {
              key: 'messages_input',
              label: p(t, 'messages_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
            {
              key: 'history_input',
              label: p(t, 'history_input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: false,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'history_count',
              label: p(t, 'history_count'),
              type: 'number',
              value: 10,
              min: 0,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'formatted_messages'), 'formatted_messages'),
      ],
    },

    // ── pre_chat_history_load: 预加载历史节点 ───────────────────────────
    {
      ...base('pre_chat_history_load', 'prompt_builder', 'operator'),
      ...n(t, 'pre_chat_history_load'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'history_count',
              label: p(t, 'history_count'),
              type: 'number',
              value: 10,
              min: 0,
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'history'), 'history'),
      ],
    },

    // ── embedding_assembler: 检索结果装配节点 ───────────────────────────
    {
      ...base('embedding_assembler', 'rag', 'operator'),
      ...n(t, 'embedding_assembler'),
      group_params: [
        {
          name: sec(t, 'input'),
          sectionType: 'input' as const,
          params: [
            {
              key: 'input',
              label: p(t, 'input'),
              type: 'var_select',
              test: 'var',
              value: '',
              required: true,
              placeholder: ph(t, 'input_var'),
              sectionType: 'input' as const,
              dataType: 'string',
              connectable: true,
            },
          ],
        },
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'max_items',
              label: p(t, 'max_items'),
              type: 'number',
              value: 5,
              min: 1,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'output',
              label: p(t, 'output'),
              type: 'var',
              value: [
                { key: 'assembled_context', label: 'assembled_context' },
                { key: 'documents', label: 'documents' },
                { key: 'top_1', label: 'top_1' },
              ],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── Sender ───────────────────────────────────────────
    {
      ...base('dbgpt_sender_http', 'sender', 'operator'),
      ...n(t, 'dbgpt_sender_http'),
      group_params: [
        inputSection(t, p(t, 'send_data')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'url',
              label: p(t, 'target_url'),
              type: 'input',
              value: '',
              placeholder: ph(t, 'target_url'),
              required: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'method',
              label: p(t, 'methods'),
              type: 'select',
              value: 'POST',
              options: [
                { label: 'GET', key: 'GET' },
                { label: 'POST', key: 'POST' },
                { label: 'PUT', key: 'PUT' },
                { label: 'DELETE', key: 'DELETE' },
              ],
              sectionType: 'parameter' as const,
            },
          ],
        },
        outputSection(t, p(t, 'response'), 'response'),
      ],
    },

    // ── Type Converter ───────────────────────────────────
    ...(
      [
        'dbgpt_tc_str_int',
        'dbgpt_tc_str_float',
        'dbgpt_tc_str_bool',
        'dbgpt_tc_int_str',
        'dbgpt_tc_float_str',
        'dbgpt_tc_bool_str',
        'dbgpt_tc_output_dict',
      ] as const
    ).map((type) => converterNode(t, type)),

    // ── Example ──────────────────────────────────────────
    {
      ...base('dbgpt_example_tags', 'example', 'operator'),
      ...n(t, 'dbgpt_example_tags'),
      group_params: [
        inputSection(t, p(t, 'input_value')),
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'tags',
              label: p(t, 'tags'),
              type: 'input_list',
              value: [],
              placeholder: ph(t, 'tags'),
              sectionType: 'parameter' as const,
              dataType: 'string[]',
            },
          ],
        },
        outputSection(t, p(t, 'tagged_output'), 'tagged_output'),
      ],
    },

    // ══════════════════════════════════════════════════════
    // RESOURCE NODES
    // ══════════════════════════════════════════════════════

    // ── LLM Client ───────────────────────────────────────
    ...(
      [
        {
          type: 'dbgpt_res_llm_openai',
          params: [
            { key: 'api_key', lk: 'model' },
            { key: 'api_base', lk: 'model' },
            { key: 'model', lk: 'model' },
          ],
          defaults: ['', 'https://api.openai.com/v1', 'gpt-4'],
        },
        {
          type: 'dbgpt_res_llm_claude',
          params: [
            { key: 'api_key', lk: 'model' },
            { key: 'model', lk: 'model' },
          ],
          defaults: ['', 'claude-sonnet-4-20250514'],
        },
        {
          type: 'dbgpt_res_llm_deepseek',
          params: [
            { key: 'api_key', lk: 'model' },
            { key: 'model', lk: 'model' },
          ],
          defaults: ['', 'deepseek-chat'],
        },
        {
          type: 'dbgpt_res_llm_tongyi',
          params: [
            { key: 'api_key', lk: 'model' },
            { key: 'model', lk: 'model' },
          ],
          defaults: ['', 'qwen-max'],
        },
        {
          type: 'dbgpt_res_llm_zhipu',
          params: [
            { key: 'api_key', lk: 'model' },
            { key: 'model', lk: 'model' },
          ],
          defaults: ['', 'glm-4'],
        },
        {
          type: 'dbgpt_res_llm_ollama',
          params: [
            { key: 'api_base', lk: 'model' },
            { key: 'model', lk: 'model' },
          ],
          defaults: ['http://localhost:11434', 'llama3'],
        },
      ] as const
    ).map(({ type, params, defaults }) => ({
      ...base(type, 'llm_client', 'resource'),
      ...n(t, type),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: params.map((pp, i) => ({
            key: pp.key,
            label:
              pp.key === 'api_key'
                ? 'API Key'
                : pp.key === 'api_base'
                  ? 'API Base URL'
                  : p(t, 'model'),
            type: 'input',
            value: defaults[i],
            sectionType: 'parameter' as const,
            dataType: 'string',
          })),
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'llm_client',
              label: 'LLM Client',
              type: 'var',
              value: [{ key: 'llm_client', label: 'llm_client' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    })),

    // ── Database Connectors ──────────────────────────────
    ...(
      [
        { type: 'dbgpt_res_db_mysql', port: 3306 },
        { type: 'dbgpt_res_db_pg', port: 5432 },
        { type: 'dbgpt_res_db_sqlite', port: 0 },
        { type: 'dbgpt_res_db_clickhouse', port: 8123 },
        { type: 'dbgpt_res_db_oracle', port: 1521 },
        { type: 'dbgpt_res_db_mssql', port: 1433 },
        { type: 'dbgpt_res_db_duckdb', port: 0 },
        { type: 'dbgpt_res_db_oceanbase', port: 2881 },
        { type: 'dbgpt_res_db_gaussdb', port: 5432 },
        { type: 'dbgpt_res_db_opengauss', port: 5432 },
        { type: 'dbgpt_res_db_vertica', port: 5433 },
        { type: 'dbgpt_res_db_starrocks', port: 9030 },
        { type: 'dbgpt_res_db_spark', port: 0 },
        { type: 'dbgpt_res_db_doris', port: 9030 },
        { type: 'dbgpt_res_db_hive', port: 10000 },
        { type: 'dbgpt_res_db_tugraph', port: 7687 },
        { type: 'dbgpt_res_db_neo4j', port: 7687 },
      ] as const
    ).map(({ type, port }) => ({
      ...base(type, 'database', 'resource'),
      ...n(t, type),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params:
            type === 'dbgpt_res_db_spark'
              ? [
                  {
                    key: 'path',
                    label: p(t, 'path'),
                    type: 'input',
                    value: '',
                    required: true,
                    sectionType: 'parameter' as const,
                  },
                ]
              : [
                  {
                    key: 'host',
                    label: p(t, 'host'),
                    type: 'input',
                    value: 'localhost',
                    sectionType: 'parameter' as const,
                  },
                  {
                    key: 'port',
                    label: p(t, 'port'),
                    type: 'number',
                    value: port,
                    sectionType: 'parameter' as const,
                  },
                  {
                    key: 'database',
                    label: p(t, 'database'),
                    type: 'input',
                    value: '',
                    required: true,
                    sectionType: 'parameter' as const,
                  },
                  {
                    key: 'username',
                    label: p(t, 'username'),
                    type: 'input',
                    value: '',
                    sectionType: 'parameter' as const,
                  },
                  {
                    key: 'password',
                    label: p(t, 'password'),
                    type: 'input',
                    value: '',
                    sectionType: 'parameter' as const,
                  },
                ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'db_connection',
              label: p(t, 'db_connection'),
              type: 'var',
              value: [{ key: 'db_connection', label: 'db_connection' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    })),

    // ── Prompt ────────────────────────────────────────────
    {
      ...base('dbgpt_res_prompt_tpl', 'prompt', 'resource'),
      ...n(t, 'dbgpt_res_prompt_tpl'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'system_message',
              label: p(t, 'system_message'),
              type: 'textarea',
              value: '',
              placeholder: ph(t, 'system_message'),
              sectionType: 'parameter' as const,
            },
            {
              key: 'human_message',
              label: p(t, 'human_message'),
              type: 'textarea',
              value: '{input}',
              placeholder: ph(t, 'human_message'),
              required: true,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'prompt',
              label: 'Prompt',
              type: 'var',
              value: [{ key: 'prompt_template', label: 'prompt_template' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── Embeddings ────────────────────────────────────────
    ...(
      [
        {
          type: 'dbgpt_res_embed_hf',
          params: [
            {
              key: 'model_name',
              label: 'model_name',
              def: 'sentence-transformers/all-MiniLM-L6-v2',
            },
          ],
        },
        {
          type: 'dbgpt_res_embed_openai',
          params: [
            { key: 'api_key', label: 'API Key', def: '' },
            { key: 'model', label: 'model', def: 'text-embedding-3-small' },
          ],
        },
        {
          type: 'dbgpt_res_embed_ollama',
          params: [
            {
              key: 'api_base',
              label: 'API Base',
              def: 'http://localhost:11434',
            },
            { key: 'model', label: 'model', def: 'nomic-embed-text' },
          ],
        },
      ] as const
    ).map(({ type, params }) => ({
      ...base(type, 'embeddings', 'resource'),
      ...n(t, type),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: params.map((pp) => ({
            key: pp.key,
            label:
              pp.label === 'model_name'
                ? p(t, 'model_name')
                : pp.label === 'model'
                  ? p(t, 'model')
                  : pp.label,
            type: 'input',
            value: pp.def,
            sectionType: 'parameter' as const,
          })),
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'embeddings',
              label: 'Embeddings',
              type: 'var',
              value: [{ key: 'embeddings', label: 'embeddings' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    })),

    // ── Vector Store ─────────────────────────────────────
    ...(
      [
        'dbgpt_res_vs_chroma',
        'dbgpt_res_vs_milvus',
        'dbgpt_res_vs_weaviate',
        'dbgpt_res_vs_pgvector',
        'dbgpt_res_vs_es',
      ] as const
    ).map((type) => ({
      ...base(type, 'vector_store', 'resource'),
      ...n(t, type),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'host',
              label: p(t, 'host'),
              type: 'input',
              value: 'localhost',
              sectionType: 'parameter' as const,
            },
            {
              key: 'port',
              label: p(t, 'port'),
              type: 'number',
              value: 8000,
              sectionType: 'parameter' as const,
            },
            {
              key: 'collection_name',
              label: p(t, 'collection_name'),
              type: 'input',
              value: '',
              placeholder: ph(t, 'collection_name'),
              required: true,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'vector_store',
              label: 'Vector Store',
              type: 'var',
              value: [{ key: 'vector_store', label: 'vector_store' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    })),

    // ── Knowledge Graph ──────────────────────────────────
    ...(['dbgpt_res_kg_tugraph', 'dbgpt_res_kg_neo4j'] as const).map(
      (type) => ({
        ...base(type, 'knowledge_graph', 'resource'),
        ...n(t, type),
        group_params: [
          {
            name: sec(t, 'parameter'),
            sectionType: 'parameter' as const,
            params: [
              {
                key: 'host',
                label: p(t, 'host'),
                type: 'input',
                value: 'localhost',
                sectionType: 'parameter' as const,
              },
              {
                key: 'port',
                label: p(t, 'port'),
                type: 'number',
                value: 7687,
                sectionType: 'parameter' as const,
              },
              {
                key: 'username',
                label: p(t, 'username'),
                type: 'input',
                value: '',
                sectionType: 'parameter' as const,
              },
              {
                key: 'password',
                label: p(t, 'password'),
                type: 'input',
                value: '',
                sectionType: 'parameter' as const,
              },
            ],
          },
          {
            name: sec(t, 'output'),
            sectionType: 'output' as const,
            params: [
              {
                key: 'kg_store',
                label: 'KG Store',
                type: 'var',
                value: [{ key: 'kg_store', label: 'kg_store' }],
                sectionType: 'output' as const,
                readonly: true,
                connectable: true,
              },
            ],
          },
        ],
      })
    ),

    // ── Agent Resources ──────────────────────────────────
    {
      ...base('dbgpt_res_agent_awel', 'agent', 'resource'),
      ...n(t, 'dbgpt_res_agent_awel'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'agent_name',
              label: p(t, 'agent_name'),
              type: 'input',
              value: '',
              required: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'agent_role',
              label: p(t, 'agent_role'),
              type: 'textarea',
              value: '',
              placeholder: ph(t, 'agent_role'),
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'agent',
              label: 'Agent',
              type: 'var',
              value: [{ key: 'agent', label: 'agent' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('dbgpt_res_agent_tool', 'agent', 'resource'),
      ...n(t, 'dbgpt_res_agent_tool'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'tool_names',
              label: p(t, 'tool_names'),
              type: 'input_list',
              value: [],
              placeholder: ph(t, 'tool_names'),
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'tools',
              label: 'ToolPack',
              type: 'var',
              value: [{ key: 'tools', label: 'tools' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── RAG Resources ────────────────────────────────────
    {
      ...base('dbgpt_res_rag_splitter', 'rag', 'resource'),
      ...n(t, 'dbgpt_res_rag_splitter'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'chunk_size',
              label: p(t, 'chunk_size'),
              type: 'number',
              value: 512,
              min: 1,
              sectionType: 'parameter' as const,
            },
            {
              key: 'chunk_overlap',
              label: p(t, 'chunk_overlap'),
              type: 'number',
              value: 50,
              min: 0,
              sectionType: 'parameter' as const,
            },
            {
              key: 'separator',
              label: p(t, 'separator'),
              type: 'input',
              value: '\\n\\n',
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'splitter',
              label: 'Splitter',
              type: 'var',
              value: [{ key: 'splitter', label: 'splitter' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('dbgpt_res_rag_reranker', 'rag', 'resource'),
      ...n(t, 'dbgpt_res_rag_reranker'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'model_name',
              label: p(t, 'reranker_model'),
              type: 'input',
              value: '',
              placeholder: ph(t, 'reranker_model'),
              required: true,
              sectionType: 'parameter' as const,
            },
            {
              key: 'top_n',
              label: p(t, 'top_k'),
              type: 'number',
              value: 5,
              min: 1,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'reranker',
              label: 'Reranker',
              type: 'var',
              value: [{ key: 'reranker', label: 'reranker' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── HTTP Body ─────────────────────────────────────────
    {
      ...base('dbgpt_res_http_request', 'http_body', 'resource'),
      ...n(t, 'dbgpt_res_http_request'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'content_type',
              label: p(t, 'content_type'),
              type: 'select',
              value: 'application/json',
              options: [
                { label: 'JSON', key: 'application/json' },
                { label: 'Form', key: 'application/x-www-form-urlencoded' },
                { label: 'Text', key: 'text/plain' },
              ],
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'body',
              label: 'Request Body',
              type: 'var',
              value: [{ key: 'request_body', label: 'request_body' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('dbgpt_res_http_response', 'http_body', 'resource'),
      ...n(t, 'dbgpt_res_http_response'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'media_type',
              label: p(t, 'media_type'),
              type: 'select',
              value: 'application/json',
              options: [
                { label: 'JSON', key: 'application/json' },
                { label: 'Text', key: 'text/plain' },
                { label: 'SSE', key: 'text/event-stream' },
              ],
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'body',
              label: 'Response Body',
              type: 'var',
              value: [{ key: 'response_body', label: 'response_body' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },

    // ── Storage / Serializer / Full Text ─────────────────
    {
      ...base('dbgpt_res_storage', 'storage', 'resource'),
      ...n(t, 'dbgpt_res_storage'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'storage_type',
              label: p(t, 'storage_type'),
              type: 'select',
              value: 'local',
              options: [
                { label: p(t, 'storage_local'), key: 'local' },
                { label: p(t, 'storage_remote'), key: 'remote' },
              ],
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'storage',
              label: 'Storage',
              type: 'var',
              value: [{ key: 'storage', label: 'storage' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('dbgpt_res_serializer', 'serializer', 'resource'),
      ...n(t, 'dbgpt_res_serializer'),
      group_params: [
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'serializer',
              label: 'Serializer',
              type: 'var',
              value: [{ key: 'serializer', label: 'serializer' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
    {
      ...base('dbgpt_res_ft', 'full_text', 'resource'),
      ...n(t, 'dbgpt_res_ft'),
      group_params: [
        {
          name: sec(t, 'parameter'),
          sectionType: 'parameter' as const,
          params: [
            {
              key: 'index_name',
              label: p(t, 'index_name'),
              type: 'input',
              value: '',
              placeholder: ph(t, 'index_name'),
              required: true,
              sectionType: 'parameter' as const,
            },
          ],
        },
        {
          name: sec(t, 'output'),
          sectionType: 'output' as const,
          params: [
            {
              key: 'ft_store',
              label: 'Full Text Store',
              type: 'var',
              value: [{ key: 'ft_store', label: 'ft_store' }],
              sectionType: 'output' as const,
              readonly: true,
              connectable: true,
            },
          ],
        },
      ],
    },
  ]
}
