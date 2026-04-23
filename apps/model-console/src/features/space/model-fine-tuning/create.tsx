import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  datasetTreeGet,
  fineTuningTaskAddPost,
  fineTuningTaskDetailGet,
  fineTuningTaskUpdatePost,
  modelPageGeneralGet,
} from '@/servers'
import { Button, Spinner } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useDict } from '@/hooks/use-dict'
import { useRequest } from '@/hooks/use-request'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { ViewLayout } from '@/components/layout/view-layout'
import SubBack from '@/components/sub-back'
import { TableLayout } from '@/components/table/table-layout'
import ModelFineTuningCreateFormContent from './components/create-form-content'
import {
  FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP,
  FineTuningTaskTrainingTypeEnum,
} from './enums'
import type {
  FineTuningSelectOption,
  FineTuningTaskCreateFormValues,
  FineTuningTaskCreatePayload,
} from './type'
import {
  buildTrainingSemanticParamConfig,
  getVisibleCreateParamFieldList,
} from './utils'

/**
 * 创建页默认表单值。
 */
function getDefaultFormValues(
  isEditMode = false
): FineTuningTaskCreateFormValues {
  return {
    trainingType: FineTuningTaskTrainingTypeEnum.PostPretrain,
    outputModelName: '',
    outputModelType: '',
    baseModelId: '',
    modelDescription: '',
    taskName: '',
    taskTrainingWay: '',
    taskTrainingMethod: '',
    taskDescription: '',
    datasetId: '',
    datasetVersion: '',
    datasetRate: '',
    learningRate: '1e-6',
    numTrainEpochs: '3',
    perDeviceTrainBatchSize: '64',
    gradientAccumulationSteps: '1',
    cutoffLen: '2048',
    valSize: '0.1',
    lrSchedulerType: '',
    warmupSteps: '',
    warmupRatio: '',
    computeType: 'auto',
    loraTarget: 'all',
    loraRank: '8',
    loraDropout: '0.01',
    loraAlpha: '16',
    loraAlphaAuto: !isEditMode,
    loraplusLrRatio: '',
    additionalTarget: '',
    useRsLoRA: false,
    useDoRA: false,
    freezeTrainableLayers: '',
    freezeTrainableModules: '',
    freezeExtraModules: '',
    rewardModel: '',
    rewardModelType: '',
    ppoScoreNorm: false,
    ppoWhitenRewards: false,
    prefBeta: '0.1',
    prefFtx: '0',
    prefLoss: 'sigmoid',
    trainOnPrompt: false,
    maskHistory: '0',
  }
}

/**
 * 字典数据转下拉 options。
 */
function mapDictDataToSelectOptions(
  list: Array<{ label?: string; value?: string | number }> = []
): FineTuningSelectOption[] {
  return list.reduce<FineTuningSelectOption[]>((result, item) => {
    if (item.value === undefined || item.value === null) return result

    const optionValue = String(item.value)
    if (result.some((option) => option.value === optionValue)) return result

    result.push({
      label: item.label || optionValue,
      value: optionValue,
    })

    return result
  }, [])
}

/**
 * 字符串转可选数字。
 */
function toOptionalNumber(value: string): number | undefined {
  if (!value.trim()) return undefined
  const parsedValue = Number(value)
  if (Number.isNaN(parsedValue)) return undefined
  return parsedValue
}

/**
 * 判断字符串数值是否在给定区间内。
 */
function isNumberInRange(value: string, min: number, max: number): boolean {
  const parsedValue = Number(value)
  if (Number.isNaN(parsedValue)) return false
  return parsedValue >= min && parsedValue <= max
}

/**
 * 字符串去空格并转可选字符串。
 */
function toOptionalString(value: string): string | undefined {
  const parsedValue = value.trim()
  return parsedValue ? parsedValue : undefined
}

/**
 * 移除对象中的 `undefined` 字段，避免提交冗余空值。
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
 * 提交前执行关键字段校验，失败时给出可读错误提示。
 */
function validateSubmitValues(
  values: FineTuningTaskCreateFormValues,
  t: (key: string, options?: Record<string, any>) => string,
  message: (options: {
    description: string
    variant: 'error' | 'success'
  }) => void
): boolean {
  const requiredFieldList = [
    {
      value: values.outputModelName,
      label: t('page.modelFineTuning.create.labels.outputModelName'),
    },
    {
      value: values.outputModelType,
      label: t('page.modelFineTuning.create.labels.outputModelType'),
    },
    {
      value: values.baseModelId,
      label: t('page.modelFineTuning.create.labels.baseModelId'),
    },
    {
      value: values.taskName,
      label: t('page.modelFineTuning.create.labels.taskName'),
    },
    {
      value: values.taskTrainingMethod,
      label: t('page.modelFineTuning.create.labels.taskTrainingMethod'),
    },
    {
      value: values.datasetId,
      label: t('page.modelFineTuning.create.labels.datasetId'),
    },
    {
      value: values.datasetVersion,
      label: t('page.modelFineTuning.create.labels.datasetVersion'),
    },
  ]

  const missingField = requiredFieldList.find(
    (field) => !toOptionalString(field.value)
  )
  if (missingField) {
    message({
      variant: 'error',
      description: t('page.modelFineTuning.create.messages.required', { field: missingField.label }),
    })
    return false
  }

  if (!isNumberInRange(values.outputModelType, 1, Number.MAX_SAFE_INTEGER)) {
    message({
      variant: 'error',
      description: t('page.modelFineTuning.create.messages.formatError', { field: t('page.modelFineTuning.create.labels.outputModelType') }),
    })
    return false
  }

  if (!isNumberInRange(values.taskTrainingMethod, 1, Number.MAX_SAFE_INTEGER)) {
    message({
      variant: 'error',
      description: t('page.modelFineTuning.create.messages.formatError', { field: t('page.modelFineTuning.create.labels.taskTrainingMethod') }),
    })
    return false
  }

  if (values.trainingType === FineTuningTaskTrainingTypeEnum.Rl) {
    const taskTrainingWayLabel = t(
      'page.modelFineTuning.create.labels.taskTrainingWay'
    )
    if (!toOptionalString(values.taskTrainingWay)) {
      message({
        variant: 'error',
        description: t('page.modelFineTuning.create.messages.required', { field: taskTrainingWayLabel }),
      })
      return false
    }
    if (!isNumberInRange(values.taskTrainingWay, 1, Number.MAX_SAFE_INTEGER)) {
      message({
        variant: 'error',
        description: t('page.modelFineTuning.create.messages.formatError', { field: taskTrainingWayLabel }),
      })
      return false
    }
  }

  if (toOptionalString(values.datasetRate)) {
    if (!isNumberInRange(values.datasetRate, 0, 100)) {
      message({
        variant: 'error',
        description: t('page.modelFineTuning.create.messages.datasetRateRange'),
      })
      return false
    }
  }

  return true
}
/**
 * 根据字段键读取表单值并转换为接口值。
 */
function getParamFieldSubmitValue(
  fieldKey: string,
  values: FineTuningTaskCreateFormValues
): unknown {
  if (fieldKey === 'computeType') return toOptionalString(values.computeType)
  if (fieldKey === 'loraTarget') return toOptionalString(values.loraTarget)
  if (fieldKey === 'lrSchedulerType')
    return toOptionalString(values.lrSchedulerType)
  if (fieldKey === 'rewardModel') return toOptionalString(values.rewardModel)
  if (fieldKey === 'rewardModelType')
    return toOptionalString(values.rewardModelType)
  if (fieldKey === 'prefLoss') return toOptionalString(values.prefLoss)
  if (fieldKey === 'ppoScoreNorm') return values.ppoScoreNorm
  if (fieldKey === 'ppoWhitenRewards') return values.ppoWhitenRewards
  if (fieldKey === 'useRsLoRA') return values.useRsLoRA
  if (fieldKey === 'useDoRA') return values.useDoRA
  if (fieldKey === 'trainOnPrompt') return values.trainOnPrompt
  if (fieldKey === 'loraAlpha') {
    const loraRankValue = toOptionalNumber(values.loraRank)
    if (values.loraAlphaAuto && loraRankValue !== undefined) {
      return loraRankValue * 2
    }
    return toOptionalNumber(values.loraAlpha)
  }

  const numericFieldMap: Record<string, string> = {
    learningRate: values.learningRate,
    numTrainEpochs: values.numTrainEpochs,
    perDeviceTrainBatchSize: values.perDeviceTrainBatchSize,
    gradientAccumulationSteps: values.gradientAccumulationSteps,
    cutoffLen: values.cutoffLen,
    valSize: values.valSize,
    warmupSteps: values.warmupSteps,
    warmupRatio: values.warmupRatio,
    loraRank: values.loraRank,
    loraDropout: values.loraDropout,
    loraplusLrRatio: values.loraplusLrRatio,
    freezeTrainableLayers: values.freezeTrainableLayers,
    maskHistory: values.maskHistory,
    prefBeta: values.prefBeta,
    prefFtx: values.prefFtx,
  }
  if (fieldKey in numericFieldMap) {
    return toOptionalNumber(numericFieldMap[fieldKey])
  }

  const textFieldMap: Record<string, string> = {
    additionalTarget: values.additionalTarget,
    freezeTrainableModules: values.freezeTrainableModules,
    freezeExtraModules: values.freezeExtraModules,
  }
  if (fieldKey in textFieldMap) {
    return toOptionalString(textFieldMap[fieldKey])
  }

  return undefined
}

/**
 * 从参数配置中按候选键读取字符串字段，缺失时回退到默认值。
 */
function getParamConfigStringValueByKeys(
  paramConfig: Record<string, unknown>,
  keys: string[],
  fallbackValue: string
): string {
  for (const key of keys) {
    const value = paramConfig[key]
    if (value !== undefined && value !== null) return String(value)
  }
  return fallbackValue
}

/**
 * 从参数配置中按候选键读取布尔字段，缺失时回退到默认值。
 */
function getParamConfigBooleanValueByKeys(
  paramConfig: Record<string, unknown>,
  keys: string[],
  fallbackValue: boolean
): boolean {
  for (const key of keys) {
    const value = paramConfig[key]
    if (value !== undefined && value !== null) return Boolean(value)
  }
  return fallbackValue
}

/**
 * 判断参数配置中的布尔开关是否为启用态。
 */
function isParamConfigFlagEnabled(value: unknown): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value === 1
  if (typeof value === 'string')
    return value.toLowerCase() === 'true' || value === '1'
  return false
}

/**
 * 将 computeType 双写为字符串与布尔开关，兼容旧链路。
 */
function buildComputeTypeParamConfig(
  values: FineTuningTaskCreateFormValues
): Record<string, unknown> {
  const computeType = toOptionalString(values.computeType)
  return omitUndefinedFields({
    computeType,
    fp16: computeType === 'fp16' ? true : undefined,
    bf16: computeType === 'bf16' ? true : undefined,
    pure_bf16: computeType === 'pure_bf16' ? true : undefined,
  })
}

/**
 * 从 paramConfig 推断 computeType，优先使用精度布尔开关。
 */
function getComputeTypeFromParamConfig(
  paramConfig: Record<string, unknown>,
  fallbackValue: string
): string {
  if (isParamConfigFlagEnabled(paramConfig.pure_bf16)) return 'pure_bf16'
  if (isParamConfigFlagEnabled(paramConfig.bf16)) return 'bf16'
  if (isParamConfigFlagEnabled(paramConfig.fp16)) return 'fp16'

  const computedType = getParamConfigStringValueByKeys(
    paramConfig,
    ['compute_type', 'computeType', 'precision'],
    ''
  )
  return computedType || fallbackValue
}

/**
 * 组装后端 paramConfig 字段，仅提交参数映射表中声明的字段。
 */
function buildParamConfig(
  values: FineTuningTaskCreateFormValues
): Record<string, unknown> {
  const fieldConfigList =
    FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP[values.trainingType] || []
  const paramConfig = fieldConfigList.reduce<Record<string, unknown>>(
    (result, fieldConfig) => {
      const backendKey = fieldConfig.key
      if (!backendKey) return result
      result[backendKey] = getParamFieldSubmitValue(fieldConfig.key, values)
      return result
    },
    {}
  )

  return omitUndefinedFields({
    ...paramConfig,
    ...buildTrainingSemanticParamConfig({
      trainingType: values.trainingType,
      taskTrainingMethod: values.taskTrainingMethod,
      taskTrainingWay: values.taskTrainingWay,
    }),
    ...buildComputeTypeParamConfig(values),
  })
}

/**
 * 模型微调创建页入口。
 */
function ModelFineTuningCreatePage() {
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  const { taskId } = useSearch({
    from: '/_authenticated/space/model-fine-tuning/create',
  })

  if (!spaceId) return <SelectSpacePlaceholder></SelectSpacePlaceholder>

  return (
    <ModelFineTuningCreateForm
      spaceId={spaceId}
      taskId={taskId || ''}
    ></ModelFineTuningCreateForm>
  )
}

type ModelFineTuningCreateFormProps = {
  spaceId: string
  taskId: string
}

/**
 * 创建/编辑表单主体。
 */
function ModelFineTuningCreateForm({
  spaceId,
  taskId,
}: ModelFineTuningCreateFormProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { message } = useToast()
  const [baseModelOptions, setBaseModelOptions] = useState<
    FineTuningSelectOption[]
  >([])
  const [datasetOptions, setDatasetOptions] = useState<
    FineTuningSelectOption[]
  >([])

  const isEdit = Boolean(taskId)
  const { data: modelTypeData } = useDict('model_type')
  const { data: trainingMethodSftData } = useDict(
    'fine_tuning_task_training_method_sft'
  )
  const { data: trainingMethodRlData } = useDict(
    'fine_tuning_task_training_method_rl'
  )
  const { data: trainingMethodPostPretrainData } = useDict(
    'fine_tuning_task_training_method_postpretrain'
  )
  const { data: trainingWaySftData } = useDict(
    'fine_tuning_task_training_way_sft'
  )
  const { data: trainingWayRlData } = useDict(
    'fine_tuning_task_training_way_rl'
  )

  const form = useForm<FineTuningTaskCreateFormValues>({
    defaultValues: getDefaultFormValues(isEdit),
  })
  const trainingType = form.watch('trainingType')
  const datasetId = form.watch('datasetId')
  const { getData: getBaseModelListData } = useRequest({
    api: modelPageGeneralGet,
    immediate: false,
    onSuccess(res) {
      setBaseModelOptions(
        (res?.data?.content || [])
          .filter((item) => item.id)
          .map((item) => ({
            value: String(item.id),
            label: item.name || String(item.id),
          }))
      )
    },
  })

  const { getData: getDatasetTreeData } = useRequest({
    api: datasetTreeGet,
    params: useMemo(
      () => ({
        usageType:
          trainingType === FineTuningTaskTrainingTypeEnum.PostPretrain
            ? '1'
            : '2',
        spaceId,
      }),
      [trainingType, spaceId]
    ),
    onSuccess(res) {
      const option = (res?.data?.content || [])
        .map((item) => ({
          value: String(item.id || ''),
          label: item.name || String(item.id || ''),
          children: (item.versionList || [])
            .filter((versionItem) => versionItem.versionName)
            .map((versionItem) => ({
              value: String(versionItem.versionName),
              label: versionItem.versionName || '',
            })),
        }))
        .filter((item) => item.value && (item.children?.length || 0) > 0)
      setDatasetOptions(option)
      if (!option.find((item) => item.value === datasetId) && datasetId) {
        form.setValue('datasetId', '')
      }
    },
  })
  useRequest({
    api: fineTuningTaskDetailGet,
    params: useMemo(
      () => ({
        id: taskId,
      }),
      [taskId]
    ),
    immediate: Boolean(taskId),
    onSuccess(res) {
      const data = res?.data
      if (!data) return
      const defaultFormValues = getDefaultFormValues(isEdit)
      const paramConfig = (data.paramConfig || {}) as Record<string, unknown>
      form.reset({
        ...defaultFormValues,
        ...(data as any),
        modelDescription:
          data.outputModelDescription !== undefined &&
          data.outputModelDescription !== null
            ? String(data.outputModelDescription)
            : ((data as any).modelDescription ??
              defaultFormValues.modelDescription),
        outputModelType: data.outputModelType
          ? String(data.outputModelType)
          : defaultFormValues.outputModelType,
        taskTrainingWay:
          data.taskTrainingWay !== undefined && data.taskTrainingWay !== null
            ? String(data.taskTrainingWay)
            : defaultFormValues.taskTrainingWay,
        taskTrainingMethod: data.taskTrainingMethod
          ? String(data.taskTrainingMethod)
          : defaultFormValues.taskTrainingMethod,
        datasetRate:
          data.datasetRate !== undefined && data.datasetRate !== null
            ? String(data.datasetRate)
            : defaultFormValues.datasetRate,
        learningRate: getParamConfigStringValueByKeys(
          paramConfig,
          ['learning_rate', 'learningRate'],
          defaultFormValues.learningRate
        ),
        numTrainEpochs: getParamConfigStringValueByKeys(
          paramConfig,
          ['numTrainEpochs'],
          defaultFormValues.numTrainEpochs
        ),
        perDeviceTrainBatchSize: getParamConfigStringValueByKeys(
          paramConfig,
          [
            'per_device_train_batch_size',
            'perDeviceTrainBatchSize',
            'trainBatchSize',
          ],
          defaultFormValues.perDeviceTrainBatchSize
        ),
        gradientAccumulationSteps: getParamConfigStringValueByKeys(
          paramConfig,
          ['gradient_accumulation_steps', 'gradientAccumulationSteps'],
          defaultFormValues.gradientAccumulationSteps
        ),
        cutoffLen: getParamConfigStringValueByKeys(
          paramConfig,
          ['cutoff_len', 'cutoffLen', 'maxInputLength'],
          defaultFormValues.cutoffLen
        ),
        valSize: getParamConfigStringValueByKeys(
          paramConfig,
          ['val_size', 'valSize'],
          defaultFormValues.valSize
        ),
        lrSchedulerType: getParamConfigStringValueByKeys(
          paramConfig,
          ['lr_scheduler_type', 'lrSchedulerType'],
          defaultFormValues.lrSchedulerType
        ),
        warmupSteps: getParamConfigStringValueByKeys(
          paramConfig,
          ['warmup_steps', 'warmupSteps'],
          defaultFormValues.warmupSteps
        ),
        warmupRatio: getParamConfigStringValueByKeys(
          paramConfig,
          ['warmup_ratio', 'warmupRatio'],
          defaultFormValues.warmupRatio
        ),
        computeType: getComputeTypeFromParamConfig(
          paramConfig,
          defaultFormValues.computeType
        ),
        loraTarget: getParamConfigStringValueByKeys(
          paramConfig,
          ['lora_target', 'loraTarget', 'loraModule'],
          defaultFormValues.loraTarget
        ),
        loraRank: getParamConfigStringValueByKeys(
          paramConfig,
          ['lora_rank', 'loraRank'],
          defaultFormValues.loraRank
        ),
        loraDropout: getParamConfigStringValueByKeys(
          paramConfig,
          ['lora_dropout', 'loraDropout'],
          defaultFormValues.loraDropout
        ),
        loraAlpha: getParamConfigStringValueByKeys(
          paramConfig,
          ['lora_alpha', 'loraAlpha'],
          defaultFormValues.loraAlpha
        ),
        loraAlphaAuto: defaultFormValues.loraAlphaAuto,
        loraplusLrRatio: getParamConfigStringValueByKeys(
          paramConfig,
          ['loraplus_lr_ratio', 'loraplusLrRatio'],
          defaultFormValues.loraplusLrRatio
        ),
        additionalTarget: getParamConfigStringValueByKeys(
          paramConfig,
          ['additional_target', 'additionalTarget'],
          defaultFormValues.additionalTarget
        ),
        useRsLoRA: getParamConfigBooleanValueByKeys(
          paramConfig,
          ['use_rslora', 'useRsLoRA'],
          defaultFormValues.useRsLoRA
        ),
        useDoRA: getParamConfigBooleanValueByKeys(
          paramConfig,
          ['use_dora', 'useDoRA'],
          defaultFormValues.useDoRA
        ),
        freezeTrainableLayers: getParamConfigStringValueByKeys(
          paramConfig,
          ['freeze_trainable_layers', 'freezeTrainableLayers'],
          defaultFormValues.freezeTrainableLayers
        ),
        freezeTrainableModules: getParamConfigStringValueByKeys(
          paramConfig,
          ['freeze_trainable_modules', 'freezeTrainableModules'],
          defaultFormValues.freezeTrainableModules
        ),
        freezeExtraModules: getParamConfigStringValueByKeys(
          paramConfig,
          ['freeze_extra_modules', 'freezeExtraModules'],
          defaultFormValues.freezeExtraModules
        ),
        rewardModel: getParamConfigStringValueByKeys(
          paramConfig,
          ['reward_model', 'rewardModel'],
          defaultFormValues.rewardModel
        ),
        rewardModelType: getParamConfigStringValueByKeys(
          paramConfig,
          ['reward_model_type', 'rewardModelType'],
          defaultFormValues.rewardModelType
        ),
        ppoScoreNorm: getParamConfigBooleanValueByKeys(
          paramConfig,
          ['ppo_score_norm', 'ppoScoreNorm'],
          defaultFormValues.ppoScoreNorm
        ),
        ppoWhitenRewards: getParamConfigBooleanValueByKeys(
          paramConfig,
          ['ppo_whiten_rewards', 'ppoWhitenRewards'],
          defaultFormValues.ppoWhitenRewards
        ),
        prefBeta: getParamConfigStringValueByKeys(
          paramConfig,
          ['pref_beta', 'prefBeta'],
          defaultFormValues.prefBeta
        ),
        prefFtx: getParamConfigStringValueByKeys(
          paramConfig,
          ['pref_ftx', 'prefFtx'],
          defaultFormValues.prefFtx
        ),
        prefLoss: getParamConfigStringValueByKeys(
          paramConfig,
          ['pref_loss', 'prefLoss'],
          defaultFormValues.prefLoss
        ),
        trainOnPrompt: getParamConfigBooleanValueByKeys(
          paramConfig,
          ['train_on_prompt', 'trainOnPrompt'],
          defaultFormValues.trainOnPrompt
        ),
        maskHistory: getParamConfigStringValueByKeys(
          paramConfig,
          ['mask_history', 'maskHistory'],
          defaultFormValues.maskHistory
        ),
      })
    },
  })
  const { getData: addFineTuningTask, loading: addTaskLoading } = useRequest({
    api: fineTuningTaskAddPost,
    immediate: false,
  })
  const { getData: updateFineTuningTask, loading: updateTaskLoading } =
    useRequest({
      api: fineTuningTaskUpdatePost,
      immediate: false,
    })
  const submitting = addTaskLoading || updateTaskLoading

  const modelTypeOptions = useMemo(
    () => mapDictDataToSelectOptions(modelTypeData as any),
    [modelTypeData]
  )
  const trainingMethodOptions = useMemo(() => {
    if (trainingType === FineTuningTaskTrainingTypeEnum.PostPretrain)
      return mapDictDataToSelectOptions(trainingMethodPostPretrainData as any)
    if (trainingType === FineTuningTaskTrainingTypeEnum.Sft)
      return mapDictDataToSelectOptions(trainingMethodSftData as any)
    return mapDictDataToSelectOptions(trainingMethodRlData as any)
  }, [
    trainingType,
    trainingMethodPostPretrainData,
    trainingMethodSftData,
    trainingMethodRlData,
  ])
  const trainingWayOptions = useMemo(() => {
    if (trainingType === FineTuningTaskTrainingTypeEnum.Sft)
      return mapDictDataToSelectOptions(trainingWaySftData as any)
    if (trainingType === FineTuningTaskTrainingTypeEnum.Rl)
      return mapDictDataToSelectOptions(trainingWayRlData as any)
    return []
  }, [trainingType, trainingWaySftData, trainingWayRlData])

  /**
   * 查询训练集下拉选项。
   */
  async function fetchDatasetOptions() {
    try {
      await getDatasetTreeData({
        spaceId,
        usageType:
          trainingType === FineTuningTaskTrainingTypeEnum.PostPretrain
            ? '1'
            : '2',
      })
    } catch {
      return
    }
  }

  useEffect(() => {
    getBaseModelListData({
      spaceId,
      status: '2',
      current: 1,
      size: 30,
    })
  }, [spaceId])

  useEffect(() => {
    if (!datasetId) {
      return
    }
    const selectedDataset = datasetOptions.find(
      (item) => item.value === datasetId
    )
    const options = (selectedDataset?.children || []).map((item) => ({
      value: item.value,
      label: item.label,
    }))
    const currentDatasetVersion = form.getValues('datasetVersion')
    const hasCurrentDatasetVersion = options.some(
      (item) => item.value === currentDatasetVersion
    )
    if (!hasCurrentDatasetVersion) {
      form.setValue('datasetVersion', options[0]?.value || '')
    }
  }, [datasetId, datasetOptions, form])

  useEffect(() => {
    const currentModelType = form.getValues('outputModelType')
    const hasModelType = modelTypeOptions.some(
      (item) => item.value === currentModelType
    )
    if (!hasModelType) {
      form.setValue('outputModelType', modelTypeOptions[0]?.value || '')
    }
  }, [modelTypeOptions])

  useEffect(() => {
    const hasMethod = trainingMethodOptions.some(
      (item) => item.value === form.getValues('taskTrainingMethod')
    )
    if (!hasMethod)
      form.setValue('taskTrainingMethod', trainingMethodOptions[0]?.value || '')
    if (trainingType === FineTuningTaskTrainingTypeEnum.PostPretrain) {
      form.setValue('taskTrainingWay', '')
    } else if (
      !trainingWayOptions.some(
        (item) => item.value === form.getValues('taskTrainingWay')
      )
    ) {
      form.setValue('taskTrainingWay', trainingWayOptions[0]?.value || '')
    }
  }, [trainingType, trainingMethodOptions, trainingWayOptions])

  /**
   * 提交任务，支持保存或提交。
   */
  async function submitTask(startTask: boolean) {
    const values = form.getValues()
    const isValid = validateSubmitValues(values, t, message)
    if (!isValid) return

    const payload: FineTuningTaskCreatePayload = {
      startTask,
      spaceId,
      trainingType: values.trainingType as any,
      outputModelName: values.outputModelName,
      outputModelType: Number(values.outputModelType),
      baseModelId: values.baseModelId,
      modelDescription: toOptionalString(values.modelDescription),
      taskName: values.taskName,
      taskTrainingWay:
        values.trainingType !== FineTuningTaskTrainingTypeEnum.PostPretrain
          ? (toOptionalString(values.taskTrainingWay) as any)
          : undefined,
      taskTrainingMethod: values.taskTrainingMethod as any,
      taskDescription: toOptionalString(values.taskDescription),
      datasetId: values.datasetId,
      datasetVersion: values.datasetVersion,
      datasetRate: toOptionalNumber(values.datasetRate),
      paramConfig: buildParamConfig(values) as any,
    }
    try {
      if (isEdit) {
        await updateFineTuningTask({ ...payload, id: taskId })
      } else {
        await addFineTuningTask(payload)
      }
      message({
        variant: 'success',
        description: isEdit
          ? t('common.editSuccess')
          : t('common.createSuccess'),
      })
      navigate({ to: '/space/model-fine-tuning' })
    } catch {
      return
    }
  }

  return (
    <ViewLayout>
      <TableLayout
        title={
          <SubBack
            title={
              isEdit
                ? t('page.modelFineTuning.create.pageTitle.edit')
                : t('page.modelFineTuning.create.pageTitle.create')
            }
            onBack={() => navigate({ to: '/space/model-fine-tuning' })}
            extraRender={
              <>
                <Button
                  variant='outline'
                  disabled={submitting}
                  onClick={() => history.back()}
                >
                  {t('common.cancel')}
                </Button>
                {/* <Button
                  variant='outline'
                  disabled={submitting}
                  onClick={() => submitTask(false)}
                >
                  {submitting && <Spinner></Spinner>}保存任务
                </Button> */}
                <Button disabled={submitting} onClick={() => submitTask(true)}>
                  {submitting && <Spinner></Spinner>}
                  {t('common.submit')}
                </Button>
              </>
            }
          ></SubBack>
        }
      >
        <div className='flex w-full flex-col items-center overflow-y-auto'>
          <ModelFineTuningCreateFormContent
            form={form}
            trainingType={trainingType}
            baseModelOptions={baseModelOptions}
            datasetOptions={datasetOptions}
            trainingMethodOptions={trainingMethodOptions}
            trainingWayOptions={trainingWayOptions}
            onRefreshDataset={fetchDatasetOptions}
            onOpenDataset={() => {
              navigate({ to: '/space/dataset' })
            }}
          ></ModelFineTuningCreateFormContent>
        </div>
      </TableLayout>
    </ViewLayout>
  )
}

export default ModelFineTuningCreatePage
