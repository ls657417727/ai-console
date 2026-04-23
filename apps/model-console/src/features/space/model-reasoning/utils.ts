import {
  MODEL_INFERENCE_TASK_STATUS_LIST_CAN_CANCEL,
  MODEL_INFERENCE_TASK_STATUS_LIST_CAN_START,
  MODEL_INFERENCE_TASK_STATUS_FALLBACK_LABEL_MAP,
  MODEL_INFERENCE_TASK_STATUS_TAG_TYPE_MAP,
  ModelInferenceTaskSubmitStatusEnum,
  TASK_MODE_MAP,
} from './enums'
import { i18n } from '@/i18n'
import type {
  DictLabelMap,
  ModelInferenceTaskListItem,
  ModelInferenceTaskDetailData,
  ModelReasoningFileItem,
  ModelReasoningModeTagItem,
  ModelReasoningTaskLogRequestParams,
  ModelReasoningTaskOperationHandlers,
  ModelReasoningTaskOperationItem,
} from './type'

/**
 * 将任意值转换为详情页可展示文本。
 */
export function getDisplayText(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '-'
  }
  return String(value)
}

/**
 * 提取任务提交状态值，不可用时回落到草稿状态。
 */
export function getTaskSubmitStatusValue(
  detailData?: ModelInferenceTaskDetailData
): ModelInferenceTaskSubmitStatusEnum {
  const statusValue = Number(detailData?.taskStatus)
  if (Number.isFinite(statusValue)) {
    return statusValue as ModelInferenceTaskSubmitStatusEnum
  }
  return ModelInferenceTaskSubmitStatusEnum.NOT_STARTED
}

/**
 * 解析任务状态文案，优先字典值，其次使用本地兜底文案。
 */
export function getTaskStatusLabel(
  statusValue: ModelInferenceTaskSubmitStatusEnum,
  statusDataMap: DictLabelMap
): string {
  const label = statusDataMap[statusValue]?.label ||
    statusDataMap[String(statusValue)]?.label ||
    MODEL_INFERENCE_TASK_STATUS_FALLBACK_LABEL_MAP[statusValue]
  return label ? i18n.t(label) : '-'
}

/**
 * 解析任务状态对应的圆点类型。
 */
export function getTaskStatusTagType(
  statusValue: ModelInferenceTaskSubmitStatusEnum
): 'default' | 'warning' | 'info' | 'success' | 'error' {
  return MODEL_INFERENCE_TASK_STATUS_TAG_TYPE_MAP[statusValue] || 'default'
}


/**
 * 构造推理模式标签列表。
 */
export function buildTaskModeTagItems(
  taskMode?: string
): ModelReasoningModeTagItem[] {
  const modeKey = taskMode?.trim() || ''
  const modeLabel = TASK_MODE_MAP[modeKey]?.label
  if (!modeLabel) {
    return []
  }
  return [
    {
      label: i18n.t(modeLabel),
      tone: modeKey === '2' ? 'orange' : 'blue',
    },
  ]
}

/**
 * 构建详情页可展示的数据文件列表。
 */
export function buildTaskFileItems(
  detailData?: ModelInferenceTaskDetailData
): ModelReasoningFileItem[] {
  const rawList = [
    detailData?.inputFile,
    detailData?.resultFile,
    detailData?.errorFile,
  ]
  return rawList
    .filter((fileItem) => Boolean(fileItem?.fileName && fileItem?.fileId))
    .map((fileItem) => {
      const nextItem = fileItem!
      return {
        id:
          nextItem.id || `${nextItem.fileRole || ''}-${nextItem.fileId || ''}`,
        fileName: nextItem.fileName || '-',
        fileId: nextItem.fileId || '',
        fileRole: nextItem.fileRole,
        source: nextItem,
      }
    })
}

/**
 * 构建任务日志接口参数，优先使用详情中的主键ID，其次回退到路由任务ID。
 */
export function buildTaskLogRequestParams(
  routeTaskId: string,
  detailData?: ModelInferenceTaskDetailData
): ModelReasoningTaskLogRequestParams {
  const taskId = routeTaskId ? routeTaskId.trim() : ''
  if (taskId) {
    return {
      taskId,
    }
  }

  return {}
}

/**
 * 获取日志展示文本，空值时回退占位符。
 */
export function getTaskLogContentText(logContent?: string): string {
  if (!logContent) {
    return '-'
  }
  return logContent
}

/**
 * 获取日志计数字符串，默认按 200 字符上限展示。
 */
export function getTaskLogCountText(
  logContent?: string,
  maxCount = 200
): string {
  const safeMaxCount = maxCount > 0 ? maxCount : 200
  const currentCount = logContent
    ? Math.min(logContent.length, safeMaxCount)
    : 0
  return `${currentCount}/${safeMaxCount}`
}

/**
 * 生成日志下载文件名，非法文件名字符自动替换为下划线。
 */
export function getTaskLogDownloadFileName(taskName?: unknown): string {
  const rawTaskName = getDisplayText(taskName)
  const safeTaskName = rawTaskName.replace(/[\/:*?"<>|]/g, '_')
  const finalTaskName = safeTaskName === '-' ? i18n.t('page.modelReasoning.taskName.default') : safeTaskName
  return `${finalTaskName}-${i18n.t('page.modelReasoning.log.fileName')}.txt`
}

/**
 * 组装任务名称搜索参数。
 */
export function buildTaskNameSearchParams(taskNameKeyword: string): {
  taskName?: string
} {
  const taskName = taskNameKeyword.trim()
  return {
    taskName: taskName || undefined,
  }
}

/**
 * 组装任务模式切换时的搜索参数。
 */
export function buildTaskModeSearchParams(
  taskMode: string,
  taskNameKeyword: string
): {
  taskName?: string
  taskMode: string
} {
  return {
    taskName: taskNameKeyword.trim() || undefined,
    taskMode,
  }
}

/**
 * 构建任务列表操作按钮定义。
 */
export function buildTaskOperationList(
  task: ModelInferenceTaskListItem,
  handlers: ModelReasoningTaskOperationHandlers
): ModelReasoningTaskOperationItem[] {
  const taskId = task?.id || ''
  const taskStatus = Number(task?.taskStatus ?? 1)
  const canStart = MODEL_INFERENCE_TASK_STATUS_LIST_CAN_START.includes(
    taskStatus as ModelInferenceTaskSubmitStatusEnum
  )
  const canCancel = MODEL_INFERENCE_TASK_STATUS_LIST_CAN_CANCEL.includes(
    taskStatus as ModelInferenceTaskSubmitStatusEnum
  )

  if (taskStatus === ModelInferenceTaskSubmitStatusEnum.DONE) {
    return [
      {
        label: i18n.t('page.modelReasoning.actions.viewDetail'),
        onClick: () => {
          handlers.onViewDetail(taskId)
        },
      },
      {
        label: i18n.t('common.delete'),
        onClick: () => {
          handlers.onDelete(taskId)
        },
      },
    ]
  }
  if (
    taskStatus === ModelInferenceTaskSubmitStatusEnum.WAITING ||
    taskStatus === ModelInferenceTaskSubmitStatusEnum.IN_PROGRESS
  ) {
    return [
      {
        label: i18n.t('page.modelReasoning.actions.viewDetail'),
        onClick: () => {
          handlers.onViewDetail(taskId)
        },
      },
      {
        label: i18n.t('page.modelReasoning.actions.cancel'),
        onClick: () => {
          handlers.onCancel(taskId)
        },
      },
    ]
  }

  if (taskStatus === ModelInferenceTaskSubmitStatusEnum.NOT_STARTED) {
    return [
      {
        label: i18n.t('page.modelReasoning.actions.start'),
        isShow: canStart,
        onClick: () => {
          handlers.onStart(taskId)
        },
      },
      {
        label: i18n.t('page.modelReasoning.actions.viewDetail'),
        onClick: () => {
          handlers.onViewDetail(taskId)
        },
      },
      {
        label: i18n.t('common.edit'),
        onClick: () => {
          handlers.onEdit(taskId)
        },
      },
      {
        label: i18n.t('common.delete'),
        onClick: () => {
          handlers.onDelete(taskId)
        },
      },
    ]
  }

  if (
    taskStatus === ModelInferenceTaskSubmitStatusEnum.FAIL ||
    taskStatus === ModelInferenceTaskSubmitStatusEnum.CANCEL
  ) {
    return [
      {
        label: i18n.t('page.modelReasoning.actions.retry'),
        isShow: canStart,
        onClick: () => {
          handlers.onStart(taskId)
        },
      },

      {
        label: i18n.t('page.modelReasoning.actions.viewDetail'),
        onClick: () => {
          handlers.onViewDetail(taskId)
        },
      },
      {
        label: i18n.t('common.edit'),
        onClick: () => {
          handlers.onEdit(taskId)
        },
      },
      {
        label: i18n.t('common.delete'),
        onClick: () => {
          handlers.onDelete(taskId)
        },
      },
    ]
  }
  if (taskStatus === ModelInferenceTaskSubmitStatusEnum.TIMEOUT) {
    return [
      {
        label: i18n.t('page.modelReasoning.actions.retry'),
        isShow: canStart,
        onClick: () => {
          handlers.onStart(taskId)
        },
      },
      {
        label: i18n.t('page.modelReasoning.actions.viewDetail'),
        onClick: () => {
          handlers.onViewDetail(taskId)
        },
      },
      {
        label: i18n.t('page.modelReasoning.actions.cancel'),
        isShow: canCancel,
        onClick: () => {
          handlers.onCancel(taskId)
        },
      },
    ]
  }

  return [
    {
      label: i18n.t('page.modelReasoning.actions.viewDetail'),
      onClick: () => {
        handlers.onViewDetail(taskId)
      },
    },
    {
      label: i18n.t('common.delete'),
      onClick: () => {
        handlers.onDelete(taskId)
      },
    },
    {
      label: i18n.t('page.modelReasoning.actions.cancel'),
      onClick: () => {
        handlers.onCancel(taskId)
      },
    },
  ]
}
