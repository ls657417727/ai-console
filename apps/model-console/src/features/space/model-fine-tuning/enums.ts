import type {
  FineTuningTaskDetailParamFieldConfig,
  FineTuningTaskDetailTabOption,
} from './type'

/**
 * 模型微调任务状态枚举，取值与后端 `fine_tuning_task_status` 字典保持一致。
 */
export enum FineTuningTaskStatusEnum {
  NotStarted = 1, // 未开始
  Completed = 2, // 已完成
  Running = 3, // 进行中
  Failed = 4, // 失败
  Canceled = 5, // 已取消
  TimeoutTerminated = 6, // 超时终止
}

/**
 * 模型微调训练类型枚举，取值与后端 `fine_tuning_task_training_type` 保持一致。
 */
export enum FineTuningTaskTrainingTypeEnum {
  PostPretrain = 1, // 后训练
  Sft = 2, // SFT
  Rl = 3, // RL
}

/**
 * 奖励规则枚举，取值与后端参数语义保持一致。
 */
export enum FineTuningRewardRuleEnum {
  CharExact = 1, // 字符串比较（相等）
  CharContains = 2, // 字符串比较（包含）
  CharSimilarity = 3, // 字符串相似度对比
}

/**
 * 任务状态在列表中的视觉类型映射，键为后端任务状态原值。
 */
export const FINE_TUNING_TASK_STATUS_TAG_TYPE_MAP: Record<
  number,
  'default' | 'warning' | 'info' | 'success' | 'error'
> = {
  [FineTuningTaskStatusEnum.NotStarted]: 'default',
  [FineTuningTaskStatusEnum.Completed]: 'success',
  [FineTuningTaskStatusEnum.Running]: 'info',
  [FineTuningTaskStatusEnum.Failed]: 'error',
  [FineTuningTaskStatusEnum.Canceled]: 'default',
  [FineTuningTaskStatusEnum.TimeoutTerminated]: 'warning',
}

/**
 * 任务状态兜底文案映射，键为后端任务状态原值。
 */
export const FINE_TUNING_TASK_STATUS_FALLBACK_LABEL_MAP: Record<
  number,
  string
> = {
  [FineTuningTaskStatusEnum.NotStarted]:
    'page.modelFineTuning.status.notStarted',
  [FineTuningTaskStatusEnum.Completed]:
    'page.modelFineTuning.status.completed',
  [FineTuningTaskStatusEnum.Running]: 'page.modelFineTuning.status.running',
  [FineTuningTaskStatusEnum.Failed]: 'page.modelFineTuning.status.failed',
  [FineTuningTaskStatusEnum.Canceled]: 'page.modelFineTuning.status.canceled',
  [FineTuningTaskStatusEnum.TimeoutTerminated]:
    'page.modelFineTuning.status.timeoutTerminated',
}

// 训练方法映射到paramConfig
export const TRAINING_METHOD_MAP: Record<string, string> = {
  '1': 'lora',
  '2': 'full',
  '3': 'freeze',
}

// 训练方式到paramConfig
export const TRAINING_WAY_MAP: Record<string, string> = {
  '1': 'ppo',
  '2': 'dpo',
  '3': 'kto',
}

// 训练类型到paramConfig
export const TRAINING_TYPE_MAP: Record<string, string> = {
  '1': 'post_pretrain',
  '2': 'sft',
  '3': 'rl',
}


/**
 * 训练类型对应的标签视觉映射，键为后端训练类型原值。
 */
export const FINE_TUNING_TASK_TRAINING_METHOD_TAG_TYPE_MAP: Record<
  string,
  'default' | 'info' | 'success' | 'warning'
> = {
  [FineTuningTaskTrainingTypeEnum.PostPretrain]: 'success',
  [FineTuningTaskTrainingTypeEnum.Sft]: 'info',
  [FineTuningTaskTrainingTypeEnum.Rl]: 'warning',
}

/**
 * 可启动任务状态集合，元素为后端任务状态原值。
 */
export const FINE_TUNING_TASK_STATUS_LIST_CAN_START = [
  FineTuningTaskStatusEnum.NotStarted,
  FineTuningTaskStatusEnum.Completed,
  FineTuningTaskStatusEnum.Failed,
  FineTuningTaskStatusEnum.Canceled,
  FineTuningTaskStatusEnum.TimeoutTerminated,
]

/**
 * 可取消任务状态集合，元素为后端任务状态原值。
 */
export const FINE_TUNING_TASK_STATUS_LIST_CAN_CANCEL = [
  FineTuningTaskStatusEnum.Running,
]

/**
 * 可发布任务状态集合，元素为后端任务状态原值。
 */
export const FINE_TUNING_TASK_STATUS_LIST_CAN_PUBLISH = [
  FineTuningTaskStatusEnum.Completed,
]

/**
 * 微调任务详情页 Tab 枚举，取值与页面视图语义保持一致。
 */
export enum FineTuningTaskDetailTabEnum {
  ExecuteInfo = 'executeInfo', // 执行信息
  TrainingMetrics = 'trainingMetrics', // 训练指标
  TrainingLog = 'trainingLog', // 训练日志
}

/**
 * 微调任务详情页 Tab 列表配置。
 */
export const FINE_TUNING_TASK_DETAIL_TAB_OPTIONS: FineTuningTaskDetailTabOption[] =
  [
    {
      value: FineTuningTaskDetailTabEnum.ExecuteInfo,
      label: 'page.modelFineTuning.details.tabs.executeInfo',
    },
    {
      value: FineTuningTaskDetailTabEnum.TrainingMetrics,
      label: 'page.modelFineTuning.details.tabs.trainingMetrics',
    },
    {
      value: FineTuningTaskDetailTabEnum.TrainingLog,
      label: 'page.modelFineTuning.details.tabs.trainingLog',
    },
  ]

/**
 * 微调任务创建页参数配置，按训练类型定义全量候选字段。
 */
export const FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP: Record<
  string,
  FineTuningTaskDetailParamFieldConfig[]
> = {
  [FineTuningTaskTrainingTypeEnum.PostPretrain]: [
    {
      key: 'learningRate',
      label: 'page.modelFineTuning.create.labels.learningRate',
      control: 'slider',
      required: true,
      minLabel: '1e-10',
      maxLabel: '0.0001',
    },
    {
      key: 'numTrainEpochs',
      label: 'page.modelFineTuning.create.labels.trainingTimes',
      control: 'slider',
      required: true,
      minLabel: '1',
      maxLabel: '50',
    },
    {
      key: 'cutoffLen',
      label: 'page.modelFineTuning.create.labels.maxInputLength',
      control: 'slider',
      required: true,
      minLabel: '256',
      maxLabel: '8192',
    },
    {
      key: 'computeType',
      label: 'page.modelFineTuning.create.labels.precision',
      control: 'select',
      required: true,
    },
    {
      key: 'loraTarget',
      label: 'page.modelFineTuning.create.labels.loraModule',
      control: 'select',
      required: true,
    },
    {
      key: 'loraRank',
      label: 'page.modelFineTuning.create.labels.loraRank',
      control: 'select',
      required: true,
    },
    {
      key: 'loraDropout',
      label: 'page.modelFineTuning.create.labels.loraDropout',
      control: 'slider',
      required: true,
      minLabel: '0.01',
      maxLabel: '0.5',
    },
    {
      key: 'loraAlpha',
      label: 'page.modelFineTuning.create.labels.loraAlpha',
      control: 'select',
      required: true,
    },
  ],
  [FineTuningTaskTrainingTypeEnum.Sft]: [
    {
      key: 'learningRate',
      label: 'page.modelFineTuning.create.labels.learningRate',
      control: 'slider',
      required: true,
      minLabel: '1e-10',
      maxLabel: '0.0001',
    },
    {
      key: 'numTrainEpochs',
      label: 'page.modelFineTuning.create.labels.trainingTimes',
      control: 'slider',
      required: true,
      minLabel: '1',
      maxLabel: '50',
    },
    {
      key: 'cutoffLen',
      label: 'page.modelFineTuning.create.labels.maxInputLength',
      control: 'slider',
      required: true,
      minLabel: '256',
      maxLabel: '8192',
    },
    {
      key: 'computeType',
      label: 'page.modelFineTuning.create.labels.precision',
      control: 'select',
      required: true,
    },
    {
      key: 'loraTarget',
      label: 'page.modelFineTuning.create.labels.loraModule',
      control: 'select',
      required: true,
    },
    {
      key: 'loraRank',
      label: 'page.modelFineTuning.create.labels.loraRank',
      control: 'select',
      required: true,
    },
    {
      key: 'loraDropout',
      label: 'page.modelFineTuning.create.labels.loraDropout',
      control: 'slider',
      required: true,
      minLabel: '0.01',
      maxLabel: '0.5',
    },
    {
      key: 'loraAlpha',
      label: 'page.modelFineTuning.create.labels.loraAlpha',
      control: 'select',
      required: true,
    },
  ],
  [FineTuningTaskTrainingTypeEnum.Rl]: [
    {
      key: 'learningRate',
      label: 'page.modelFineTuning.create.labels.learningRate',
      control: 'slider',
      required: true,
      minLabel: '1e-10',
      maxLabel: '0.0001',
    },
    {
      key: 'numTrainEpochs',
      label: 'page.modelFineTuning.create.labels.trainingTimes',
      control: 'slider',
      required: true,
      minLabel: '1',
      maxLabel: '50',
    },
    {
      key: 'cutoffLen',
      label: 'page.modelFineTuning.create.labels.maxInputLength',
      control: 'slider',
      required: true,
      minLabel: '256',
      maxLabel: '8192',
    },
    {
      key: 'computeType',
      label: 'page.modelFineTuning.create.labels.precision',
      control: 'select',
      required: true,
    },
    {
      key: 'loraTarget',
      label: 'page.modelFineTuning.create.labels.loraModule',
      control: 'select',
      required: true,
    },
    {
      key: 'loraRank',
      label: 'page.modelFineTuning.create.labels.loraRank',
      control: 'select',
      required: true,
    },
    {
      key: 'loraDropout',
      label: 'page.modelFineTuning.create.labels.loraDropout',
      control: 'slider',
      required: true,
      minLabel: '0.01',
      maxLabel: '0.5',
    },
    {
      key: 'loraAlpha',
      label: 'page.modelFineTuning.create.labels.loraAlpha',
      control: 'select',
      required: true,
    },
    {
      key: 'prefBeta',
      label: 'page.modelFineTuning.create.labels.prefBeta',
      control: 'slider',
      minLabel: '0',
      maxLabel: '1',
    },
    {
      key: 'prefFtx',
      label: 'page.modelFineTuning.create.labels.prefFtx',
      control: 'slider',
      minLabel: '0',
      maxLabel: '1',
    },
    {
      key: 'prefLoss',
      label: 'page.modelFineTuning.create.labels.prefLoss',
      control: 'select',
    },
  ],
}
// 训练参数提示
export const TRAINING_PARAM_TOOLTIP_MAP: Record<string, string> = {
  learningRate: 'page.modelFineTuning.create.tooltips.learningRate',
  numTrainEpochs: 'page.modelFineTuning.create.tooltips.trainingTimes',
  epochs: 'page.modelFineTuning.create.tooltips.epochs',
  cutoffLen: 'page.modelFineTuning.create.tooltips.maxInputLength',
  maxPromptLength: 'page.modelFineTuning.create.tooltips.maxPromptLength',
  maxOutputLength: 'page.modelFineTuning.create.tooltips.maxOutputLength',
  sequenceLength: 'page.modelFineTuning.create.tooltips.sequenceLength',
  computeType: 'page.modelFineTuning.create.tooltips.precision',
  loraTarget: 'page.modelFineTuning.create.tooltips.loraModule',
  loraRank: 'page.modelFineTuning.create.tooltips.loraRank',
  loraDropout: 'page.modelFineTuning.create.tooltips.loraDropout',
  loraAlpha: 'page.modelFineTuning.create.tooltips.loraAlpha',
  loraAlphaAuto: 'page.modelFineTuning.create.tooltips.loraAlphaAuto',
  prefBeta: 'page.modelFineTuning.create.tooltips.prefBeta',
  prefFtx: 'page.modelFineTuning.create.tooltips.prefFtx',
  prefLoss: 'page.modelFineTuning.create.tooltips.prefLoss',
}

// 创建页面模型类型选项
export const REAL_MODEL_TYPE_OPTIONS_MAP: Record<
  string,
  { label: string; value: string }[]
> = {
  [FineTuningTaskTrainingTypeEnum.PostPretrain]: [
    { label: 'page.modelFineTuning.create.modelTypes.textChat', value: '1' },
  ],
  [FineTuningTaskTrainingTypeEnum.Sft]: [
    { label: 'page.modelFineTuning.create.modelTypes.textChat', value: '1' },
    // {
    //   label: 'page.modelFineTuning.create.modelTypes.imageClassification',
    //   value: '2',
    // },
    // { label: 'page.modelFineTuning.create.modelTypes.textToImage', value: '5' },
    // {
    //   label: 'page.modelFineTuning.create.modelTypes.textClassificationBert',
    //   value: '4',
    // },
  ],
  [FineTuningTaskTrainingTypeEnum.Rl]: [
    { label: 'page.modelFineTuning.create.modelTypes.textChat', value: '1' },
  ],
}
