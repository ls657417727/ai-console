import { useEffect, useMemo, type ChangeEvent } from 'react'
import type { ControllerRenderProps, UseFormReturn } from 'react-hook-form'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  Input,
  Switch,
  Textarea,
  Button,
  Slider,
  SelectItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import { Bot, CircleAlert, Plus, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import hisIcon from '@/assets/imgs/tuning/his.png'
import { cn } from '@/lib/utils'
import SelectComp from '@/components/select/select'
import {
  FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP,
  FineTuningRewardRuleEnum,
  FineTuningTaskTrainingTypeEnum,
  REAL_MODEL_TYPE_OPTIONS_MAP,
  TRAINING_PARAM_TOOLTIP_MAP,
} from '../enums'
import type {
  FineTuningSelectOption,
  FineTuningTaskCreateFormValues,
} from '../type'

const LEARNING_RATE_MIN = 1e-10
const LEARNING_RATE_MAX = 1e-4
const LEARNING_RATE_STEP = 1e-6

const TRAINING_TIMES_STEP = 1
const DATASET_VERSION_VALUE_PREFIX = '__version__'

/**
 * 将表单字符串值转换为滑块数值。
 */
function parseSliderValue(value: string, fallbackValue: number) {
  const parsedValue = Number(value)
  if (Number.isNaN(parsedValue)) return fallbackValue
  return parsedValue
}

/**
 * 统一格式化滑块值，避免出现 0.30000000004 这类长小数。
 */
function formatSliderValue(value: number) {
  const normalized = Number(value.toPrecision(8))
  if (Number.isNaN(normalized)) return String(value)
  return String(normalized)
}

/**
 * 规范化测试占比输入值，仅允许 0~100 之间的数字。
 */
function normalizeDatasetRateInput(rawValue: string): string {
  const trimmedValue = rawValue.trim()
  if (!trimmedValue) return ''
  if (!/^\d{0,3}(\.\d{0,2})?$/.test(trimmedValue)) return ''

  const parsedValue = Number(trimmedValue)
  if (Number.isNaN(parsedValue)) return ''
  if (parsedValue < 0) return '0'
  if (parsedValue > 100) return '100'

  return trimmedValue
}

type ModelFineTuningCreateFormContentProps = {
  form: UseFormReturn<FineTuningTaskCreateFormValues>
  trainingType: FineTuningTaskTrainingTypeEnum
  baseModelOptions: FineTuningSelectOption[]
  datasetOptions: FineTuningSelectOption[]
  trainingMethodOptions: FineTuningSelectOption[]
  trainingWayOptions: FineTuningSelectOption[]
  onRefreshDataset: () => void
  onOpenDataset: () => void
}

type FormFieldRenderProps<
  TFieldName extends keyof FineTuningTaskCreateFormValues,
> = {
  field: ControllerRenderProps<FineTuningTaskCreateFormValues, TFieldName>
}

/**
 * 微调创建页表单内容区域。
 */
export default function ModelFineTuningCreateFormContent({
  form,
  trainingType,
  baseModelOptions,
  datasetOptions,
  trainingMethodOptions,
  trainingWayOptions,
  onRefreshDataset,
  onOpenDataset,
}: ModelFineTuningCreateFormContentProps) {
  const { t } = useTranslation()
  const datasetIdValue = form.watch('datasetId')
  const datasetVersionValue = form.watch('datasetVersion')
  const loraRankValue = form.watch('loraRank')
  const loraAlphaAuto = form.watch('loraAlphaAuto')
  const loraAlphaValue = form.watch('loraAlpha')
  const datasetSelectValue = useMemo(() => {
    if (!datasetIdValue || !datasetVersionValue) return ''
    return `${DATASET_VERSION_VALUE_PREFIX}${datasetIdValue}::${datasetVersionValue}`
  }, [datasetIdValue, datasetVersionValue])
  const trainingParamFieldList = useMemo(
    () =>
      FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP[trainingType] ||
      FINE_TUNING_TASK_CREATE_PARAM_FIELD_MAP[
        FineTuningTaskTrainingTypeEnum.Sft
      ] ||
      [],
    [trainingType]
  )
  const autoLoraAlphaValue = useMemo(() => {
    const parsedRank = Number(loraRankValue)
    if (Number.isNaN(parsedRank)) return ''
    return String(parsedRank * 2)
  }, [loraRankValue])

  function getSelectOptions(fieldKey: string): FineTuningSelectOption[] {
    if (fieldKey === 'rewardRule') {
      return [
        {
          label: t('page.modelFineTuning.create.rewardRule.exact'),
          value: String(FineTuningRewardRuleEnum.CharExact),
        },
        {
          label: t('page.modelFineTuning.create.rewardRule.contains'),
          value: String(FineTuningRewardRuleEnum.CharContains),
        },
        {
          label: t('page.modelFineTuning.create.rewardRule.similarity'),
          value: String(FineTuningRewardRuleEnum.CharSimilarity),
        },
      ]
    }
    if (fieldKey === 'computeType') {
      return [
        { label: 'auto', value: 'auto' },
        { label: 'fp16', value: 'fp16' },
        { label: 'bf16', value: 'bf16' },
        { label: 'pure_bf16', value: 'pure_bf16' },
      ]
    }
    if (fieldKey === 'loraTarget') return [{ label: 'all', value: 'all' }]
    if (fieldKey === 'loraRank') {
      return [
        { label: '4', value: '4' },
        { label: '8', value: '8' },
        { label: '16', value: '16' },
      ]
    }
    if (fieldKey === 'loraAlpha') {
      const options = [
        { label: '8', value: '8' },
        { label: '16', value: '16' },
        { label: '32', value: '32' },
      ]
      if (
        loraAlphaAuto &&
        autoLoraAlphaValue &&
        !options.some((item) => item.value === autoLoraAlphaValue)
      ) {
        options.push({
          label: autoLoraAlphaValue,
          value: autoLoraAlphaValue,
        })
      }
      return options
    }
    if (fieldKey === 'sampleSize') {
      return [
        { label: '256', value: '256' },
        { label: '512', value: '512' },
        { label: '1024', value: '1024' },
      ]
    }
    if (fieldKey === 'perDeviceTrainBatchSize') {
      return [
        { label: '32', value: '32' },
        { label: '64', value: '64' },
        { label: '128', value: '128' },
      ]
    }
    if (fieldKey === 'groupSize') {
      return [
        { label: '2', value: '2' },
        { label: '4', value: '4' },
        { label: '8', value: '8' },
      ]
    }
    if (fieldKey === 'prefLoss') {
      return [
        { label: 'sigmoid', value: 'sigmoid' },
        { label: 'hinge', value: 'hinge' },
        { label: 'ipo', value: 'ipo' },
        { label: 'kto_pair', value: 'kto_pair' },
      ]
    }
    return []
  }

  function getSliderConfig(
    fieldKey: string,
    minLabel?: string,
    maxLabel?: string
  ) {
    const min = Number(minLabel)
    const max = Number(maxLabel)
    const parsedMin = Number.isNaN(min) ? LEARNING_RATE_MIN : min
    const parsedMax = Number.isNaN(max) ? LEARNING_RATE_MAX : max
    const step =
      fieldKey === 'numTrainEpochs' ||
      fieldKey === 'cutoffLen' ||
      fieldKey === 'maskHistory'
        ? TRAINING_TIMES_STEP
        : fieldKey === 'prefBeta' || fieldKey === 'prefFtx'
          ? 0.01
          : LEARNING_RATE_STEP
    return { min: parsedMin, max: parsedMax, step }
  }

  /**
   * 自动关联开启后，保持 LoRA 缩放系数始终为 LoRA 秩的 2 倍。
   */
  useEffect(() => {
    if (!loraAlphaAuto || !autoLoraAlphaValue) return
    if (loraAlphaValue === autoLoraAlphaValue) return
    form.setValue('loraAlpha', autoLoraAlphaValue)
  }, [loraAlphaAuto, autoLoraAlphaValue, loraAlphaValue, form])

  const realModelTypeOptions = useMemo(() => {
    return (REAL_MODEL_TYPE_OPTIONS_MAP[trainingType] || []).map((item) => ({
      ...item,
      label: t(item.label),
    }))
  }, [trainingType, t])

  function renderTrainingParamLabel(config: { key: string; label: string }) {
    const tooltipConfig = TRAINING_PARAM_TOOLTIP_MAP[config.key]
    const label = t(config.label)
    const labelNode = !tooltipConfig ? (
      <FormRequiredLabel>{label}</FormRequiredLabel>
    ) : (
      <FormRequiredLabel>
        <span className='inline-flex items-center gap-1'>
          <span>{label}</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <span className='text-text-secondary inline-flex cursor-help'>
                <CircleAlert className='h-[14px] w-[14px]' />
              </span>
            </TooltipTrigger>
            <TooltipContent className='max-w-[420px] text-xs leading-5'>
              <div>
                <p>{t(tooltipConfig)}</p>
              </div>
            </TooltipContent>
          </Tooltip>
        </span>
      </FormRequiredLabel>
    )
    if (config.key !== 'loraAlpha') return labelNode

    return (
      <div className='flex items-center justify-between'>
        {labelNode}
        <label className='flex items-center gap-2 text-sm'>
          <input
            type='checkbox'
            checked={Boolean(loraAlphaAuto)}
            onChange={(event) => {
              const checked = event.target.checked
              form.setValue('loraAlphaAuto', checked)
              if (checked && autoLoraAlphaValue) {
                form.setValue('loraAlpha', autoLoraAlphaValue)
              }
            }}
          />
          <span>{t('page.modelFineTuning.create.autoLink')}</span>
        </label>
      </div>
    )
  }

  return (
    <div className='border-border bg-background max-w-[800px] overflow-auto rounded-[8px] border p-6'>
      <Form {...form}>
        <div className='mx-auto flex w-full flex-col gap-6'>
          <SectionTitle
            title={t('page.modelFineTuning.create.sections.trainingType')}
            className='m-0! underline decoration-dotted'
          />
          <div className='grid grid-cols-1 gap-3 md:grid-cols-3'>
            {[
              {
                value: FineTuningTaskTrainingTypeEnum.PostPretrain,
                title: t(
                  'page.modelFineTuning.create.trainingType.postPretrain'
                ),
                desc: t(
                  'page.modelFineTuning.create.trainingType.postPretrainDesc'
                ),
              },
              {
                value: FineTuningTaskTrainingTypeEnum.Sft,
                title: t('page.modelFineTuning.create.trainingType.sft'),
                desc: t('page.modelFineTuning.create.trainingType.sftDesc'),
              },
              {
                value: FineTuningTaskTrainingTypeEnum.Rl,
                title: t('page.modelFineTuning.create.trainingType.rl'),
                desc: t('page.modelFineTuning.create.trainingType.rlDesc'),
              },
            ].map((item) => (
              <button
                key={item.value}
                type='button'
                className={cn(
                  'rounded-[6px] border px-4 py-3 text-left',
                  trainingType === item.value
                    ? 'border-primary bg-primary/5'
                    : 'border-border'
                )}
                onClick={() =>
                  form.setValue(
                    'trainingType',
                    item.value as FineTuningTaskTrainingTypeEnum
                  )
                }
              >
                <div className='flex justify-between'>
                  <div>
                    <div className='text-sm font-[500]'>{item.title}</div>
                    <div
                      className='text-text-regular mt-1 line-clamp-2 text-xs'
                      title={item.desc}
                    >
                      {item.desc}
                    </div>
                  </div>
                  <img
                    src={hisIcon}
                    alt=''
                    className='h-[48px] w-[48px] shrink-0'
                  ></img>
                </div>
              </button>
            ))}
          </div>
          <SectionTitle
            title={t('page.modelFineTuning.create.sections.basicInfo')}
            className='m-0! underline decoration-dotted'
          />
          <FormField
            control={form.control}
            name='outputModelName'
            render={({ field }: FormFieldRenderProps<'outputModelName'>) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('page.modelFineTuning.create.labels.outputModelName')}
                </FormRequiredLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder={t(
                      'page.modelFineTuning.create.placeholder.outputModelName'
                    )}
                  ></Input>
                </FormControl>
                <FormMessage></FormMessage>
                <p className='text-[#999]'>
                  {t('page.modelFineTuning.create.hints.outputModelName')}
                </p>
              </FormItem>
            )}
          ></FormField>
          <FormField
            control={form.control}
            name='outputModelType'
            render={({ field }: FormFieldRenderProps<'outputModelType'>) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('page.modelFineTuning.create.labels.outputModelType')}
                </FormRequiredLabel>
                <FormControl>
                  <div className='grid grid-cols-2 gap-2'>
                    {realModelTypeOptions.map((item) => {
                      const selected = field.value === item.value
                      return (
                        <button
                          key={item.value}
                          type='button'
                          className={cn(
                            'flex items-center gap-2 rounded-[8px] border px-[16px] py-[16px] text-left text-sm',
                            selected
                              ? 'text-primary border-[#165DFF] bg-[#F5F7FE]'
                              : 'border-border text-text-primary hover:border-primary/40'
                          )}
                          onClick={() => field.onChange(item.value)}
                        >
                          <img
                            src={hisIcon}
                            alt=''
                            className='h-[24px] w-[24px] shrink-0'
                          ></img>
                          <span className='truncate'>{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </FormControl>
                <FormMessage></FormMessage>
              </FormItem>
            )}
          ></FormField>
          <FormField
            control={form.control}
            name='baseModelId'
            render={({ field }: FormFieldRenderProps<'baseModelId'>) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('page.modelFineTuning.create.labels.baseModelId')}
                </FormRequiredLabel>
                <FormControl>
                  <SelectComp
                    value={field.value}
                    options={baseModelOptions}
                    placeholder={t(
                      'page.modelFineTuning.create.placeholder.baseModelId'
                    )}
                    onValueChange={field.onChange}
                  ></SelectComp>
                </FormControl>
                <FormMessage></FormMessage>
                <span className='flex w-fit items-center rounded-[4px] bg-[#FFF7E8] px-[8px] py-[4px] text-[#FF7D00]'>
                  <CircleAlert className='mr-[5px] h-[13px] w-[13px] text-[#FF7D00]' />
                  {t(
                    'page.modelFineTuning.create.hints.baseModelIndependentDeploy'
                  )}
                </span>
              </FormItem>
            )}
          ></FormField>

          <FormField
            control={form.control}
            name='modelDescription'
            render={({ field }: FormFieldRenderProps<'modelDescription'>) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('page.modelFineTuning.create.labels.modelDescription')}
                </FormRequiredLabel>
                <FormControl>
                  <Textarea
                    rows={4}
                    {...field}
                    placeholder={t(
                      'page.modelFineTuning.create.placeholder.modelDescription'
                    )}
                  ></Textarea>
                </FormControl>
                <FormMessage></FormMessage>
              </FormItem>
            )}
          ></FormField>
          <SectionTitle
            title={t('page.modelFineTuning.create.sections.taskInfo')}
            className='m-0! underline decoration-dotted'
          />

          <FormField
            control={form.control}
            name='taskName'
            render={({ field }: FormFieldRenderProps<'taskName'>) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('page.modelFineTuning.create.labels.taskName')}
                </FormRequiredLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder={t(
                      'page.modelFineTuning.create.placeholder.taskName'
                    )}
                  ></Input>
                </FormControl>
                <FormMessage></FormMessage>
              </FormItem>
            )}
          ></FormField>
          <FormField
            control={form.control}
            name='taskTrainingMethod'
            render={({ field }: FormFieldRenderProps<'taskTrainingMethod'>) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('page.modelFineTuning.create.labels.taskTrainingMethod')}
                </FormRequiredLabel>
                <FormControl>
                  <SelectComp
                    value={field.value}
                    options={trainingMethodOptions}
                    placeholder={t(
                      'page.modelFineTuning.create.placeholder.taskTrainingMethod'
                    )}
                    onValueChange={field.onChange}
                  ></SelectComp>
                </FormControl>
                <FormMessage></FormMessage>
              </FormItem>
            )}
          ></FormField>
          {trainingType !== FineTuningTaskTrainingTypeEnum.PostPretrain && (
            <FormField
              control={form.control}
              name='taskTrainingWay'
              render={({ field }: FormFieldRenderProps<'taskTrainingWay'>) => (
                <FormItem>
                  <FormRequiredLabel>
                    {t('page.modelFineTuning.create.labels.taskTrainingWay')}
                  </FormRequiredLabel>
                  <FormControl>
                    <SelectComp
                      value={field.value}
                      options={trainingWayOptions}
                      placeholder={t(
                        'page.modelFineTuning.create.placeholder.taskTrainingWay'
                      )}
                      onValueChange={field.onChange}
                    ></SelectComp>
                  </FormControl>
                  <FormMessage></FormMessage>
                </FormItem>
              )}
            ></FormField>
          )}
          <FormField
            control={form.control}
            name='taskDescription'
            render={({ field }: FormFieldRenderProps<'taskDescription'>) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('page.modelFineTuning.create.labels.taskDescription')}
                </FormRequiredLabel>
                <FormControl>
                  <Textarea
                    rows={4}
                    {...field}
                    placeholder={t(
                      'page.modelFineTuning.create.placeholder.taskDescription'
                    )}
                  ></Textarea>
                </FormControl>
                <FormMessage></FormMessage>
              </FormItem>
            )}
          ></FormField>
          <SectionTitle
            title={t('page.modelFineTuning.create.sections.datasetConfig')}
            className='m-0! underline decoration-dotted'
          />
          <div className='grid-cols-1 gap-4 md:grid-cols-2'>
            <FormField
              control={form.control}
              name='datasetId'
              render={({ field }: FormFieldRenderProps<'datasetId'>) => (
                <FormItem className='w-[50%]'>
                  <div className='flex items-center justify-between'>
                    <FormRequiredLabel>
                      {t('page.modelFineTuning.create.labels.datasetId')}
                    </FormRequiredLabel>
                    <div className='flex items-center'>
                      <Button
                        type='button'
                        variant='outline'
                        size='icon'
                        onClick={onRefreshDataset}
                        className='mr-[10px]'
                      >
                        <RefreshCw size={14}></RefreshCw>
                      </Button>
                      <Button
                        type='button'
                        variant='outline'
                        onClick={onOpenDataset}
                        className='border-dashed'
                      >
                        <Plus size={14}></Plus>
                        {t('page.modelFineTuning.create.actions.createDataset')}
                      </Button>
                    </div>
                  </div>

                  <FormControl>
                    <div className='flex items-center gap-2'>
                      <div className='flex-1'>
                        <SelectComp
                          value={datasetSelectValue}
                          placeholder={t(
                            'page.modelFineTuning.create.placeholder.datasetId'
                          )}
                          onValueChange={(value: string) => {
                            if (
                              !value.startsWith(DATASET_VERSION_VALUE_PREFIX)
                            ) {
                              return
                            }
                            const payload = value.slice(
                              DATASET_VERSION_VALUE_PREFIX.length
                            )
                            const separatorIndex = payload.indexOf('::')
                            if (separatorIndex < 0) return

                            const selectedDatasetId = payload.slice(
                              0,
                              separatorIndex
                            )
                            const selectedDatasetVersion = payload.slice(
                              separatorIndex + 2
                            )
                            if (!selectedDatasetId || !selectedDatasetVersion) {
                              return
                            }
                            field.onChange(selectedDatasetId)
                            form.setValue(
                              'datasetVersion',
                              selectedDatasetVersion
                            )
                          }}
                        >
                          {datasetOptions.flatMap((datasetItem) => [
                            <SelectItem
                              key={datasetItem.value}
                              value={datasetItem.value}
                              disabled
                            >
                              {datasetItem.label}
                            </SelectItem>,
                            ...(datasetItem.children || []).map(
                              (versionItem) => (
                                <SelectItem
                                  key={`${datasetItem.value}-${versionItem.value}`}
                                  value={`${DATASET_VERSION_VALUE_PREFIX}${datasetItem.value}::${versionItem.value}`}
                                >
                                  <span className='text-text-secondary pl-5'>
                                    └ {datasetItem.label} {versionItem.label}
                                  </span>
                                </SelectItem>
                              )
                            ),
                          ])}
                        </SelectComp>
                      </div>
                    </div>
                  </FormControl>
                  <FormMessage></FormMessage>
                </FormItem>
              )}
            ></FormField>
            <FormField
              control={form.control}
              name='datasetRate'
              render={({ field }: FormFieldRenderProps<'datasetRate'>) => (
                <FormItem>
                  <FormRequiredLabel>
                    {t('page.modelFineTuning.create.labels.datasetRate')}
                  </FormRequiredLabel>
                  <FormControl>
                    <div className='flex w-[170px] items-center'>
                      <Input
                        className=''
                        type='number'
                        min={0}
                        max={100}
                        step={0.01}
                        value={field.value}
                        onChange={(event: ChangeEvent<HTMLInputElement>) => {
                          field.onChange(
                            normalizeDatasetRateInput(event.target.value)
                          )
                        }}
                        placeholder={t(
                          'page.modelFineTuning.create.placeholder.datasetRate'
                        )}
                      ></Input>
                      <p className='ml-[10px] text-[16px]'>%</p>
                    </div>
                  </FormControl>

                  <FormMessage></FormMessage>
                </FormItem>
              )}
            ></FormField>
          </div>

          <SectionTitle
            title={t('page.modelFineTuning.create.sections.paramConfig')}
            className='m-0! underline decoration-dotted'
          />
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            {trainingParamFieldList.map((config) => (
              <FormField
                key={config.key}
                control={form.control}
                name={config.key as keyof FineTuningTaskCreateFormValues}
                render={({
                  field,
                }: {
                  field: ControllerRenderProps<
                    FineTuningTaskCreateFormValues,
                    keyof FineTuningTaskCreateFormValues
                  >
                }) => {
                  const fieldValue =
                    typeof field.value === 'string'
                      ? field.value
                      : String(field.value ?? '')
                  const placeholderPrefix =
                    config.control === 'select'
                      ? t(
                          'page.modelFineTuning.create.placeholderPrefix.select'
                        )
                      : t('page.modelFineTuning.create.placeholderPrefix.input')

                  if (
                    config.key === 'enableGalore' ||
                    config.key === 'enableBadam'
                  ) {
                    return (
                      <FormItem>
                        {renderTrainingParamLabel(config)}
                        <FormControl>
                          <div>
                            <Switch
                              checked={Boolean(field.value)}
                              onCheckedChange={(v: boolean) =>
                                field.onChange(Boolean(v))
                              }
                            ></Switch>
                          </div>
                        </FormControl>
                      </FormItem>
                    )
                  }

                  if (config.control === 'slider') {
                    const sliderConfig = getSliderConfig(
                      config.key,
                      config.minLabel,
                      config.maxLabel
                    )
                    return (
                      <FormItem>
                        {renderTrainingParamLabel(config)}
                        <FormControl>
                          <div className='w-100% flex items-center gap-2'>
                            <div className='flex-1'>
                              <div className='text-text-secondary mb-1 flex items-center justify-between text-xs'>
                                <span>{sliderConfig.min}</span>
                                <span>{sliderConfig.max}</span>
                              </div>
                              <Slider
                                min={sliderConfig.min}
                                max={sliderConfig.max}
                                step={sliderConfig.step}
                                value={[
                                  parseSliderValue(
                                    fieldValue,
                                    sliderConfig.min
                                  ),
                                ]}
                                onValueChange={(values: number[]) => {
                                  field.onChange(
                                    formatSliderValue(
                                      values[0] ?? sliderConfig.min
                                    )
                                  )
                                }}
                                className='flex-1 shrink-0'
                              ></Slider>
                            </div>
                            <div className='w-[120px]'>
                              <Input
                                type='number'
                                value={fieldValue}
                                onChange={field.onChange}
                                placeholder={`${placeholderPrefix}${t(config.label)}`}
                              ></Input>
                            </div>
                          </div>
                        </FormControl>
                        <FormMessage></FormMessage>
                      </FormItem>
                    )
                  }

                  if (config.control === 'select') {
                    return (
                      <FormItem>
                        {renderTrainingParamLabel(config)}
                        <FormControl>
                          <SelectComp
                            value={fieldValue}
                            options={getSelectOptions(config.key)}
                            disabled={
                              config.key === 'loraAlpha' &&
                              Boolean(loraAlphaAuto)
                            }
                            placeholder={`${placeholderPrefix}${t(config.label)}`}
                            onValueChange={field.onChange}
                          ></SelectComp>
                        </FormControl>
                        <FormMessage></FormMessage>
                      </FormItem>
                    )
                  }

                  return (
                    <FormItem>
                      {renderTrainingParamLabel(config)}
                      <FormControl>
                        <Input
                          value={fieldValue}
                          onChange={field.onChange}
                          placeholder={`${placeholderPrefix}${t(config.label)}`}
                        ></Input>
                      </FormControl>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )
                }}
              ></FormField>
            ))}
          </div>
        </div>
      </Form>
    </div>
  )
}
