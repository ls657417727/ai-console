import hisImg from '@/assets/imgs/tuning/his.png'
/**
 * 模型推理任务提交状态枚举。
 */
export enum ModelInferenceTaskSubmitStatusEnum {
  NOT_STARTED = 1, // 未开始
  WAITING = 2, // 等待中
  IN_PROGRESS = 3, // 进行中
  DONE = 4, // 已完成
  FAIL = 5, // 失败
  CANCEL = 6, // 已取消
  TIMEOUT = 7, // 超时终止
}

/**
 * 任务状态在列表中的视觉类型映射。
 */
export const MODEL_INFERENCE_TASK_STATUS_TAG_TYPE_MAP: Record<
  number,
  'default' | 'warning' | 'info' | 'success' | 'error'
> = {
  [ModelInferenceTaskSubmitStatusEnum.NOT_STARTED]: 'default',
  [ModelInferenceTaskSubmitStatusEnum.WAITING]: 'info',
  [ModelInferenceTaskSubmitStatusEnum.IN_PROGRESS]: 'warning',
  [ModelInferenceTaskSubmitStatusEnum.DONE]: 'success',
  [ModelInferenceTaskSubmitStatusEnum.FAIL]: 'error',
  [ModelInferenceTaskSubmitStatusEnum.CANCEL]: 'error',
  [ModelInferenceTaskSubmitStatusEnum.TIMEOUT]: 'error',
}

/**
 * 任务状态兜底文案映射。
 */
export const MODEL_INFERENCE_TASK_STATUS_FALLBACK_LABEL_MAP: Record<
  number,
  string
> = {
  [ModelInferenceTaskSubmitStatusEnum.NOT_STARTED]: 'page.modelReasoning.status.notStarted',
  [ModelInferenceTaskSubmitStatusEnum.WAITING]: 'page.modelReasoning.status.waiting',
  [ModelInferenceTaskSubmitStatusEnum.IN_PROGRESS]: 'page.modelReasoning.status.inProgress',
  [ModelInferenceTaskSubmitStatusEnum.DONE]: 'page.modelReasoning.status.done',
  [ModelInferenceTaskSubmitStatusEnum.FAIL]: 'page.modelReasoning.status.fail',
  [ModelInferenceTaskSubmitStatusEnum.CANCEL]: 'page.modelReasoning.status.cancel',
  [ModelInferenceTaskSubmitStatusEnum.TIMEOUT]: 'page.modelReasoning.status.timeout',
}

/**
 * 可启动任务状态集合。
 */
export const MODEL_INFERENCE_TASK_STATUS_LIST_CAN_START = [
  ModelInferenceTaskSubmitStatusEnum.NOT_STARTED,
  ModelInferenceTaskSubmitStatusEnum.DONE,
  ModelInferenceTaskSubmitStatusEnum.FAIL,
  ModelInferenceTaskSubmitStatusEnum.CANCEL,
  ModelInferenceTaskSubmitStatusEnum.TIMEOUT,
]

/**
 * 可取消任务状态集合。
 */
export const MODEL_INFERENCE_TASK_STATUS_LIST_CAN_CANCEL = [
  ModelInferenceTaskSubmitStatusEnum.WAITING,
  ModelInferenceTaskSubmitStatusEnum.IN_PROGRESS,
]

/**
 * 模型推理详情页标签枚举。
 */
export enum ModelReasoningDetailTabEnum {
  Detail = 'detail', // 详情标签
  ExecuteLogs = 'logs', // 执行日志标签
  ResultData = 'result', // 结果数据标签
}

/**
 * 模型推理详情页标签选项。
 */
export const MODEL_REASONING_DETAIL_TAB_OPTIONS = [
  {
    label: 'page.modelReasoning.details.tabs.detail',
    value: ModelReasoningDetailTabEnum.Detail,
  },
  {
    label: 'page.modelReasoning.details.tabs.logs',
    value: ModelReasoningDetailTabEnum.ExecuteLogs,
  },
  {
    label: 'page.modelReasoning.details.tabs.result',
    value: ModelReasoningDetailTabEnum.ResultData,
  },
] as const

// 推理模式选项
export const TASK_MODE_OPTIONS = [
  {
    label: 'page.modelReasoning.create.taskMode.quick',
    desc: 'page.modelReasoning.create.taskMode.quickDesc',
    value: '1',
    icon: hisImg,
  },
  {
    label: 'page.modelReasoning.create.taskMode.offPeak',
    desc: 'page.modelReasoning.create.taskMode.offPeakDesc',
    value: '2',
    icon: hisImg,
  },
]

// 推理模式映射
export const TASK_MODE_MAP = TASK_MODE_OPTIONS.reduce(
  (acc, item) => {
    acc[item.value] = item
    return acc
  },
  {} as Record<string, typeof TASK_MODE_OPTIONS[number]>
)
