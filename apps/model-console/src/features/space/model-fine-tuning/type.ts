import type {
  DatasetDetailVersionVO,
  DatasetPageVO,
  FineTuningTaskCreateReqDTO,
  FineTuningTaskDetailLogVO,
  FineTuningTaskDetailVO,
  FineTuningTaskPageGetParams,
  FineTuningTaskPageVO,
  GeneralModelPageVO,
} from '@/servers'
import type {
  FineTuningTaskDetailTabEnum,
  FineTuningTaskTrainingTypeEnum,
} from './enums'

/**
 * 模型微调任务列表查询参数类型。
 */
export type FineTuningTaskListSearchParams = FineTuningTaskPageGetParams

/**
 * 模型微调任务列表行数据类型。
 */
export type FineTuningTaskListItem = FineTuningTaskPageVO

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
 * 微调创建页面下拉通用选项结构。
 */
export type FineTuningSelectOption = {
  label: string
  value: string
  disabled?: boolean
  children?: FineTuningSelectOption[]
}

/**
 * 微调训练方式卡片配置结构。
 */
export type FineTuningTrainingCardOption = {
  value: FineTuningTaskTrainingTypeEnum
  title: string
  description: string
}

/**
 * 微调参数配置项渲染控件类型。
 */
export type FineTuningParamControlType = 'input' | 'select' | 'switch'

/**
 * 微调任务创建页表单值结构。
 */
export type FineTuningTaskCreateFormValues = {
  trainingType: FineTuningTaskTrainingTypeEnum
  outputModelName: string
  outputModelType: string
  baseModelId: string
  modelDescription: string
  taskName: string
  taskTrainingWay: string
  taskTrainingMethod: string
  taskDescription: string
  datasetId: string
  datasetVersion: string
  datasetRate: string
  learningRate: string
  numTrainEpochs: string
  perDeviceTrainBatchSize: string
  gradientAccumulationSteps: string
  cutoffLen: string
  valSize: string
  lrSchedulerType: string
  warmupSteps: string
  warmupRatio: string
  computeType: string
  loraTarget: string
  loraRank: string
  loraDropout: string
  loraAlpha: string
  loraAlphaAuto: boolean
  loraplusLrRatio: string
  additionalTarget: string
  useRsLoRA: boolean
  useDoRA: boolean
  freezeTrainableLayers: string
  freezeTrainableModules: string
  freezeExtraModules: string
  rewardModel: string
  rewardModelType: string
  ppoScoreNorm: boolean
  ppoWhitenRewards: boolean
  prefBeta: string
  prefFtx: string
  prefLoss: string
  trainOnPrompt: boolean
  maskHistory: string
}

/**
 * 微调任务参数配置结构，对应后端 paramConfig 字段。
 */
export interface FineTuningTaskParamConfig {
  trainType?: 'post_pretrain' | 'sft' | 'rl'
  rlSubType?: 'rm' | 'ppo' | 'dpo' | 'kto' | string
  finetuningMethod?: 'lora' | 'freeze' | 'full' | 'oft' | string
  modelId?: string
  datasetFileIds?: string[]
  template?: string
  learningRate?: number
  numTrainEpochs?: number
  perDeviceTrainBatchSize?: number
  gradientAccumulationSteps?: number
  cutoffLen?: number
  valSize?: number
  lrSchedulerType?: string
  warmupSteps?: number
  warmupRatio?: number
  computeType?: 'fp16' | 'bf16' | 'pure_bf16' | 'fp32' | string
  loraRank?: number
  loraAlpha?: number
  loraDropout?: number
  loraplusLrRatio?: number
  loraTarget?: string
  additionalTarget?: string
  useRsLoRA?: boolean
  useDoRA?: boolean
  freezeTrainableLayers?: number
  freezeTrainableModules?: string
  freezeExtraModules?: string
  rewardModel?: string
  rewardModelType?: string
  ppoScoreNorm?: boolean
  ppoWhitenRewards?: boolean
  prefBeta?: number
  prefFtx?: number
  prefLoss?: string
  trainOnPrompt?: boolean
  maskHistory?: number
}

/**
 * 微调参数配置项定义结构。
 */
export type FineTuningParamFieldConfig = {
  key: keyof FineTuningTaskCreateFormValues
  label: string
  required?: boolean
  control: FineTuningParamControlType
  placeholder?: string
  options?: FineTuningSelectOption[]
  suffix?: string
  inputType?: 'text' | 'number'
}

/**
 * 微调创建接口载荷类型别名。
 */
export type FineTuningTaskCreatePayload = Omit<
  FineTuningTaskCreateReqDTO,
  'taskTrainingMethod' | 'taskTrainingWay'
> & {
  taskTrainingWay?: any
  taskTrainingMethod: any
}

/**
 * 微调任务详情类型别名。
 */
export type FineTuningTaskDetailData = FineTuningTaskDetailVO

/**
 * 微调任务执行记录详情类型别名。
 */
export type FineTuningTaskDetailLogData = FineTuningTaskDetailLogVO

/**
 * 基础模型列表项类型别名。
 */
export type FineTuningBaseModelEntity = GeneralModelPageVO

/**
 * 训练集列表项类型别名。
 */
export type FineTuningDatasetEntity = DatasetPageVO

/**
 * 训练集版本列表项类型别名。
 */
export type FineTuningDatasetVersionEntity = DatasetDetailVersionVO

/**
 * 微调任务详情页 Tab 取值类型。
 */
export type FineTuningTaskDetailTabValue = FineTuningTaskDetailTabEnum

/**
 * 微调任务执行记录左侧卡片展示结构。
 */
export type FineTuningTaskExecutionRecordItem = {
  id: string
  title: string
  time: string
  taskId: string
}

/**
 * 微调任务详情页 Tab 展示项结构。
 */
export type FineTuningTaskDetailTabOption = {
  value: FineTuningTaskDetailTabValue
  label: string
}

/**
 * 微调任务详情页训练参数展示配置。
 */
export type FineTuningTaskDetailParamFieldConfig = {
  key: string
  label: string
  control: 'slider' | 'select' | 'text' | 'switch'
  required?: boolean
  minLabel?: string
  maxLabel?: string
}

/**
 * 训练指标折线图数据结构。
 */
export type FineTuningTrainingMetricPoint = {
  label: string
  value: number
}

/**
 * 训练指标表格行数据结构。
 */
export type FineTuningTrainingMetricTableRow = {
  epoch: string
  step: string
  trainLoss: string
  valLoss: string
  trainAcc: string
  valAcc: string
  learningRate: string
}
