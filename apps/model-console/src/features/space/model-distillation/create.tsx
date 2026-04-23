import { useEffect, useRef, useState } from 'react'
import z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  datasetPageGet,
  distillationTaskAddPost,
  distillationTaskDetailGet,
  distillationTaskUpdatePost,
  modelPageGeneralGet,
} from '@/servers'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  Input,
  Spinner,
  Textarea,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import { Plus, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import AutoValidPng from '@/assets/imgs/my-model/upload-step.png'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SelectComp from '@/components/select/select'
import SubBack from '@/components/sub-back'
import { TableLayout } from '@/components/table/table-layout'
import DistillationParamSlider from './components/distillation-param-slider'
import { useDict } from '@/hooks/use-dict'
import QuestionTips from '@/components/common/question-tips'
import { useConfirm } from '@/hooks/use-confirm'
import { ViewLayout } from '@/components/layout/view-layout'
import { loraAlphaOptions, loraRankOptions, loraTargetModuleOptions, precisionOptions, teacherValidationLabelMap } from './components/constants'
import DistillationParameterConfig from './components/distillation-parameter-config'
import {
  appendOptionIfMissing,
  buildPrecisionConfig,
  formatParamSizeText,
  getConfigNumber,
  getConfigString,
  getPrecisionValue,
  getValidParamSize,
} from './utils'

type DatasetOption = {
  label: string
  value: string
  version: string
}

type ModelOption = {
  label: string
  value: string
  paramSize?: number
}

type DistillationCreateFormValues = {
  taskName: string
  taskDescription: string
  modelName: string
  datasetId: string
  datasetVersion: string
  teacherModelId: string
  teacherModelValid: string
  studentModelId: string
  strategyType: string
  temperatureCoefficient: number
  learningRate: number
  trainEpochs: number
  maxSequenceLength: number
  precision: string
  loraTargetModules: string
  loraRank: string
  loraDropout: number
  loraAlpha: string
}



const defaultValues: DistillationCreateFormValues = {
  taskName: '',
  taskDescription: '',
  modelName: '',
  datasetId: '',
  datasetVersion: '',
  teacherModelId: '',
  teacherModelValid: '1',
  studentModelId: '',
  strategyType: '1',
  temperatureCoefficient: 3,
  learningRate: 0.0001,
  trainEpochs: 1,
  maxSequenceLength: 2048,
  precision: 'auto',
  loraTargetModules: 'all',
  loraRank: '8',
  loraDropout: 0.05,
  loraAlpha: '16',
}
export default function ModelDistillationCreatePage() {
  const { taskId } = useSearch({
    from: '/_authenticated/space/model-distillation/create',
  })
  const { confirm } = useConfirm()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const { message } = useToast()
  const spaceId = activeSpace?.id ?? ''
  const isEdit = Boolean(taskId)
  const [loading, setLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [isLoraAlphaAutoLinked, setIsLoraAlphaAutoLinked] = useState(true)
  const [datasetOptions, setDatasetOptions] = useState<DatasetOption[]>([])
  const [teacherModelOptions, setTeacherModelOptions] = useState<ModelOption[]>(
    []
  )
  const [studentModelOptions, setStudentModelOptions] = useState<ModelOption[]>(
    []
  )
  const detailDatasetOptionRef = useRef<DatasetOption>(null)
  const detailTeacherModelOptionRef = useRef<ModelOption>(null)
  const detailStudentModelOptionRef = useRef<ModelOption>(null)
  const { data: strategyTypeOptions } = useDict('distillation_task_strategy_type')
  // const strategyTypeOptions = [
  //   {
  //     label: t('page.modelDistillation.form.strategyOptions.logit'),
  //     value: '1',
  //   },
  //   {
  //     label: t('page.modelDistillation.form.strategyOptions.feature'),
  //     value: '2',
  //   },
  //   {
  //     label: t('page.modelDistillation.form.strategyOptions.blackBox'),
  //     value: '3',
  //   },
  // ]

  const formSchema = z.object({
    taskName: z
      .string()
      .min(1, t('page.modelDistillation.form.validation.taskNameRequired'))
      .max(50, t('page.modelDistillation.form.validation.taskNameMaxLength'))
      .regex(
        /^(?![_\-\s])[\u4E00-\u9FFFa-zA-Z0-9_.\-\s]+$/,
        t('page.modelDistillation.form.validation.taskNameInvalid')
      ),
    taskDescription: z
      .string()
      .min(
        1,
        t('page.modelDistillation.form.validation.taskDescriptionRequired')
      )
      .max(
        300,
        t('page.modelDistillation.form.validation.taskDescriptionMaxLength')
      ),
    modelName: z
      .string()
      .min(1, t('page.modelDistillation.form.validation.modelNameRequired'))
      .max(50, t('page.modelDistillation.form.validation.modelNameMaxLength'))
      .regex(
        /^[A-Za-z0-9_-]+$/,
        t('page.modelDistillation.form.validation.modelNameInvalid')
      ),
    datasetId: z
      .string()
      .min(1, t('page.modelDistillation.form.validation.datasetRequired')),
    datasetVersion: z.string(),
    teacherModelId: z
      .string()
      .min(1, t('page.modelDistillation.form.validation.teacherModelRequired')),
    teacherModelValid: z.string().min(1),
    studentModelId: z
      .string()
      .min(1, t('page.modelDistillation.form.validation.studentModelRequired')),
    strategyType: z.string().min(1),
    temperatureCoefficient: z.number(),
    learningRate: z.number().min(0.0000000001).max(0.0001),
    trainEpochs: z.number().min(1).max(50),
    maxSequenceLength: z.number().min(256).max(8192),
    precision: z.string().min(1),
    loraTargetModules: z.string().min(1),
    loraRank: z.string().min(1),
    loraDropout: z.number().min(0.01).max(0.5),
    loraAlpha: z.string().min(1),
  })

  const form = useForm<DistillationCreateFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  })

  const teacherModelValid = form.watch('teacherModelValid')
  const strategyType = form.watch('strategyType')
  const studentModelId = form.watch('studentModelId')
  const loraRank = form.watch('loraRank')
  const isFormDirty = form.formState.isDirty
  const pageTitle = isEdit
    ? t('page.modelDistillation.editTitle')
    : t('page.modelDistillation.createTitle')

  const teacherValidationLabel =
    teacherValidationLabelMap[teacherModelValid] ||
    t('page.modelDistillation.form.teacherValidationAutoTitle')
  const shouldShowTemperatureCoefficient = strategyType == '1'
  const currentStudentModelLabel =
    studentModelOptions.find((item) => item.value === studentModelId)?.label ||
    detailStudentModelOptionRef.current?.label ||
    ''
  const strategyTipsContent = (
    <div className='max-w-[320px] space-y-3 text-sm leading-6'>
      <div className='mt-2 text-base font-medium'>
        {t('page.modelDistillation.form.strategyTips.title')}
      </div>
      <div>
        <div className='font-medium'>
          • {t('page.modelDistillation.form.strategyTips.logitTitle')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.logitDescription')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.logitScene')}
        </div>
      </div>
      <div>
        <div className='font-medium'>
          • {t('page.modelDistillation.form.strategyTips.featureTitle')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.featureDescription')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.featureScene')}
        </div>
      </div>
      <div>
        <div className='font-medium'>
          • {t('page.modelDistillation.form.strategyTips.blackBoxTitle')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.blackBoxDescription')}
        </div>
        <div className='text-text-regular'>
          {t('page.modelDistillation.form.strategyTips.blackBoxScene')}
        </div>
      </div>
    </div>
  )

  useEffect(() => {

    const initData = async () => {
      if (!spaceId) {
        return
      }
      if (taskId) {
        await getTaskDetail()
      }
      getDatasetOptions()
      getTeacherModelOptions()
      getStudentModelOptions()
    }
    initData()
  }, [taskId, spaceId])

  useEffect(() => {
    if (!form.getValues('teacherModelValid')) {
      form.setValue('teacherModelValid', '1')
    }
  }, [form])

  useEffect(() => {
    if (!isLoraAlphaAutoLinked) {
      return
    }

    const nextLoraAlpha = String(Number(loraRank || 0) * 2)

    if (
      Number.isFinite(Number(loraRank || 0)) &&
      nextLoraAlpha &&
      form.getValues('loraAlpha') !== nextLoraAlpha
    ) {
      form.setValue('loraAlpha', nextLoraAlpha)
    }
  }, [form, isLoraAlphaAutoLinked, loraRank])

  const getDatasetOptions = async (keyword = '') => {
    const { error, data } = await datasetPageGet({
      spaceId,
      datasetType: '1', //文本
      current: 1,
      size: 30,
      datasetName: keyword || undefined,
    })

    if (!error) {
      const nextOptions = (data?.content || []).map((item) => ({
        label: item.name || '',
        value: item.id || '',
        version: item.latestVersion || '',
      }))
      setDatasetOptions(
        appendOptionIfMissing(nextOptions, detailDatasetOptionRef.current)
      )
    }
  }

  const getModelOptions = async (
    keyword = '',
    currentOption: ModelOption | undefined | null,
    setOptions: (options: ModelOption[]) => void
  ) => {
    const { error, data } = await modelPageGeneralGet({
      spaceId,
      status: '2',
      name: keyword || undefined,
      current: 1,
      size: 30,
    })

    if (!error) {
      const nextOptions = (data?.content || []).map((item) => ({
        label: item.name || '',
        value: item.id || '',
        paramSize: getValidParamSize(item.customConfig?.paramSize),
      }))
      setOptions(appendOptionIfMissing(nextOptions, currentOption))
    }
  }

  const getTeacherModelOptions = async (keyword = '') => {
    getModelOptions(
      keyword,
      detailTeacherModelOptionRef.current,
      setTeacherModelOptions
    )
  }

  const getStudentModelOptions = async (keyword = '') => {
    getModelOptions(
      keyword,
      detailStudentModelOptionRef.current,
      setStudentModelOptions
    )
  }

  const getTaskDetail = async () => {
    setLoading(true)

    const { error, data } = await distillationTaskDetailGet({
      id: taskId as string,
    })

    setLoading(false)
    if (error || !data) {
      return
    }
    const paramConfig = (data.paramConfig || {}) as Record<string, unknown>

    const nextDetailDatasetOption = {
      label: data.datasetName || '',
      value: data.datasetId || '',
      version: data.datasetVersion || '',
    }
    const nextDetailTeacherModelOption = {
      label: data.teacherModelName || '',
      value: data.teacherModelId || '',
    }
    const nextDetailStudentModelOption = {
      label: data.studentModelName || '',
      value: data.studentModelId || '',
    }

    detailDatasetOptionRef.current = nextDetailDatasetOption
    detailTeacherModelOptionRef.current = nextDetailTeacherModelOption
    detailStudentModelOptionRef.current = nextDetailStudentModelOption
    setDatasetOptions((previous) =>
      appendOptionIfMissing(previous, nextDetailDatasetOption)
    )
    setTeacherModelOptions((previous) =>
      appendOptionIfMissing(previous, nextDetailTeacherModelOption)
    )
    setStudentModelOptions((previous) => {
      return appendOptionIfMissing(previous, nextDetailStudentModelOption)
    }
    )
    const nextLoraRank = getConfigString(
      paramConfig,
      'lora_rank',
      getConfigString(paramConfig, 'loraRank', '8')
    )
    const nextLoraAlpha = getConfigString(
      paramConfig,
      'lora_alpha',
      getConfigString(paramConfig, 'loraAlpha', '16')
    )

    setTimeout(() => {
      form.reset({
        ...defaultValues,
        taskName: data.taskName || '',
        taskDescription: data.taskDescription || '',
        modelName: data.modelName || '',
        datasetId: data.datasetId || '',
        datasetVersion: data.datasetVersion || '',
        teacherModelId: data.teacherModelId || '',
        teacherModelValid:
          data.teacherModelValid !== undefined && data.teacherModelValid !== null
            ? String(data.teacherModelValid)
            : '1',
        studentModelId: data.studentModelId || '',
        strategyType:
          data.strategyType !== undefined && data.strategyType !== null
            ? String(data.strategyType)
            : '1',
        temperatureCoefficient: Number(data.temperatureCoefficient || 3),
        learningRate: getConfigNumber(
          paramConfig,
          'learning_rate',
          getConfigNumber(paramConfig, 'learningRate', 0.0001)
        ),
        trainEpochs: getConfigNumber(
          paramConfig,
          'num_train_epochs',
          getConfigNumber(paramConfig, 'trainEpochs', 1)
        ),
        maxSequenceLength: getConfigNumber(
          paramConfig,
          'cutoff_len',
          getConfigNumber(paramConfig, 'maxSequenceLength', 2048)
        ),
        precision: getPrecisionValue(paramConfig),
        loraTargetModules: getConfigString(
          paramConfig,
          'lora_target',
          getConfigString(paramConfig, 'loraTargetModules', 'all')
        ),
        loraRank: nextLoraRank,
        loraDropout: getConfigNumber(
          paramConfig,
          'lora_dropout',
          getConfigNumber(paramConfig, 'loraDropout', 0.05)
        ),
        loraAlpha: nextLoraAlpha,
      })
    }, 100);

    setIsLoraAlphaAutoLinked(
      nextLoraAlpha === String(Number(nextLoraRank) * 2)
    )
  }

  const navigateBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      window.history.back()
      return
    }

    navigate({
      to: '/space/model-distillation',
      replace: true,
    })
  }

  const handleBack = () => {
    if (!isFormDirty) {
      navigateBack()
      return
    }

    confirm({
      title: t('common.tip'),
      desc: t('page.modelDistillation.form.confirm.leaveWithoutSave'),
      onOk: navigateBack,
    })
  }

  const handleCreateDataset = () => {
    navigate({
      to: '/space/dataset/create',
    })
  }

  const handleDatasetChange = (datasetId: string) => {
    const targetDataset = datasetOptions.find(
      (item) => item.value === datasetId
    )

    form.setValue('datasetId', datasetId)
    form.setValue('datasetVersion', targetDataset?.version || '')
  }

  const submitTask = async (
    values: DistillationCreateFormValues,
    startTask: boolean
  ) => {
    const currentDataset = datasetOptions.find(
      (item) => item.value === values.datasetId
    )
    const payload = {
      startTask,
      spaceId,
      modelName: values.modelName,
      taskName: values.taskName,
      taskDescription: values.taskDescription,
      datasetId: values.datasetId,
      datasetVersion: currentDataset?.version || values.datasetVersion,
      teacherModelId: values.teacherModelId,
      teacherModelValid: Number(values.teacherModelValid),
      studentModelId: values.studentModelId,
      strategyType: Number(values.strategyType),
      temperatureCoefficient: Number(values.temperatureCoefficient),
      paramConfig: {
        learning_rate: values.learningRate,
        num_train_epochs: values.trainEpochs,
        cutoff_len: values.maxSequenceLength,
        lora_target: values.loraTargetModules,
        lora_rank: Number(values.loraRank),
        lora_dropout: values.loraDropout,
        lora_alpha: Number(values.loraAlpha),
        ...buildPrecisionConfig(values.precision),
      },
    }
    const executeSubmit = async () => {
      if (startTask) {
        setSubmitLoading(true)
      } else {
        setSaveLoading(true)
      }

      const { error, data } = isEdit
        ? await distillationTaskUpdatePost({
          ...payload,
          id: taskId as string,
        } as any)
        : await distillationTaskAddPost(payload as any)

      if (startTask) {
        setSubmitLoading(false)
      } else {
        setSaveLoading(false)
      }

      if (error) {
        return
      }
      message({
        variant: 'success',
        description: startTask
          ? t('page.modelDistillation.form.confirm.submitSuccess')
          : t('common.saveSuccess'),
      })
      navigateBack()
    }

    const currentTeacherModel =
      teacherModelOptions.find((item) => item.value === values.teacherModelId) ||
      detailTeacherModelOptionRef.current
    const currentStudentModel =
      studentModelOptions.find((item) => item.value === values.studentModelId) ||
      detailStudentModelOptionRef.current
    const teacherModelParamSize = getValidParamSize(
      currentTeacherModel?.paramSize
    )
    const studentModelParamSize = getValidParamSize(
      currentStudentModel?.paramSize
    )

    if (
      startTask &&
      teacherModelParamSize &&
      studentModelParamSize &&
      studentModelParamSize >= teacherModelParamSize
    ) {
      confirm({
        title: t('page.modelDistillation.form.modelScaleConfirm.title'),
        desc: (
          <div className='space-y-5 text-[16px] leading-8 text-text-regular'>
            <div className='space-y-1'>
              <div>
                <span className='font-medium text-text-primary'>
                  {t(
                    'page.modelDistillation.form.modelScaleConfirm.teacherModel'
                  )}
                </span>
                <span>
                  {currentTeacherModel?.label || '-'}（
                  {formatParamSizeText(teacherModelParamSize)}）
                </span>
              </div>
              <div>
                <span className='font-medium text-text-primary'>
                  {t(
                    'page.modelDistillation.form.modelScaleConfirm.studentModel'
                  )}
                </span>
                <span>
                  {currentStudentModel?.label || '-'}（
                  {formatParamSizeText(studentModelParamSize)}）
                </span>
              </div>
            </div>
            <div>
              {t('page.modelDistillation.form.modelScaleConfirm.description')}
            </div>
            <ul className='list-disc space-y-1 pl-6'>
              <li>
                {t(
                  'page.modelDistillation.form.modelScaleConfirm.warningEqualOrLarger'
                )}
              </li>
              <li>
                {t(
                  'page.modelDistillation.form.modelScaleConfirm.warningSuggestion'
                )}
              </li>
            </ul>
            <div>{t('page.modelDistillation.form.modelScaleConfirm.continue')}</div>
          </div>
        ),
        cancelBtnText: t(
          'page.modelDistillation.form.modelScaleConfirm.cancelBtnText'
        ),
        confirmText: t(
          'page.modelDistillation.form.modelScaleConfirm.confirmText'
        ),
        onOk: executeSubmit,
      })
      return
    }

    await executeSubmit()
  }

  const handleSaveTask = form.handleSubmit(async (values) => {
    await submitTask(values, false)
  })

  const handleSubmitTask = form.handleSubmit(async (values) => {
    confirm({
      title: t('common.tip'),
      desc: t('page.modelDistillation.form.confirm.submitTask'),
      onOk: async () => {
        await submitTask(values, true)
      },
    })
  })

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }

  return (
    <ViewLayout
      scrollable={false}
      // loading={loading}
      header={
        <SubBack
          className='mb-4'
          onBack={handleBack}
          finalBackPath='/space/model-distillation'
          title={pageTitle}
          showBottomBorder={false}
          extraRender={
            <>
              <Button variant='outline' onClick={handleBack}>
                {t('common.cancel')}
              </Button>
              <Button
                variant='outline'
                disabled={saveLoading || submitLoading}
                onClick={handleSaveTask}
              >
                {saveLoading && <Spinner></Spinner>}
                {t('page.modelDistillation.form.actions.saveTask')}
              </Button>
              <Button
                disabled={saveLoading || submitLoading}
                onClick={handleSubmitTask}
              >
                {submitLoading && <Spinner></Spinner>}
                {t('common.submit')}
              </Button>
            </>
          }
        ></SubBack>
      }
    >
      <div className='flex min-h-0 flex-1 flex-col overflow-auto rounded-[8px] border p-8 py-6'>
        <div className='bg-background flex-1'>
          <Form {...form}>
            <form
              className='mx-auto max-w-[880px]'
              onSubmit={(event) => {
                event.preventDefault()
                handleSubmitTask()
              }}
            >
              <SectionTitle>
                {t('page.modelDistillation.form.sections.basicInfo')}
              </SectionTitle>

              <div className='space-y-6'>
                <FormField
                  control={form.control}
                  name='taskName'
                  render={({ field }) => (
                    <FormItem>
                      <FormRequiredLabel>
                        {t('page.modelDistillation.fields.taskName')}
                      </FormRequiredLabel>
                      <FormControl>
                        <Input
                          maxLength={50}
                          showCount
                          placeholder={t(
                            'page.modelDistillation.form.placeholders.taskName'
                          )}
                          {...field}
                        />
                      </FormControl>
                      <div className='text-text-regular text-sm'>
                        {t('page.modelDistillation.form.helpers.taskName')}
                      </div>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )}
                ></FormField>

                <FormField
                  control={form.control}
                  name='taskDescription'
                  render={({ field }) => (
                    <FormItem>
                      <FormRequiredLabel>
                        {t(
                          'page.modelDistillation.form.fields.taskDescription'
                        )}
                      </FormRequiredLabel>
                      <FormControl>
                        <Textarea
                          rows={5}
                          maxLength={300}
                          showCount
                          className='resize-none'
                          placeholder={t(
                            'page.modelDistillation.form.placeholders.taskDescription'
                          )}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )}
                ></FormField>
              </div>

              <SectionTitle className='mt-2'>
                {t('page.modelDistillation.form.sections.distillationConfig')}
              </SectionTitle>

              <div className='flex md:w-1/2 sm:w-full flex-col'>
                <FormField
                  control={form.control}
                  name='datasetId'
                  render={({ field }) => (
                    <FormItem className='md:col-span-2'>
                      <div className='mb-2 flex items-center justify-between gap-4'>
                        <FormRequiredLabel>
                          <span className=''>
                            {t('page.modelDistillation.form.fields.dataset')}
                          </span>
                        </FormRequiredLabel>
                        <div className='flex items-center gap-2'>
                          <Button
                            variant='outline'
                            type='button'
                            className='bg-layout p-2! px-[10px]!'
                            onClick={() => {
                              getDatasetOptions()
                            }}
                          >
                            <RefreshCw className='size-4'></RefreshCw>
                          </Button>
                          <Button
                            variant='outline'
                            type='button'
                            className='border-dashed px-6! py-[6px]!'
                            onClick={handleCreateDataset}
                          >
                            <Plus size={14}></Plus>
                            {t(
                              'page.modelDistillation.form.actions.createDataset'
                            )}
                          </Button>
                        </div>
                      </div>
                      <div className='flex flex-wrap items-center gap-2'>
                        <div className='min-w-[150px] flex-1'>
                          <FormControl>

                            <SelectComp
                              showSearch
                              value={field.value || undefined}
                              options={datasetOptions}
                              placeholder={
                                t('common.pleaseSelect') +
                                t('page.modelDistillation.form.fields.dataset')
                              }
                              inputPlaceholder={t('common.pleaseInput')}
                              onInputChange={(event) => {
                                getDatasetOptions(event.target.value)
                              }}
                              onValueChange={(value) => {
                                field.onChange(value)
                                handleDatasetChange(value)
                              }}
                            ></SelectComp>
                          </FormControl>
                        </div>
                      </div>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )}
                ></FormField>

                <FormField
                  control={form.control}
                  name='teacherModelId'
                  render={({ field }) => (
                    <FormItem>
                      <FormRequiredLabel>
                        {t('page.modelDistillation.fields.teacherModel')}
                      </FormRequiredLabel>
                      <FormControl>
                        <SelectComp
                          showSearch
                          value={field.value || undefined}
                          options={teacherModelOptions}
                          placeholder={
                            t('common.pleaseSelect') +
                            t('page.modelDistillation.fields.teacherModel')
                          }
                          inputPlaceholder={t('common.pleaseInput')}
                          onInputChange={(event) => {
                            getTeacherModelOptions(event.target.value)
                          }}
                          onValueChange={field.onChange}
                        ></SelectComp>
                      </FormControl>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )}
                ></FormField>

                <FormField
                  control={form.control}
                  name='studentModelId'
                  render={({ field }) => (
                    <FormItem>
                      <FormRequiredLabel>
                        {t('page.modelDistillation.fields.studentModel')}
                      </FormRequiredLabel>
                      <FormControl>
                        <SelectComp
                          showSearch
                          value={field.value || undefined}
                          options={studentModelOptions}
                          placeholder={
                            t('common.pleaseSelect') +
                            t('page.modelDistillation.fields.studentModel')
                          }
                          inputPlaceholder={t('common.pleaseInput')}
                          onInputChange={(event) => {
                            getStudentModelOptions(event.target.value)
                          }}
                          onValueChange={(val) => {
                            field.onChange(val)
                          }}
                        ></SelectComp>
                      </FormControl>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )}
                ></FormField>

                <FormField
                  control={form.control}
                  name='modelName'
                  render={({ field }) => (
                    <FormItem>
                      <FormRequiredLabel>
                        {t(
                          'page.modelDistillation.form.fields.outputModelName'
                        )}
                      </FormRequiredLabel>
                      <FormControl>
                        <Input
                          maxLength={50}
                          placeholder={t(
                            'page.modelDistillation.form.placeholders.outputModelName',
                            {
                              modelName:
                                currentStudentModelLabel || t('page.modelDistillation.fields.studentModelName'),
                            }
                          )}
                          {...field}
                        />
                      </FormControl>
                      <div className='text-text-regular text-sm'>
                        {t(
                          'page.modelDistillation.form.helpers.outputModelName'
                        )}
                      </div>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )}
                ></FormField>

                <FormField
                  control={form.control}
                  name='strategyType'
                  render={({ field }) => (
                    <FormItem>
                      <FormRequiredLabel>
                        <span className='inline-flex items-center gap-2'>
                          {t('page.modelDistillation.form.fields.strategyType')}
                          <QuestionTips
                            content={strategyTipsContent}
                          ></QuestionTips>
                        </span>
                      </FormRequiredLabel>
                      <FormControl>
                        <SelectComp
                          value={field.value}
                          options={strategyTypeOptions.map((item) => ({
                            label: item.label || '',
                            value: String(item.value || ''),
                          }))}
                          placeholder={t(
                            'page.modelDistillation.form.placeholders.strategyType'
                          )}
                          onValueChange={field.onChange}
                        ></SelectComp>
                      </FormControl>
                      <FormMessage></FormMessage>
                    </FormItem>
                  )}
                ></FormField>

                {shouldShowTemperatureCoefficient && (
                  <FormField
                    control={form.control}
                    name='temperatureCoefficient'
                    render={({ field }) => (
                      <FormItem>
                        <FormRequiredLabel>
                          {t(
                            'page.modelDistillation.form.fields.temperatureCoefficient'
                          )}
                        </FormRequiredLabel>
                        <FormControl>
                          <DistillationParamSlider
                            min={1}
                            max={20}
                            step={1}
                            leftLabel='1'
                            rightLabel='20'
                            value={field.value}
                            onChange={field.onChange}
                          ></DistillationParamSlider>
                        </FormControl>
                        <div className='text-text-regular text-sm'>
                          {t(
                            'page.modelDistillation.form.helpers.temperatureCoefficient'
                          )}
                        </div>
                        <FormMessage></FormMessage>
                      </FormItem>
                    )}
                  ></FormField>
                )}

                <FormField
                  control={form.control}
                  name='teacherModelValid'
                  render={() => (
                    <FormItem className='md:col-span-2'>
                      <FormRequiredLabel>
                        {t(
                          'page.modelDistillation.form.fields.teacherModelValidation'
                        )}
                      </FormRequiredLabel>
                      <div className='border-primary dark:bg-layout flex items-center gap-4 rounded-[8px] border bg-[#F5F7FE] px-4 py-4'>
                        <div className='flex-1'>
                          <div className='text-primary text-base font-[500]'>
                            {teacherValidationLabel}
                          </div>
                          <div className='text-text-regular text-sm'>
                            {t(
                              'page.modelDistillation.form.helpers.teacherModelValidation'
                            )}
                          </div>
                        </div>
                        <img src={AutoValidPng} className='size-12'></img>
                      </div>
                    </FormItem>
                  )}
                ></FormField>
              </div>

              <SectionTitle className='mt-2'>
                {t('page.modelDistillation.form.sections.parameterConfig')}
              </SectionTitle>

              <DistillationParameterConfig
                mode='edit'
                form={form}
                isLoraAlphaAutoLinked={isLoraAlphaAutoLinked}
                setIsLoraAlphaAutoLinked={setIsLoraAlphaAutoLinked}
                precisionOptions={precisionOptions}
                loraTargetModuleOptions={loraTargetModuleOptions}
                loraRankOptions={loraRankOptions}
                loraAlphaOptions={loraAlphaOptions}
              />
            </form>
          </Form>
        </div>
      </div>
    </ViewLayout>
  )
}
