/**
 * 问数节点（DB-GPT AWEL）工作流结构测试
 *
 * 覆盖范围：
 * 1. 所有 DB-GPT 节点的结构完整性（group_params 包含 input/parameter/output 三类 section）
 * 2. 多输入/多输出节点的独立端点数量
 * 3. 资源节点（LLaM Client / Database / Vector Store 等）的输出变量
 * 4. 节点 i18n 文案完整性（中英文）
 * 5. 工具节点与 DB-GPT 节点不重叠
 */
import enFlow from '@/../locales/en/flow.json'
import zhFlow from '@/../locales/zh/flow.json'
import { i18n } from '@/i18n'
import { describe, expect, it } from 'vitest'
import { buildDbgptTemplates } from './workFlow.dbgpt'

// ─── 多输入/多输出节点期望 ────────────────────────────────────
const MULTI_IO_NODES = [
  {
    type: 'dbgpt_llm_branch',
    inputs: 1,
    outputs: 2,
    outputKeys: ['streaming_request', 'not_streaming_request'],
  },
  {
    type: 'dbgpt_llm_branch_join',
    inputs: 2,
    outputs: 1,
    inputKeys: ['stream_output', 'not_stream_output'],
  },
  {
    type: 'dbgpt_trigger_http',
    inputs: 0,
    outputs: 2,
    outputKeys: ['request_body', 'request_string_messages'],
  },
  {
    type: 'dbgpt_history_prompt_builder',
    inputs: 2,
    outputs: 1,
    inputKeys: ['history', 'prompt_input_dict'],
  },
  {
    type: 'dbgpt_knowledge_space_prompt_builder',
    inputs: 3,
    outputs: 1,
    inputKeys: ['user_input', 'related_context', 'history'],
  },
  {
    type: 'dbgpt_string_branch_join',
    inputs: 2,
    outputs: 1,
    inputKeys: ['stream_output', 'not_stream_output'],
  },
  {
    type: 'dbgpt_merged_request_builder',
    inputs: 2,
    outputs: 1,
    inputKeys: ['model_request', 'messages'],
  },
  {
    type: 'dbgpt_merge_string_to_dict',
    inputs: 2,
    outputs: 1,
    inputKeys: ['first', 'second'],
  },
] as const

describe('问数节点 — DB-GPT AWEL 工作流模板', () => {
  describe('基础结构', () => {
    it('buildDbgptTemplates 返回非空数组', () => {
      const templates = buildDbgptTemplates()
      expect(templates.length).toBeGreaterThan(0)
    })

    it('每个节点都有 source=dbgpt', () => {
      const templates = buildDbgptTemplates()
      templates.forEach((t) => {
        expect(t.source).toBe('dbgpt')
      })
    })

    it('每个节点都有 nodeKind', () => {
      const templates = buildDbgptTemplates()
      templates.forEach((t) => {
        expect(t.nodeKind).toMatch(/^(operator|resource)$/)
      })
    })

    it('每个节点都有 group_params 且非空', () => {
      const templates = buildDbgptTemplates()
      templates.forEach((t) => {
        expect(t.group_params).toBeDefined()
        expect(t.group_params.length).toBeGreaterThan(0)
      })
    })

    it('所有节点在中英文 locale 中都有文案', () => {
      const templates = buildDbgptTemplates()
      for (const t of templates) {
        expect(
          zhFlow.dbgpt.node[t.type],
          `zh missing: ${t.type}`
        ).toBeTruthy()
        expect(
          enFlow.dbgpt.node[t.type],
          `en missing: ${t.type}`
        ).toBeTruthy()
        expect(zhFlow.dbgpt.node[t.type].name).toBeTruthy()
        expect(enFlow.dbgpt.node[t.type].name).toBeTruthy()
        expect(zhFlow.dbgpt.node[t.type].desc).toBeTruthy()
        expect(enFlow.dbgpt.node[t.type].desc).toBeTruthy()
      }
    })
  })

  describe('节点分类 — category 分布', () => {
    it('operator 类型节点不为空', () => {
      const templates = buildDbgptTemplates()
      const operators = templates.filter((t) => t.nodeKind === 'operator')
      expect(operators.length).toBeGreaterThan(0)
    })

    it('resource 类型节点不为空', () => {
      const templates = buildDbgptTemplates()
      const resources = templates.filter((t) => t.nodeKind === 'resource')
      expect(resources.length).toBeGreaterThan(0)
    })

    it('数据库资源节点有 17 个', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const dbNodes = templates.filter(
        (t) => t.nodeKind === 'resource' && t.category === 'database'
      )
      expect(dbNodes).toHaveLength(17)
    })
  })

  describe('sectionType 结构 — input / parameter / output', () => {
    it('operator 节点必须包含 input section', () => {
      const templates = buildDbgptTemplates()
      const operators = templates.filter((t) => t.nodeKind === 'operator')
      for (const op of operators) {
        const hasInput = op.group_params.some(
          (g) => g.sectionType === 'input'
        )
        expect(hasInput, `${op.type} missing input section`).toBe(true)
      }
    })

    it('operator 节点必须包含 output section', () => {
      const templates = buildDbgptTemplates()
      const operators = templates.filter((t) => t.nodeKind === 'operator')
      for (const op of operators) {
        const hasOutput = op.group_params.some(
          (g) => g.sectionType === 'output'
        )
        expect(hasOutput, `${op.type} missing output section`).toBe(true)
      }
    })

    it('resource 节点必须包含 output section', () => {
      const templates = buildDbgptTemplates()
      const resources = templates.filter((t) => t.nodeKind === 'resource')
      for (const res of resources) {
        const hasOutput = res.group_params.some(
          (g) => g.sectionType === 'output'
        )
        expect(hasOutput, `${res.type} missing output section`).toBe(true)
      }
    })

    it('connectable=true 的变量 param 必须有 connectable', () => {
      const templates = buildDbgptTemplates()
      templates.forEach((t) => {
        t.group_params.forEach((g) => {
          g.params.forEach((p) => {
            if (p.connectable === true) {
              expect(p.type).toMatch(/^(var|var_select)$/)
            }
          })
        })
      })
    })
  })

  describe('多输入/多输出节点 — 独立端点数量', () => {
    it.each(MULTI_IO_NODES)(
      '$type — inputs:$inputs outputs:$outputs',
      async (node) => {
        await i18n.changeLanguage('zh')
        const templates = buildDbgptTemplates()
        const target = templates.find((t) => t.type === node.type)
        expect(target, `${node.type} not found`).toBeTruthy()

        const inputSections = target?.group_params.filter(
          (g) => g.sectionType === 'input'
        )
        const outputSections = target?.group_params.filter(
          (g) => g.sectionType === 'output'
        )

        if (node.inputs > 0) {
          expect(
            inputSections?.length,
            `${node.type} expected ${node.inputs} input section(s), got ${inputSections?.length}`
          ).toBe(node.inputs)
        }

        if (node.outputs > 0) {
          expect(
            outputSections?.length,
            `${node.type} expected ${node.outputs} output section(s), got ${outputSections?.length}`
          ).toBe(node.outputs)
        }

        if (node.inputKeys) {
          const actualInputKeys = inputSections
            ?.map((s) => s.params.map((p) => p.key))
            .flat()
          node.inputKeys.forEach((k) => {
            expect(
              actualInputKeys,
              `${node.type} missing input key: ${k}`
            ).toContain(k)
          })
        }

        if (node.outputKeys) {
          const actualOutputKeys = outputSections
            ?.map((s) => s.params.map((p) => p.key))
            .flat()
          node.outputKeys.forEach((k) => {
            expect(
              actualOutputKeys,
              `${node.type} missing output key: ${k}`
            ).toContain(k)
          })
        }
      }
    )
  })

  describe('输入变量 param 的 required 属性', () => {
    it('sectionType=input 的 var_select 参数 required=true', () => {
      const templates = buildDbgptTemplates()
      templates.forEach((t) => {
        t.group_params.forEach((g) => {
          if (g.sectionType === 'input') {
            g.params.forEach((p) => {
              if (p.type === 'var_select') {
                // input 类 var_select 应该 required
                expect(p.required).toBe(true)
              }
            })
          }
        })
      })
    })
  })

  describe('output 变量 — readonly 和 connectable', () => {
    it('output section 中的 var 类型参数是 readonly 和 connectable', () => {
      const templates = buildDbgptTemplates()
      templates.forEach((t) => {
        t.group_params.forEach((g) => {
          if (g.sectionType === 'output') {
            g.params.forEach((p) => {
              if (p.type === 'var') {
                expect(p.readonly).toBe(true)
                expect(p.connectable).toBe(true)
              }
            })
          }
        })
      })
    })
  })

  describe('i18n — param labels 完整性', () => {
    it('所有 param key 在 zh/en locale 中都有对应文案', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const allParamKeys = new Set<string>()

      templates.forEach((t) => {
        t.group_params.forEach((g) => {
          g.params.forEach((p) => {
            if (
              p.type === 'var_select' ||
              p.type === 'var' ||
              p.type === 'input'
            ) {
              allParamKeys.add(p.key)
            }
          })
        })
      })

      for (const key of allParamKeys) {
        expect(
          zhFlow.dbgpt.param[key],
          `zh param missing: ${key}`
        ).toBeTruthy()
        expect(
          enFlow.dbgpt.param[key],
          `en param missing: ${key}`
        ).toBeTruthy()
      }
    })
  })

  describe('dbgpt_llm_branch — 分支路由场景', () => {
    it('branch 节点有且仅有 1 个输入', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const node = templates.find((t) => t.type === 'dbgpt_llm_branch')
      const inputs = node?.group_params.filter((g) => g.sectionType === 'input')
      expect(inputs).toHaveLength(1)
    })

    it('streaming_request 和 not_streaming_request 是两个独立 output section', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const node = templates.find((t) => t.type === 'dbgpt_llm_branch')
      const outputs = node?.group_params.filter((g) => g.sectionType === 'output')
      expect(outputs).toHaveLength(2)
      const keys = outputs?.map((o) => o.params[0].key)
      expect(keys).toContain('streaming_request')
      expect(keys).toContain('not_streaming_request')
    })
  })

  describe('dbgpt_llm_branch_join — 分支汇合场景', () => {
    it('branch_join 节点有且仅有 2 个输入 section', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const node = templates.find((t) => t.type === 'dbgpt_llm_branch_join')
      const inputs = node?.group_params.filter((g) => g.sectionType === 'input')
      expect(inputs).toHaveLength(2)
    })

    it('stream_output 和 not_stream_output 是两个独立 input section', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const node = templates.find((t) => t.type === 'dbgpt_llm_branch_join')
      const inputs = node?.group_params.filter((g) => g.sectionType === 'input')
      const keys = inputs?.map((i) => i.params[0].key)
      expect(keys).toContain('stream_output')
      expect(keys).toContain('not_stream_output')
    })
  })

  describe('trigger_http — 双输出端点', () => {
    it('有 request_body 和 request_string_messages 两个独立输出', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const node = templates.find((t) => t.type === 'dbgpt_trigger_http')
      const outputs = node?.group_params.filter((g) => g.sectionType === 'output')
      expect(outputs).toHaveLength(2)
      const keys = outputs?.map((o) => o.params[0].key)
      expect(keys).toContain('request_body')
      expect(keys).toContain('request_string_messages')
    })
  })

  describe('dbgpt_merge_string_to_dict — 多输入场景', () => {
    it('first 和 second 作为两个独立输入 section', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const node = templates.find(
        (t) => t.type === 'dbgpt_merge_string_to_dict'
      )
      const inputs = node?.group_params.filter((g) => g.sectionType === 'input')
      expect(inputs).toHaveLength(2)
      const keys = inputs?.map((i) => i.params[0].key)
      expect(keys).toContain('first')
      expect(keys).toContain('second')
    })
  })

  describe('dbgpt_merged_request_builder — 多输入场景', () => {
    it('model_request 和 messages 作为两个独立输入 section', async () => {
      await i18n.changeLanguage('zh')
      const templates = buildDbgptTemplates()
      const node = templates.find(
        (t) => t.type === 'dbgpt_merged_request_builder'
      )
      const inputs = node?.group_params.filter((g) => g.sectionType === 'input')
      expect(inputs).toHaveLength(2)
      const keys = inputs?.map((i) => i.params[0].key)
      expect(keys).toContain('model_request')
      expect(keys).toContain('messages')
    })
  })
})
