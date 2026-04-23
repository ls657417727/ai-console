import { cloneDeep } from 'lodash-es'
import { buildDbgptTemplates } from '../features/space/build/flow/workFlow.dbgpt'

export const generateUUID = (length: number) => {
  let d = new Date().getTime()
  const uuid = ''.padStart(length, 'x').replace(/[xy]/g, (c) => {
    const r = (d + Math.random() * 16) % 16 | 0
    d = Math.floor(d / 16)
    return (c == 'x' ? r : (r & 0x7) | 0x8).toString(16)
  })
  return uuid
}

export type TemplateVariableType = {
  type: string
  required: boolean
  placeholder?: string
  list: boolean
  show: boolean
  readonly?: boolean
  multiline?: boolean
  value?: any
  dynamic?: boolean
  proxy?: { id: string; field: string }
  input_types?: Array<string>
  display_name?: string
  name?: string
  [key: string]: any
}

export type APITemplateType = {
  [key: string]: TemplateVariableType
}

type FlowParam<TValue = unknown> = {
  key: string
  value?: TValue
  type?: string
  label?: string
  sectionType?: string
  global?: string
  tab?: string
  help?: string
  min?: number
  required?: boolean
  readonly?: boolean
  connectable?: boolean
  dataType?: string
  options?: unknown[]
  hidden?: boolean
}

type FlowParamGroup = {
  name?: string
  sectionType?: string
  params: FlowParam[]
}

type FlowTabOption = {
  key: string
  label: string
  help?: string
}

type FlowTab = {
  value: string
  options: FlowTabOption[]
}

type FlowNodeData = {
  type: string
  group_params: FlowParamGroup[]
  tab?: FlowTab
  v?: number
  source?: 'native' | 'dbgpt'
  category?: string
  nodeKind?: 'operator' | 'resource'
}

type FlowNode = {
  data: FlowNodeData
}

type FlowDefinition = {
  nodes: FlowNode[]
}

type InputListItem = {
  key: string
  value: string
}

type InputListValue = Array<string | InputListItem>

type FlowFormItem = {
  type: string
  key: string
  multi?: boolean
  multiple?: boolean
  file_content?: string
  file_path?: string
  file_type?: string
  file_content_size?: number
  image_file?: string
}

type AdvancedRetrievalValue = {
  keyword_weight: number
  vector_weight: number
  user_auth: boolean
  search_switch: boolean
  rerank_flag: boolean
  rerank_model: string
  max_chunk_size: number
}

type DbgptValueItem = {
  key?: string
  label?: string
  [key: string]: unknown
}

type DbgptTemplateNode = {
  type: string
  source?: 'dbgpt'
  category?: string
  nodeKind?: 'operator' | 'resource'
  v?: string | number
  group_params: FlowParamGroup[]
}

const buildDbgptTemplateMap = () =>
  new Map<string, DbgptTemplateNode>(
    buildDbgptTemplates().map((template) => [template.type, template])
  )

const getGroupSignature = (group: FlowParamGroup) =>
  `${group.sectionType ?? ''}:${group.params.map((param) => param.key).join('|')}`

const findTemplateGroup = (
  existingGroup: FlowParamGroup,
  templateGroups: FlowParamGroup[],
  usedIndices: Set<number>
) => {
  const exactSignature = getGroupSignature(existingGroup)
  const exactIndex = templateGroups.findIndex(
    (templateGroup, index) =>
      !usedIndices.has(index) &&
      getGroupSignature(templateGroup) === exactSignature
  )
  if (exactIndex !== -1) return exactIndex

  return templateGroups.findIndex(
    (templateGroup, index) =>
      !usedIndices.has(index) &&
      templateGroup.sectionType === existingGroup.sectionType &&
      templateGroup.params.some((templateParam) =>
        existingGroup.params.some(
          (existingParam) => existingParam.key === templateParam.key
        )
      )
  )
}

const normalizeDbgptOutputValue = (value: unknown) => {
  if (!Array.isArray(value)) return value

  return value.map((item) => {
    if (typeof item === 'string') {
      return { key: item, label: item }
    }
    if (!item || typeof item !== 'object') return item

    const valueItem = item as DbgptValueItem
    if (!valueItem.key) return valueItem

    return {
      ...valueItem,
      label:
        typeof valueItem.label === 'string' && valueItem.label.trim()
          ? valueItem.label
          : valueItem.key,
    }
  })
}

const mergeDbgptParam = (
  existingParam: FlowParam,
  templateParam: FlowParam,
  sectionType?: string
): FlowParam => {
  const mergedParam: FlowParam = {
    ...templateParam,
    ...existingParam,
    value:
      existingParam.value === undefined
        ? cloneDeep(templateParam.value)
        : existingParam.value,
  }

  if (!existingParam.label) {
    mergedParam.label = templateParam.label
  }
  if (!existingParam.sectionType) {
    mergedParam.sectionType = templateParam.sectionType
  }
  if (!existingParam.help) {
    mergedParam.help = templateParam.help
  }
  if (!existingParam.type) {
    mergedParam.type = templateParam.type
  }
  if (existingParam.readonly === undefined) {
    mergedParam.readonly = templateParam.readonly
  }
  if (existingParam.connectable === undefined) {
    mergedParam.connectable = templateParam.connectable
  }
  if (!existingParam.dataType) {
    mergedParam.dataType = templateParam.dataType
  }
  if (
    (!existingParam.options || existingParam.options.length === 0) &&
    templateParam.options
  ) {
    mergedParam.options = cloneDeep(templateParam.options)
  }

  if (
    mergedParam.type === 'var' &&
    (sectionType ?? mergedParam.sectionType) === 'output'
  ) {
    mergedParam.value = normalizeDbgptOutputValue(mergedParam.value)
  }

  return mergedParam
}

const compatibleDbgptNode = (
  node: FlowNodeData,
  template: DbgptTemplateNode
) => {
  if (!node.source && template.source) {
    node.source = template.source
  }
  if (!node.category && template.category) {
    node.category = template.category
  }
  if (!node.nodeKind && template.nodeKind) {
    node.nodeKind = template.nodeKind
  }
  if (!node.v && template.v) {
    node.v = Number(template.v)
  }

  const usedTemplateGroupIndices = new Set<number>()
  node.group_params = node.group_params.map((existingGroup) => {
    const templateGroupIndex = findTemplateGroup(
      existingGroup,
      template.group_params,
      usedTemplateGroupIndices
    )

    if (templateGroupIndex === -1) {
      return existingGroup
    }

    usedTemplateGroupIndices.add(templateGroupIndex)
    const templateGroup = template.group_params[templateGroupIndex]

    return {
      ...existingGroup,
      name: existingGroup.name || templateGroup.name,
      sectionType: existingGroup.sectionType || templateGroup.sectionType,
      params: existingGroup.params.map((existingParam) => {
        const templateParam = templateGroup.params.find(
          (param) => param.key === existingParam.key
        )
        if (!templateParam) return existingParam
        return mergeDbgptParam(
          existingParam,
          templateParam,
          existingGroup.sectionType || templateGroup.sectionType
        )
      }),
    }
  })
}

// 历史版本工作流转换脚本
export const flowVersionCompatible = <T extends FlowDefinition>(flow: T): T => {
  const dbgptTemplateMap = buildDbgptTemplateMap()

  flow.nodes.forEach((node) => {
    if (node.data.source === 'dbgpt') {
      const template = dbgptTemplateMap.get(node.data.type)
      if (template) {
        compatibleDbgptNode(node.data, template)
      }
      return
    }

    switch (node.data.type) {
      case 'start':
        comptibleStart(node.data)
        break
      case 'input':
        comptibleInput(node.data)
        break
      case 'agent':
        comptibleAgent(node.data)
        break
      case 'output':
        comptibleOutput(node.data)
        break
      case 'llm':
        comptibleLLM(node.data)
        break
      case 'rag':
        comptibleRag(node.data)
        break
    }
  })
  return flow
}
const comptibleRag = (node: FlowNodeData) => {
  if (!node.v) {
    node.v = 1
  }
  if (node.v == 1) {
    const knowledgeGroup = node.group_params[0]
    // 先读取旧参数值，再进行移除，避免丢失数据
    const oldUserAuthParam = knowledgeGroup.params.find(
      (p) => p.key === 'user_auth'
    ) as FlowParam<boolean> | undefined
    const oldMaxChunkSizeParam = knowledgeGroup.params.find(
      (p) => p.key === 'max_chunk_size'
    ) as FlowParam<number> | undefined

    // 移除旧的拆散参数
    knowledgeGroup.params = knowledgeGroup.params.filter(
      (param) => !['user_auth', 'max_chunk_size'].includes(param.key)
    )

    const knowledgeIndex = knowledgeGroup.params.findIndex(
      (p) => p.key === 'knowledge'
    )
    // 构造高级检索配置参数
    const advancedParam: FlowParam<AdvancedRetrievalValue> = {
      key: 'advanced_retrieval_switch',
      label: '高级检索配置',
      type: 'search_switch',
      value: {
        keyword_weight: 0.5,
        vector_weight: 0.5,
        user_auth: false,
        search_switch: true,
        rerank_flag: false,
        rerank_model: '',
        max_chunk_size: 15000,
      },
    }
    // 从 v1 的 user_auth 与 max_chunk_size 继承值到新参数
    if (oldUserAuthParam) {
      advancedParam.value!.user_auth = oldUserAuthParam.value as boolean
    }
    if (oldMaxChunkSizeParam) {
      advancedParam.value!.max_chunk_size = oldMaxChunkSizeParam.value as number
    }
    knowledgeGroup.params.splice(knowledgeIndex + 1, 0, advancedParam)

    node.v = 2
  }
}

const comptibleStart = (node: FlowNodeData) => {
  if (!node.v) {
    const presetQuestionParam = node.group_params[1]
      .params[2] as FlowParam<InputListValue>
    presetQuestionParam.global = 'item:input_list'
    presetQuestionParam.value = presetQuestionParam.value!.map((item) => ({
      key: generateUUID(6),
      value: item as string,
    }))
    // TODO 历史使用过的预知问题变量替换

    node.v = 1
  } else if (node.v == 1) {
    node.group_params[1].params.unshift({
      key: 'user_info',
      global: 'key',
      label: '用户信息',
      type: 'var',
      value: '',
    })

    node.v = 2
  }
}

const comptibleInput = (node: FlowNodeData) => {
  // 0 => 1
  if (!node.v) {
    const tab = node.tab as FlowTab
    tab.value = tab.value === 'form' ? 'form_input' : 'dialog_input'
    tab.options[0].key = 'dialog_input'
    tab.options[1].key = 'form_input'
    node.group_params[0].params[0].tab = 'dialog_input'
    node.group_params[0].params[1].tab = 'form_input'

    node.group_params[0].params[1].global = 'item:form_input'

    let i = 0
    const formInputParam = node.group_params[0].params[1] as FlowParam<
      FlowFormItem[]
    >
    formInputParam.value = formInputParam.value!.map((item) => {
      if (item.type === 'file') {
        i++
        return {
          ...item,
          file_content: 'file_content' + i,
          file_path: 'file_path' + i,
          multiple: item.multi,
        }
      }
      return item
    })

    node.v = 1
  }
  // 1 => 2
  if (node.v == 1) {
    node.group_params[0].params.push({
      key: 'dialog_files_content',
      global: 'key',
      label: '上传文件内容',
      type: 'var',
      tab: 'dialog_input',
    })

    node.group_params[0].params.push({
      key: 'file_path',
      global: 'key',
      label: '上传文件路径',
      type: 'var',
      tab: 'dialog_input',
      help: '用户上传文件后，会将第一个上传文件的路径回写到这里，适合给 Excel 解析等下游节点使用。',
    })

    node.group_params[0].params.push({
      key: 'dialog_files_content_size',
      label: '文件内容长度上限',
      type: 'char_number',
      min: 0,
      value: 15000,
      tab: 'dialog_input',
    })

    node.group_params[0].params.push({
      key: 'dialog_file_accept',
      label: '上传文件类型',
      type: 'select_fileaccept',
      value: 'all',
      tab: 'dialog_input',
    })

    node.group_params[0].params.push({
      key: 'dialog_image_files',
      global: 'key',
      label: '上传图片文件',
      type: 'var',
      tab: 'dialog_input',
      help: '提取上传文件中的图片文件，当助手或大模型节点使用多模态大模型时，可传入此图片。',
    })

    // 兼容文件类型
    const formInput = node.group_params[0].params.find(
      (item) => item.key === 'form_input'
    ) as FlowParam<FlowFormItem[]>
    formInput.value = formInput.value!.map((item, index) => {
      if (item.type === 'file') {
        item.file_type = 'all'
        item.file_content_size = 15000
        item.image_file = 'image_file' + (index || '')
        return item
      }
      return item
    })
    node.v = 2
  }

  if (node.v == 2) {
    const hasFilePath = node.group_params[0].params.some(
      (item) => item.key === 'file_path'
    )
    if (!hasFilePath) {
      node.group_params[0].params.splice(2, 0, {
        key: 'file_path',
        global: 'key',
        label: '上传文件路径',
        type: 'var',
        tab: 'dialog_input',
        help: '用户上传文件后，会将第一个上传文件的路径回写到这里，适合给 Excel 解析等下游节点使用。',
      })
    }

    node.v = 3
  }
}

const comptibleAgent = (node: FlowNodeData) => {
  if (!node.v) {
    if (node.group_params[1].params[0].type === 'bisheng_model') {
      node.group_params[1].params[0].type = 'agent_model'
    }
    node.v = 1
  }

  if (node.v == 1) {
    node.group_params[2].params.push({
      key: 'image_prompt',
      label: '视觉',
      type: 'image_prompt',
      value: '',
      help: '当使用多模态大模型时，可通过此功能传入图片，结合图像内容进行问答',
    })

    node.v = 2
  }
}

const comptibleOutput = (node: FlowNodeData) => {
  if (!node.v) {
    node.v = 1
  }
  if (node.v == 1) {
    node.group_params[0].params[0].key = 'message'
    node.group_params[0].params[0].global = 'key'

    node.v = 2
  }
}

const comptibleLLM = (node: FlowNodeData) => {
  if (!node.v) {
    node.v = 1
  }

  if (node.v == 1) {
    node.group_params[2].params.push({
      key: 'image_prompt',
      label: '视觉',
      type: 'image_prompt',
      value: [],
      help: '当使用多模态大模型时，可通过此功能传入图片，结合图像内容进行问答',
    })

    node.v = 2
  }

  const outputGroup = node.group_params.find(
    (group) => group.name === '输出' || group.name === 'Output'
  )
  const hasOutputUser = outputGroup?.params?.some(
    (param) => param.key === 'output_user'
  )
  if (outputGroup?.params && !hasOutputUser) {
    const outputUserParam: FlowParam<boolean> = {
      key: 'output_user',
      label:
        outputGroup.name === 'Output'
          ? 'Display output in session'
          : '将输出结果展示在会话中',
      type: 'switch',
      help:
        outputGroup.name === 'Output'
          ? 'Typically enabled in Q&A scenarios and disabled in document review or report generation scenarios.'
          : '一般在问答等场景开启，文档审核、报告生成等场景可关闭。',
      value: false,
    }
    const outputIndex = outputGroup.params.findIndex(
      (param) => param.key === 'output'
    )
    if (outputIndex === -1) {
      outputGroup.params.push(outputUserParam)
    } else {
      outputGroup.params.splice(outputIndex, 0, outputUserParam)
    }
  }
}

// 从模板中复制template
export function updateTemplate(
  reference: APITemplateType,
  objectToUpdate: APITemplateType
): APITemplateType {
  const clonedObject: APITemplateType = cloneDeep(reference) // temp clone

  // Loop through each key in the reference object
  for (const tmpkey in clonedObject) {
    if (!objectToUpdate[tmpkey]) continue // 没有的 key直接使用template对象
    // If the tmpkey is not in the object to update, add it
    if (
      objectToUpdate[tmpkey] &&
      (objectToUpdate[tmpkey].value || objectToUpdate[tmpkey].type === 'bool')
    ) {
      clonedObject[tmpkey].value = objectToUpdate[tmpkey].value
    }
    if (
      objectToUpdate[tmpkey] &&
      objectToUpdate[tmpkey].advanced !== null &&
      objectToUpdate[tmpkey].advanced !== undefined
    ) {
      clonedObject[tmpkey].advanced = objectToUpdate[tmpkey].advanced
    }

    // file_path的文件类型不覆盖
    if (tmpkey === 'file_path') {
      clonedObject[tmpkey].fileTypes = objectToUpdate[tmpkey].fileTypes
      clonedObject[tmpkey].suffixes = objectToUpdate[tmpkey].suffixes
    }
    if (
      Object.prototype.hasOwnProperty.call(objectToUpdate[tmpkey], 'required')
    ) {
      clonedObject[tmpkey].required = objectToUpdate[tmpkey].required
    }
    if (Object.prototype.hasOwnProperty.call(objectToUpdate[tmpkey], 'show')) {
      clonedObject[tmpkey].show = objectToUpdate[tmpkey].show
    }
    if (Object.prototype.hasOwnProperty.call(objectToUpdate[tmpkey], 'l2')) {
      clonedObject[tmpkey].l2 = objectToUpdate[tmpkey].l2
      clonedObject[tmpkey].l2_name = objectToUpdate[tmpkey].l2_name
    }
    if (
      Object.prototype.hasOwnProperty.call(
        objectToUpdate[tmpkey],
        'collection_id'
      )
    ) {
      clonedObject[tmpkey].collection_id = objectToUpdate[tmpkey].collection_id
    }
  }
  return clonedObject
}
