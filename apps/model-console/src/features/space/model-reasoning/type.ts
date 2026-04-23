import type {
  ModelInferenceTaskCreateReqDTO,
  ModelInferenceTaskDetailVO,
  ModelInferenceTaskFileDetailVO,
  ModelInferenceTaskPageGetParams,
  ModelInferenceTaskPageVO,
} from '@/servers'
import type { MouseEvent } from 'react'

/**
 * 模型推理任务列表查询参数类型。
 */
export type ModelInferenceTaskListSearchParams = ModelInferenceTaskPageGetParams

/**
 * 模型推理任务列表行数据类型。
 */
export type ModelInferenceTaskListItem = ModelInferenceTaskPageVO

/**
 * 字典映射结构，键为字典值，值至少包含展示文案。
 */
export type DictLabelMap = Record<
  string | number,
  {
    label?: string
  }
>

/**
 * 推理任务创建页表单值结构。
 */
export type ModelInferenceTaskCreateFormValues = {
  taskName: string
  taskDescription: string
  taskMode: string
  modelIds: string[]
  maxWaitDays?: string
}

/**
 * 推理任务创建接口载荷类型别名。
 */
export type ModelInferenceTaskCreatePayload = ModelInferenceTaskCreateReqDTO

/**
 * 推理任务详情类型别名。
 */
export type ModelInferenceTaskDetailData = ModelInferenceTaskDetailVO

/**
 * 推理任务详情页标签值。
 */
export type ModelReasoningDetailTabValue = 'detail' | 'logs' | 'result'

/**
 * 推理模式标签展示项。
 */
export type ModelReasoningModeTagItem = {
  label: string
  tone: 'blue' | 'orange'
}

/**
 * 推理任务文件展示项。
 */
export type ModelReasoningFileItem = {
  id: string
  fileName: string
  fileId: string
  fileRole?: number
  source: ModelInferenceTaskFileDetailVO
}

/**
 * 表格操作按钮项。
 */
export type ModelReasoningTaskOperationItem = {
  label: string
  className?: string
  code?: string | string[]
  action?: 'disable' | 'hidden'
  isShow?: boolean
  onClick?: (event: MouseEvent<HTMLButtonElement, globalThis.MouseEvent>) => void
}

/**
 * 任务列表操作回调集合。
 */
export type ModelReasoningTaskOperationHandlers = {
  onViewDetail: (taskId: string) => void
  onDelete: (taskId: string) => void
  onStart: (taskId: string) => void
  onCancel: (taskId: string) => void
  onEdit: (taskId: string) => void
}

/**
 * 执行日志面板组件入参。
 */
export type ModelReasoningTaskLogRequestParams = {
  id?: string
  taskId?: string
}

/**
 * 执行日志面板组件入参。
 */
export type ModelReasoningTaskLogPanelProps = {
  canViewExecuteLogs: boolean
  taskName?: unknown
}
