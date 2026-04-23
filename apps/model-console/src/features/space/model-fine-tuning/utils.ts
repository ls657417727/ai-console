import {
  FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP,
  FineTuningTaskTrainingTypeEnum,
  TRAINING_METHOD_MAP,
  TRAINING_TYPE_MAP,
  TRAINING_WAY_MAP,
} from './enums'
import type {
  FineTuningTaskCreateFormValues,
  FineTuningTaskDetailParamFieldConfig,
} from './type'

/**
 * 去除对象中的 `undefined` 字段，避免污染提交参数。
 */
function omitUndefinedFields(
  source: Record<string, unknown>
): Record<string, unknown> {
  return Object.entries(source).reduce<Record<string, unknown>>(
    (result, [key, value]) => {
      if (value !== undefined) result[key] = value
      return result
    },
    {}
  )
}

/**
 * 根据训练类型与 RL 子类型推导 stage。
 */
function getTrainingStage(
  trainType?: string,
  rlSubType?: string
): string | undefined {
  if (trainType === 'post_pretrain') return 'pt'
  if (trainType === 'sft') return 'sft'
  if (trainType === 'rl') return rlSubType
  return undefined
}

/**
 * 构建训练语义参数映射，兼容驼峰业务键与下划线语义键。
 */
export function buildTrainingSemanticParamConfig(
  values: Pick<
    FineTuningTaskCreateFormValues,
    'trainingType' | 'taskTrainingMethod' | 'taskTrainingWay'
  >
): Record<string, unknown> {
  const mappedTrainingType = TRAINING_TYPE_MAP[String(values.trainingType)]
  const mappedTrainingMethod =
    TRAINING_METHOD_MAP[String(values.taskTrainingMethod)]
  const mappedTrainingWay =
    values.trainingType === FineTuningTaskTrainingTypeEnum.Rl
      ? TRAINING_WAY_MAP[String(values.taskTrainingWay)]
      : undefined
  const mappedStage = getTrainingStage(mappedTrainingType, mappedTrainingWay)

  return omitUndefinedFields({
    trainType: mappedTrainingType,
    finetuningMethod: mappedTrainingMethod,
    rlSubType: mappedTrainingWay,
        template: values.trainingType !== FineTuningTaskTrainingTypeEnum.PostPretrain ? 'qwen' : undefined,
  })
}

/**
 * 获取创建页当前场景可见的参数配置项列表。
 */
export function getVisibleCreateParamFieldList(
  values: Pick<
    FineTuningTaskCreateFormValues,
    'trainingType' | 'taskTrainingMethod' | 'taskTrainingWay'
  >
): FineTuningTaskDetailParamFieldConfig[] {
  const fullFieldConfigList =
    FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP[values.trainingType] || []
    console.log(fullFieldConfigList);
    
  return fullFieldConfigList
}
