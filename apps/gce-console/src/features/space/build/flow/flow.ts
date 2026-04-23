import {
  type Edge,
  type Node,
  type ReactFlowJsonObject,
  type Viewport,
  type XYPosition,
} from '@xyflow/react'
import type { VersionsVO } from '@/servers'

export type APITemplateType = {
  [key: string]: TemplateVariableType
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

export type CustomFieldsType = {
  [key: string]: Array<string>
}

export type APIClassType = {
  base_classes: Array<string>
  description: string
  template: APITemplateType
  display_name: string
  icon?: string
  input_types?: Array<string>
  output_types?: Array<string>
  custom_fields?: CustomFieldsType
  beta?: boolean
  documentation: string
  error?: string
  official?: boolean
  flow?: FlowType
  [key: string]:
    | Array<string>
    | string
    | APITemplateType
    | boolean
    | FlowType
    | CustomFieldsType
    | boolean
    | undefined
}

export const enum OnlineState {
  OffLine = 1,
  OnLine = 2,
}

/** 流程 */
export type FlowState = {
  edges: {
    source: string
    target: string
    /** 来源节点内部的唯一ID，目前只有condition节点需要 */
    source_internal_id: string
  }[]
  views: FlowNode[]
  viewport: any
}

/** 流程节点 */
interface FlowNode {
  id: string
  name: string
  type: string
  inputVariable: { [key: string]: any }
  outputVariable: { [key: string]: any }
  data?: {
    edges: {
      source: string
      target: string
    }[]
    nodes: any[]
    viewport: any
  }
}

export type FlowType = {
  name: string
  id: string
  data: ReactFlowJsonObject | null
  description: string
  status: number
  style?: FlowStyleType
  user_name?: string
  write: boolean
  guide_word: string
  is_component?: boolean
  parent?: string
  date_created?: string
  updated_at?: string
  last_tested_version?: string
  logo?: string
}
export type NodeType = {
  id: string
  type?: string
  position: XYPosition
  data: NodeDataType
  selected?: boolean
}

export type NodeDataType = {
  showNode?: boolean
  type: string
  node?: APIClassType
  id: string
  output_types?: string[]
}
// FlowStyleType is the type of the style object that is used to style the
// Flow card with an emoji and a color.
export type FlowStyleType = {
  emoji: string
  color: string
  flow_id: string
}

export type TweaksType = Array<
  {
    [key: string]: {
      output_key?: string
    }
  } & FlowStyleType
>

// right side
export type sourceHandleType = {
  dataType: string
  id: string
  baseClasses: string[]
}
//left side
export type targetHandleType = {
  inputTypes?: string[]
  type: string
  fieldName: string
  id: string
  proxy?: { field: string; id: string }
}

// Mirrors VersionsVO from the server API schema.
export type FlowVersionItem = VersionsVO

export interface WorkFlow {
  id: string
  name: string
  description: string
  nodes: Node[]
  edges: Edge[]
  viewport: Viewport
}

export type WorkflowNodeSectionType = 'input' | 'parameter' | 'output'

export interface WorkflowNodeGroup {
  /** group name */
  name?: string
  /** group section type */
  sectionType?: WorkflowNodeSectionType
  /** group parameters */
  params: WorkflowNodeParam[]
}

export interface WorkflowNode {
  /** node id */
  id: string
  /** Display name */
  name: string
  /** Description */
  description: string
  /** Node type, */
  type: string // 'start' | 'output' | 'code' | 'llm' | 'rag' | 'qa_retriever' | 'agent' | 'end' | 'condition' | 'input' | 'report' | 'tool';
  group_params: WorkflowNodeGroup[]

  /** tab */
  tab?: {
    /** Current value */
    value: string
    /** options */
    options: {
      /** Display label */
      label: string
      /** Unique key */
      key: string
      /** help text */
      help?: string
    }[]
  }

  /**  tool id */
  tool_id?: string

  /** UI expand state */
  expand?: boolean

  /** Node source: 'native' for project-original, 'dbgpt' for DB-GPT AWEL */
  source?: 'native' | 'dbgpt'
  /** Category for sidebar grouping (e.g., 'trigger', 'llm', 'database') */
  category?: string
  /** DB-GPT node kind: operator or resource */
  nodeKind?: 'operator' | 'resource'
}

export interface WorkflowNodeParam {
  /** Unique key */
  key: string
  /** Optional display */
  label?: string
  /** type */
  type: string
  /** value */
  value: any
  /** placeholder */
  placeholder?: string
  /** help text */
  help?: string
  /** section type */
  sectionType?: WorkflowNodeSectionType
  /** readonly */
  readonly?: boolean
  /** data type */
  dataType?: string
  /** connectable */
  connectable?: boolean
  /** tab */
  tab?: string
  /** required*/
  required?: boolean
  /**  multiple value */
  multi?: boolean
  /** Array of options */
  options?: any[]
  test?: string
  hidden?: boolean
}

/** 工作流消息结构 */
export interface WorkflowMessage {
  category: string // "processing"
  node_id?: string // Node identifier
  flow_id: string // Flow identifier
  chat_id: string | null // Nullable, could be null if not set
  message_id: string | null // Nullable, could be null if not set
  files: any[] // Array, likely for file attachments
  is_bot: boolean // True if the sender is a bot
  liked?: boolean // Count or boolean representing like status
  message: any // Actual message content, empty in this case
  receiver: string | null // Nullable receiver field
  sender: string | null // Nullable sender field
  source: number // Source identifier, type unclear
  user_id: number // User identifier, integer type
  end: boolean
  update_time: string
  reasoning_log?: string // 推理
  extra?: string
}
