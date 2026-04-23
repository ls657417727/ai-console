import { useEffect, useRef, useState, type DependencyList } from 'react'
import {
  configGetAssistantLlmGet,
  configGetWorkflowLlmGet,
  workflowReportCopyPost,
  type AssistantLLMConfig,
  type WorkflowLLMConfig,
} from '@/servers'
import {
  type Edge,
  type Node,
  type ReactFlowJsonObject,
  type Viewport,
} from '@xyflow/react'
import i18next from 'i18next'
import { cloneDeep } from 'lodash-es'
import type { TabsState } from '@/features/space/build/flow/tabs'

type FlowParam<TValue = unknown> = {
  key: string
  type: string
  value: TValue
  label?: string
  desc?: string
  global?: string
  tab?: string
  help?: string
  min?: number
  required?: boolean
  options?: unknown[]
  test?: string
  hidden?: boolean
  varZh?: Record<string, string>
}

type FlowParamGroup = {
  name?: string
  params: FlowParam[]
}

type FlowTabOption = {
  label: string
  key: string
  help?: string
}

type FlowTab = {
  value: string
  options: FlowTabOption[]
}

type FlowNodeData = {
  id?: string
  name?: string
  type: string
  group_params: FlowParamGroup[]
  tab?: FlowTab
}

type FlowNode = Node<FlowNodeData>

type FlowPosition = {
  x: number
  y: number
}

type FlowSelection = {
  nodes: Node[]
  edges: Edge[]
}

type InputListItem = {
  key: string
  value: string
}

type VarOutputItem = {
  key: string
}

type FormInputItem = {
  type: string
  key: string
  file_content?: string
  file_path?: string
  file_type?: string
  image_file?: string
}

type ToolApiParam = {
  name: string
  description?: string
  required?: boolean
}

type ToolChild = {
  id: string
  tool_key: string
  name: string
  desc?: string
  api_params: ToolApiParam[]
}

type ToolTreeInput = {
  name: string
  is_preset?: boolean
  children: ToolChild[]
}

type ToolTreeNode = {
  id: string
  tool_key: string
  type: 'tool'
  name: string
  description?: string
  group_params: FlowParamGroup[]
}

type ToolTree = {
  name: string
  is_preset?: boolean
  children: ToolTreeNode[]
}

type ReportParamValue = {
  version_key?: string
}

type ImportableFlow = {
  nodes: FlowNode[]
  edges: Edge[]
  viewport: Viewport
  source?: string
} & Record<string, unknown>

// 节点名称自动命名
export function autoNodeName(
  nodes: Array<Node<Record<string, unknown>>>,
  name: string
): string {
  let newName = name
  let counter = 1

  // 检查新名称是否已经存在于 nodes 中
  while (
    nodes.some((node) => (node.data as { name?: string }).name === newName)
  ) {
    counter++
    const _name = name.replace(/\d+$/, '')
    newName = `${_name}${counter}`
  }

  return newName
}

export const copyReportTemplate = async (
  nodeData: FlowNodeData
): Promise<'ok' | void> => {
  if (nodeData.type === 'report') {
    const reportParam = nodeData.group_params[0]
      .params[0] as FlowParam<ReportParamValue>
    const { version_key } = reportParam.value
    if (version_key) {
      return workflowReportCopyPost({
        version_key,
      }).then((res) => {
        reportParam.value.version_key = res.data?.versionKey
      })
    }
  }
  return Promise.resolve('ok')
}

// 在节点初始化时，将node中的模板变量替换为界面中对应的变量key
export function initNode<T extends FlowNodeData>(node: T): T {
  const { id } = node

  node.group_params.forEach((group) => {
    group.params.forEach((param) => {
      if (param.type === 'var_textarea' && typeof param.value === 'string') {
        // Replace expressions by inserting the node id dynamically
        param.value = param.value.replace(
          /{{#([^/]*\/)?(.*?)#}}/g,
          (match, prefix = '', expression) => {
            if (param.varZh) {
              param.varZh[`${prefix}${id}.${expression}`] =
                `${prefix}${expression}`
            } else {
              param.varZh = {
                [`${prefix}${id}.${expression}`]: `${prefix}${expression}`,
              }
            }
            return `{{#${prefix}${id}.${expression}#}}`
          }
        )
      }
    })
  })

  return node
}

// 工具节点tree
export function getToolTree(temp: ToolTreeInput): ToolTree {
  const children: ToolTreeNode[] = temp.children.map((item) => {
    return {
      id: item.id,
      tool_key: item.tool_key,
      type: 'tool',
      name: item.name,
      description: item.desc,
      group_params: [
        {
          name: '工具参数',
          params: item.api_params.map((el) => ({
            key: el.name,
            label: el.name,
            type: 'var_textarea',
            test: 'input',
            desc: el.description,
            required: el.required,
            value: '',
          })),
        },
        {
          name: '输出',
          params: [
            {
              global: 'key',
              key: 'output',
              label: '输出变量',
              type: 'var',
              value: '',
            },
          ],
        },
      ],
    }
  })

  return {
    name: temp.name,
    is_preset: temp.is_preset,
    children: children,
  }
}

// 变量是否存在flow中
// 所有情况
// start_3ca7f.preset_question
// start_3ca7f.preset_question#uuid   type: "input_list"  value个数
// input_dee6e.text_input2    type: form   变量名 -> value[0].key
// llm_b12e5.output_start_d377c.chat_history   type:var && value是数组时  变量名 -> value[0].key
const normalizeVarLookupName = (varName: string) => {
  const [nodeRef, ...pathParts] = varName.split('.')
  if (!nodeRef || pathParts.length === 0) return varName

  const rootPath = pathParts[0]
  return `${nodeRef}.${rootPath}`
}

const getVarLookupCandidates = (varName: string) => {
  const normalizedVarName = normalizeVarLookupName(varName)
  return Array.from(new Set([varName, normalizedVarName]))
}

export function isVarInFlow(
  nodeId: string,
  nodes: FlowNode[],
  varName: string,
  varNameCn?: string
): string {
  if (!varName || typeof varName !== 'string') return ''

  const nodeName = (nodes.find((node) => node.id === nodeId)?.data.name as string) ||
    nodeId
  const lookupVarNames = getVarLookupCandidates(varName)
  const varNodeId = lookupVarNames[0].match(/^([^.]+)/)?.[1]
  if (!varNodeId) return ''

  const res = nodes.some((node) =>
    varNodeId === node.id
      ? node.data.group_params.some((group) =>
          group.params.some((param) => {
            if (
              param.type === 'input_list' &&
              lookupVarNames.some((item) => item.indexOf('preset_question') !== -1)
            ) {
              const questionId = lookupVarNames[0].split('#')[1]
              const quwstionStr = varNameCn?.split('/')[1] || ''
              const inputListValue = param.value as InputListItem[]
              return inputListValue.some(
                (item) => item.key === questionId && item.value === quwstionStr
              )
            } else if (
              (param.type === 'var' &&
                Array.isArray(param.value) &&
                param.value.length) ||
              param.type === 'code_output'
            ) {
              const outputValue = param.value as VarOutputItem[]
              return outputValue.some((item) =>
                lookupVarNames.some((lookupVarName) => `${node.id}.${item.key}` === lookupVarName)
              )
            } else if (
              param.tab &&
              param.tab !== (node.data.tab as FlowTab).value
            ) {
              return false
            } else if (param.type === 'form') {
              const formValue = param.value as FormInputItem[]
              return formValue.some((item) => {
                if (
                  item.type === 'text' &&
                  !lookupVarNames.some((lookupVarName) => `${node.id}.${item.key}` === lookupVarName)
                )
                  return false
                const vars = [
                  `${node.id}.${item.key}`,
                  `${node.id}.${item.file_content}`,
                  `${node.id}.${item.file_path}`,
                ]
                item.file_type !== 'file' &&
                  vars.push(`${node.id}.${item.image_file}`)
                return vars.some((candidate) => lookupVarNames.includes(candidate))
              })
            } else if (param.hidden) {
              return false
            } else {
              return lookupVarNames.some(
                (lookupVarName) => `${node.id}.${param.key}` === lookupVarName
              )
            }
          })
        )
      : false
  )
  const errorMessage = i18next.t('nodeErrorMessage', {
    ns: 'flow',
    nodeName,
    varNameCn,
  })
  return res ? '' : (errorMessage || `${varNameCn || varName} 不存在`)
}

/**
 * 并行节点判断
 * // 测速数据
    var a = [
        { branch: "0_0_0", nodeId: "input_28f7a" },
        { branch: "0_0_0_0", nodeId: "input_6d972" },
        { branch: "0_0_0_1", nodeId: "input_75275" },
        { branch: "0_0_1", nodeId: "input_6bf08" },
        { branch: "0_1", nodeId: "input_4f5cc" } // 直接分支自 0
    ];

    var b = [
        { branch: "0_0", nodeId: "output_b808c" }
    ];
 */
export function findParallelNodes(
  a: Array<{ branch: string; nodeId: string }>,
  b: Array<{ branch: string; nodeId: string }>
): string[] {
  const result: string[] = []
  const parents = b.sort((a, b) => a.branch.length - b.branch.length)

  for (let i = 0; i < a.length; i++) {
    const branch1 = a[i].branch
    const parentBranch1 = branch1.split('_').slice(0, -1).join('_')
    for (let j = i + 1; j < a.length; j++) {
      const branch2 = a[j].branch

      // 是否同一个分支
      if (branch1.startsWith(branch2) || branch2.startsWith(branch1)) {
        continue
      }

      // 获取父分支
      const parentBranch2 = branch2.split('_').slice(0, -1).join('_')

      // 检查父分支相同 & 节点不属于 b 的分支
      const isSameParent = parentBranch1 === parentBranch2
      if (isSameParent) {
        const isUnderBBranch = parents.some(
          (node) => node.branch === parentBranch1
        )
        if (isUnderBBranch) {
          continue
        }
        result.push(a[i].nodeId, a[j].nodeId)
      }

      // 不属于同一个父分支节点
      const isUnderBBranch = parents.some(
        (node) =>
          branch1.startsWith(node.branch) && branch2.startsWith(node.branch)
      )
      if (isUnderBBranch) {
        continue
      }
      result.push(a[i].nodeId, a[j].nodeId)
    }
  }

  // 去重并返回结果
  return [...new Set(result)]
}

/**
 * 复制粘贴节点
 * @param dom 事件绑定 dom
 * @param lastSelection 被复制对象
 * @param paste 粘贴时间回调，参数（克隆的lastSelection，鼠标当前坐标）
 * @param deps 依赖
 */
export function useCopyPasteNode(
  dom: HTMLElement | null,
  lastSelection: FlowSelection | null,
  paste: (selection: FlowSelection, position: FlowPosition) => void,
  del: (selection: FlowSelection) => void,
  deps: DependencyList
): void {
  const position = useRef<FlowPosition>({ x: 0, y: 0 })
  const [lastCopiedSelection, setLastCopiedSelection] =
    useState<FlowSelection | null>(null)

  useEffect(() => {
    if (!dom) return
    const currentDom = dom
    const onKeyDown = (event: KeyboardEvent) => {
      console.log('event.target :>> ', event.target)
      const target = event.target as HTMLElement
      if (!currentDom.contains(target)) return
      if (['INPUT', 'TEXTAREA'].includes(target.tagName)) return // 排除输入框内复制粘贴
      if (
        target instanceof HTMLInputElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      )
        return

      if (
        (event.ctrlKey || event.metaKey) &&
        event.key === 'c' &&
        lastSelection
      ) {
        event.preventDefault()
        setLastCopiedSelection(cloneDeep(lastSelection))
      } else if (
        (event.ctrlKey || event.metaKey) &&
        event.key === 'v' &&
        lastCopiedSelection
      ) {
        event.preventDefault()
        paste(lastCopiedSelection, position.current)
      } else if (event.key === 'Delete' && lastSelection) {
        del(lastSelection)
      }
    }
    const handleMouseMove = (event: MouseEvent) => {
      position.current = { x: event.clientX, y: event.clientY }
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousemove', handleMouseMove)

    return () => {
      document?.removeEventListener('keydown', onKeyDown)
      document?.removeEventListener('mousemove', handleMouseMove)
    }
  }, [dom, lastSelection, lastCopiedSelection, ...deps])
}

// 过滤无用连线
export function filterUselessFlow(nodes: Node[], edges: Edge[]): Edge[] {
  return edges.filter((edge) => {
    const sourceNode = nodes.find((node) => node.id === edge.source)
    const targetNode = nodes.find((node) => node.id === edge.target)
    return sourceNode && targetNode
  })
}

// 导入工作流
export function importFlow(): Promise<ImportableFlow | null> {
  return new Promise<ImportableFlow | null>((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.style.position = 'fixed'
    input.style.left = '-9999px'
    input.style.top = '-9999px'
    input.style.opacity = '0'

    let settled = false
    let focusTimer: ReturnType<typeof setTimeout> | undefined

    const handleWindowFocus = () => {
      // 某些浏览器取消文件选择不会触发 change/cancel，回到窗口时兜底结束 Promise
      focusTimer = setTimeout(() => {
        if (settled) return
        if (!input.files?.length && !input.value) {
          settleResolve(null)
        }
      }, 1000)
    }

    const cleanup = () => {
      input.onchange = null
      input.oncancel = null
      input.onerror = null
      window.removeEventListener('focus', handleWindowFocus)
      if (input.parentNode) {
        input.parentNode.removeChild(input)
      }
      if (focusTimer !== undefined) {
        clearTimeout(focusTimer)
        focusTimer = undefined
      }
    }

    const settleResolve = (value: ImportableFlow | null) => {
      if (settled) return
      settled = true
      cleanup()
      resolve(value)
    }

    const settleReject = (error: unknown) => {
      if (settled) return
      settled = true
      cleanup()
      reject(error)
    }

    window.addEventListener('focus', handleWindowFocus, { once: true })
    document.body.appendChild(input)

    input.onchange = (e: Event) => {
      const target = e.target as HTMLInputElement
      const file = target.files?.[0]
      if (!file) {
        settleResolve(null)
        return
      }

      if (
        file.type !== 'application/json' &&
        !file.name.toLowerCase().endsWith('.json')
      ) {
        settleReject(new Error('invalid json file'))
        return
      }

      file
        .text()
        .then(async (text) => {
          const flow = JSON.parse(text) as ImportableFlow

          if (!flow || !Array.isArray(flow.nodes)) {
            throw new Error('flow.nodes 不存在或不是数组')
          }
          // 使用 Promise.all 等待所有的 copyReportTemplate 完成
          await Promise.all(
            flow.nodes.map(async (node) => {
              await copyReportTemplate(node.data)
            })
          )

          // 夸环境模型自动更新为默认模型, 并清空知识库和工具
          if (flow.source !== location.host) {
            const [workflow, assistant] = await Promise.all([
              configGetWorkflowLlmGet(),
              configGetAssistantLlmGet(),
            ])
            const workflowConfig = workflow.data as WorkflowLLMConfig | undefined
            const assistantConfig = assistant.data as
              | AssistantLLMConfig
              | undefined
            const workflowModelId = workflowConfig?.modelId
            const assistantModelId = assistantConfig?.llmList?.find(
              (item) => item.default
            )?.modelId
            delete flow.source

            flow.nodes.forEach((node) => {
              if (
                ['rag', 'llm', 'agent', 'qa_retriever'].includes(node.data.type)
              ) {
                node.data.group_params.forEach((group) =>
                  group.params.forEach((param) => {
                    if (param.type === 'bisheng_model') {
                      param.value = workflowModelId
                    } else if (param.type === 'agent_model') {
                      param.value = assistantModelId
                    } else if (
                      param.type === 'knowledge_select_multi' &&
                      (param.value as { type?: string }).type !== 'tmp'
                    ) {
                      ;(param.value as { value?: unknown[] }).value = []
                    } else if (param.type === 'qa_select_multi') {
                      param.value = []
                    } else if (param.type === 'add_tool') {
                      param.value = []
                    }
                  })
                )
              }
            })
          }

          settleResolve(flow)
        })
        .catch(settleReject)
    }

    input.oncancel = () => {
      settleResolve(null)
    }
    input.onerror = (event) => {
      settleReject(event)
    }
    input.click()
  })
}

// 计算复制后的节点目标位置
export function calculatePosition(
  nodes: Node[],
  position: FlowPosition
): FlowPosition {
  if (
    nodes.some(
      (node) => node.position.x === position.x && node.position.y === position.y
    )
  ) {
    return calculatePosition(nodes, { x: position.x + 50, y: position.y + 50 })
  }
  return position
}

type InputKeyItem = {
  type?: string
  [key: string]: unknown
}

export function buildInputs(
  tabsState: TabsState | undefined,
  id: string | number
): string {
  const tabKey = String(id)
  const inputKeys = tabsState?.[tabKey]?.formKeysData?.input_keys as
    | InputKeyItem[]
    | undefined
  if (inputKeys?.length) {
    const input = inputKeys.find((el) => el.type !== 'file')
    return JSON.stringify(input)
  }
  return '{"input": "message"}'
  // Object.keys(tabsState[id].formKeysData.input_keys).length > 0
  // ? JSON.stringify(tabsState[id].formKeysData.input_keys)
  // : '{"input": "message"}';
}

type FlowDataLike = {
  data?: ReactFlowJsonObject | null
}

export function buildTweaks(
  flow: FlowDataLike
): Record<string, Record<string, unknown>> {
  const nodes = flow.data?.nodes ?? []
  return nodes.reduce<Record<string, Record<string, unknown>>>((acc, node) => {
    const nodeId = (node.data as { id?: string }).id
    if (nodeId) {
      acc[nodeId] = {}
    }
    return acc
  }, {})
}
