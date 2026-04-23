import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@gce/ui'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { BrainCircuit } from 'lucide-react'
import BreadcrumbComp from '@/components/breadcrumb'
import FixedActionBar from '@/components/common/fixed-action-bar'
import { ViewLayout } from '@/components/layout/view-layout'
import StepHeader from '@/components/common/step-header'
import RequiredLabel from '@/components/data-table/required-label'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/auth-provider'
import { useFilePreview } from '@/hooks/use-file-preview'
import {
  configGetOtherSceneLlmGet,
  evaluationEvaluationCreatePost,
  evaluationEvaluationDatasetListGet,
  evaluationEvaluationRuleDetailGet,
  evaluationEvaluationRuleListGet,
  evaluationEvaluationTryRunPost,
  evaluationEvaluationTryRunSamplePost,
  type EvaluationDatasetPageVO,
  type EvaluationRulePageVO,
  type TryRunResultItem,
  type TryRunSampleItem,
  workflowListGet,
  workflowVersionsGet,
  type VersionsVO,
} from '@/servers'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import Table from '@/components/table'
import { type TableColumn } from '@/components/table/type'
import { cn } from '@/lib/utils'
import Upload from '@/components/upload'
import PromptOptimizeDialog from '@/features/space/resource/prompt/prompt-optimize-dialog'
import PromptVariableInput from '@/features/space/resource/prompt/prompt-variable-input'
import { AtomIcon, CheckCircleIcon, CheckFatIcon } from '@phosphor-icons/react'

const buildSteps = (t: TFunction) => [
  { key: 1, label: t('evaluation.task.steps.selectTarget') },
  { key: 2, label: t('evaluation.task.steps.prepareData') },
  { key: 3, label: t('evaluation.task.steps.setRule') },
]
const TRY_RUN_REQUEST_TIMEOUT = 5 * 60 * 1000

type ListOption = {
  label: string
  value: string
  description?: string
  image?: string
}

type OptionRowProps = {
  option: ListOption
  selected: boolean
  onSelect: (value: string) => void
  showDefaultIcon?: boolean
}

type TryRunRow = {
  index: number
  input: string
  referenceOutput: string
  actualOutput?: string
  score?: number | string
  reason?: string
}

const formatTryRunValue = (value?: string | number) => {
  if (value === undefined || value === null || value === '') return '-'
  return value
}

const OptionRow = ({ option, selected, onSelect, showDefaultIcon = true }: OptionRowProps) => {
  const { previewUrl, load } = useFilePreview()

  useEffect(() => {
    if (option.image) {
      void load(option.image)
    }
  }, [option.image, load])

  const showImage = Boolean(option.image)
  const showAvatar = showImage || showDefaultIcon

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(option.value)}
      className={cn(
        'group w-full text-left px-4 py-3 rounded-[8px] border transition-all duration-200',
        'hover:to-primary/5 hover:bg-primary/5',
        selected ? 'border-primary/40 ring-1 ring-primary/20' : 'border-border/70'
      )}
    >
      <div className="flex items-center gap-4">
        {showAvatar && (
          <div className="relative">
            {showImage && previewUrl ? (
              <img
                src={previewUrl}
                alt={option.label}
                className="size-10 rounded-sm object-cover "
              />
            ) : (
              <div
                className={cn(
                  'size-10 rounded-sm flex items-center justify-center',
                  showImage && !previewUrl && 'animate-pulse'
                )}
              >
                <AtomIcon weight='duotone' size='18'></AtomIcon>
              </div>
            )}
          </div>
        )}
        <div className="flex flex-col gap-1 min-w-0">
          <div className={cn('text-sm truncate', selected ? 'text-primary' : '')}>
            {option.label}
          </div>
          {option.description && (
            <div className="text-xs line-clamp-2">{option.description}</div>
          )}
        </div>
        <div className="ml-auto">
          {selected && <CheckCircleIcon size={20} weight="duotone" className="text-success" />}
        </div>
      </div>
    </button>
  )
}

const buildFormSchema = (t: TFunction) => z
  .object({
    taskName: z
      .string()
      .trim()
      .min(1, t('evaluation.taskNameRequired'))
      .max(20, t('maxChars20')),
    execType: z.enum(['ASSISTANT', 'WORKFLOW'], {
      message: t('evaluation.execTypeRequired'),
    }),
    uniqueId: z.string().trim().min(1, t('evaluation.targetRequired')),
    flowVersion: z.string().trim().optional(),
    datasetId: z.string().trim().optional(),
    file: z.any().optional(),
    ruleId: z.string().trim().min(1, t('evaluation.ruleRequired')),
    rulePrompt: z.string().trim().min(1, t('rulePromptRequired')),
    judgeModel: z.string().trim().min(1, t('evaluation.judgeModelRequired')),
  })
  .superRefine((data, ctx) => {
    if (data.execType === 'WORKFLOW' && !data.flowVersion) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['flowVersion'],
        message: t('evaluation.flowVersionRequired'),
      })
    }
    const hasFile = !!data.file
    const hasDataset = !!data.datasetId
    if (!hasFile && !hasDataset) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['datasetId'],
        message: t('evaluation.datasetOrFileRequired'),
      })
    }
    if (hasFile && hasDataset) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['datasetId'],
        message: t('evaluation.datasetOrFileExclusive'),
      })
    }
  })

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>

export default function EvaluationTaskCreatePage() {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const steps = useMemo(() => buildSteps(t), [t])
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const { activeSpace } = useAuth()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [datasetMode, setDatasetMode] = useState<'upload' | 'select'>('select')
  const [optimizeOpen, setOptimizeOpen] = useState(false)
  const [tryRunOpen, setTryRunOpen] = useState(false)
  const [tryRunLoading, setTryRunLoading] = useState(false)
  const [tryRunRunning, setTryRunRunning] = useState(false)
  const [tryRunSamples, setTryRunSamples] = useState<TryRunSampleItem[]>([])
  const [tryRunRows, setTryRunRows] = useState<TryRunRow[]>([])
  const tryRunAbortRef = useRef<AbortController | null>(null)
  const lastRuleIdRef = useRef<string | null>(null)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      taskName: '',
      execType: 'ASSISTANT',
      uniqueId: '',
      flowVersion: '',
      datasetId: '',
      file: undefined,
      ruleId: '',
      rulePrompt: '',
      judgeModel: '',
    },
  })

  const execType = form.watch('execType')
  const uniqueId = form.watch('uniqueId')
  const flowVersion = form.watch('flowVersion')
  const ruleId = form.watch('ruleId')
  const rulePrompt = form.watch('rulePrompt')
  const datasetId = form.watch('datasetId')
  const datasetFile = form.watch('file')
  const isSubmitting = form.formState.isSubmitting
  const hasRulePrompt = Boolean(rulePrompt?.trim())
  const hasDatasetOrFile = Boolean(datasetId) || Boolean(datasetFile)

  useEffect(() => {
    form.setValue('uniqueId', '')
    form.setValue('flowVersion', '')
  }, [execType, form])

  useEffect(() => {
    form.resetField('datasetId', { defaultValue: '' })
    form.resetField('file', { defaultValue: undefined })
  }, [datasetMode, form])

  const { data: assistantRes, isFetching: assistantLoading } = useQuery({
    queryKey: ['assistantList', activeSpace?.id, activeSpace?.type],
    queryFn: () =>
      workflowListGet({
        space_id: activeSpace?.id as number,
        space_type: activeSpace?.type as number,
        flow_type: 3,
        current: 1,
        size: 50,
      }),
    enabled: !!activeSpace,
    gcTime: 0,
  })

  const assistantOptions =
    assistantRes?.data?.content?.map((item) => ({
      label: item.name || t('evaluation.assistantFallback', { id: item.id }),
      value: String(item.id),
      image: item.logo || undefined,
    })) || []

  const { data: workflowRes, isFetching: workflowLoading } = useQuery({
    queryKey: ['workflowList', activeSpace?.id, activeSpace?.type],
    queryFn: () =>
      workflowListGet({
        space_id: activeSpace?.id as number,
        space_type: activeSpace?.type as number,
        flow_type: 2,
        current: 1,
        size: 50,
      }),
    enabled: !!activeSpace,
    gcTime: 0,
  })

  const workflowOptions =
    workflowRes?.data?.content?.map((item) => ({
      label: item.name,
      value: String(item.id),
      image: item.logo || undefined,
    })) || []

  const { data: versionRes, isFetching: versionLoading } = useQuery({
    queryKey: ['workflowVersions', uniqueId, activeSpace?.id],
    queryFn: () =>
      workflowVersionsGet({
        space_id: activeSpace?.id as number,
        flow_id: Number(uniqueId),
      }),
    enabled: execType === 'WORKFLOW' && !!uniqueId && !!activeSpace?.id,
    gcTime: 0,
  })

  const versionOptions: { label: string; value: string }[] =
    (versionRes?.data?.list as VersionsVO[] | undefined)?.map((item) => ({
      label: item.name,
      value: String(item.id),
    })) || []

  const { data: datasetRes, isFetching: datasetLoading } = useQuery({
    queryKey: ['datasetList', activeSpace?.id, activeSpace?.type],
    queryFn: () =>
      evaluationEvaluationDatasetListGet({
        current: 1,
        size: 50,
        space_id: activeSpace?.id as number,
        space_type: activeSpace?.type as number,
      }),
    enabled: datasetMode === 'select' && !!activeSpace,
    gcTime: 0,
  })

  const datasetOptions =
    datasetRes?.data?.content?.map((item: EvaluationDatasetPageVO) => ({
      label: `${item.datasetName}${item.versionName ? `（${item.versionName}）` : ''}`,
      value: String(item.id),
    })) || []

  const { data: ruleRes, isFetching: ruleLoading } = useQuery({
    queryKey: ['ruleList', activeSpace?.id, activeSpace?.type],
    queryFn: () =>
      evaluationEvaluationRuleListGet({
        current: 1,
        size: 50,
        space_id: activeSpace?.id as number,
        space_type: activeSpace?.type as number,
      }),
    enabled: !!activeSpace,
    gcTime: 0,
  })

  const ruleOptions =
    ruleRes?.data?.content?.map((item: EvaluationRulePageVO) => ({
      label: item.ruleName || t('evaluation.ruleFallback', { id: item.id }),
      value: String(item.id),
      description: item.description,
    })) || []

  const { data: ruleDetailRes, isFetching: ruleDetailLoading } = useQuery({
    queryKey: ['ruleDetail', ruleId],
    queryFn: () => evaluationEvaluationRuleDetailGet({ id: Number(ruleId) }),
    enabled: !!ruleId,
    gcTime: 0,
  })

  const ruleDetail = ruleDetailRes?.data

  useEffect(() => {
    if (!ruleId) {
      lastRuleIdRef.current = null
      form.setValue('rulePrompt', '')
      return
    }
    if (ruleDetail?.prompt !== undefined && ruleId !== lastRuleIdRef.current) {
      form.setValue('rulePrompt', ruleDetail.prompt ?? '')
      lastRuleIdRef.current = ruleId
    }
  }, [ruleId, ruleDetail?.prompt, form])

  const { data: modelRes, isFetching: modelLoading } = useQuery({
    queryKey: ['otherSceneLlm'],
    queryFn: () => configGetOtherSceneLlmGet(),
    gcTime: 0,
  })

  const judgeOptions =
    modelRes?.data
      ?.filter((item) => item.key === 'evaluation_llm')
      ?.map((item) => ({
        label: item.config?.modelName || item.key,
        value: item.config?.modelId ? String(item.config.modelId) : item.key,
      })) || []

  const currentStepRequiredFields = useMemo(() => {
    if (step === 1) return ['taskName', 'execType', 'uniqueId', execType === 'WORKFLOW' ? 'flowVersion' : undefined].filter(Boolean) as (keyof FormValues)[]
    if (step === 2) return ['datasetId', 'file'] as (keyof FormValues)[]
    return ['judgeModel', 'ruleId', 'rulePrompt'] as (keyof FormValues)[]
  }, [execType, step])

  const isStepValid = (currentStep: number) => {
    const values = form.getValues()
    if (currentStep === 1) {
      const hasTaskName = Boolean(values.taskName?.trim())
      const hasExecType = Boolean(values.execType)
      const hasUnique = Boolean(values.uniqueId)
      const hasVersion = values.execType !== 'WORKFLOW' || Boolean(values.flowVersion)
      return hasTaskName && hasExecType && hasUnique && hasVersion
    }
    if (currentStep === 2) {
      const hasFile = Boolean(values.file)
      const hasDataset = Boolean(values.datasetId)
      return (hasFile || hasDataset) && !(hasFile && hasDataset)
    }
    const hasJudge = Boolean(values.judgeModel)
    const hasRule = Boolean(values.ruleId)
    const hasPrompt = Boolean(values.rulePrompt?.trim())
    return hasJudge && hasRule && hasPrompt
  }

  const canGoPrev = step > 1
  const canGoNext = step < steps.length && isStepValid(step)

  const goNext = async () => {
    const valid = await form.trigger(currentStepRequiredFields)
    if (!valid) return
    setStep((prev) => Math.min(prev + 1, steps.length))
  }

  const goPrev = () => setStep((prev) => Math.max(prev - 1, 1))

  const resetTryRunState = useCallback(() => {
    if (tryRunAbortRef.current) {
      tryRunAbortRef.current.abort()
      tryRunAbortRef.current = null
    }
    setTryRunLoading(false)
    setTryRunRunning(false)
    setTryRunSamples([])
    setTryRunRows([])
  }, [])

  const buildTryRunRows = useCallback((samples: TryRunSampleItem[]) => {
    return samples.map((item, index) => ({
      index: index + 1,
      input: item?.input ?? '',
      referenceOutput: item?.output ?? '',
      actualOutput: '',
      score: '',
      reason: '',
    }))
  }, [])

  const fetchTryRunSamples = useCallback(async () => {
    const values = form.getValues()
    const payload: { dataset_id?: number; file?: string } = {}
    if (values.datasetId) payload.dataset_id = Number(values.datasetId)
    if (values.file instanceof File) payload.file = values.file as unknown as string
    else if (typeof values.file === 'string' && values.file.trim()) payload.file = values.file
    if (!payload.dataset_id && !payload.file) {
      toast.error(t('evaluation.datasetOrFileRequired'))
      return
    }
    setTryRunLoading(true)
    setTryRunSamples([])
    setTryRunRows([])
    const { data, error } = await evaluationEvaluationTryRunSamplePost(payload)
    setTryRunLoading(false)
    if (error) {
      toast.error(t('evaluation.tryRunSampleFailed'))
      return
    }
    const samples: TryRunSampleItem[] = Array.isArray(data?.samples) ? data.samples : []
    setTryRunSamples(samples)
    setTryRunRows(buildTryRunRows(samples))
  }, [buildTryRunRows, form, t, toast])

  const handleOpenTryRun = useCallback(() => {
    if (!hasRulePrompt) {
      toast.error(t('rulePromptRequired'))
      return
    }
    if (!hasDatasetOrFile) {
      toast.error(t('evaluation.datasetOrFileRequired'))
      return
    }
    setTryRunOpen(true)
    void fetchTryRunSamples()
  }, [fetchTryRunSamples, hasDatasetOrFile, hasRulePrompt, t, toast])

  const handleStopTryRun = useCallback(() => {
    if (tryRunAbortRef.current) {
      tryRunAbortRef.current.abort()
      tryRunAbortRef.current = null
    }
    setTryRunRunning(false)
  }, [])

  const handleRunTryRun = useCallback(async () => {
    if (tryRunRunning) {
      handleStopTryRun()
      return
    }
    if (!hasRulePrompt) {
      toast.error(t('rulePromptRequired'))
      return
    }
    if (!tryRunSamples.length) {
      toast.info(t('evaluation.tryRunSampleEmpty'))
      return
    }
    if (!uniqueId) {
      toast.error(t('evaluation.targetRequired'))
      return
    }
    const payload = {
      execType,
      uniqueId: Number(uniqueId),
      prompt: (rulePrompt ?? '').trim(),
      samples: tryRunSamples.map((item) => ({ input: item.input, output: item.output })),
      ...(execType === 'WORKFLOW' && flowVersion
        ? { flowVersion: Number(flowVersion) }
        : {}),
    }
    if (!payload.prompt) {
      toast.error(t('rulePromptRequired'))
      return
    }
    const controller = new AbortController()
    tryRunAbortRef.current = controller
    toast.info(t('evaluation.tryRunLongRunningTip'))
    setTryRunRunning(true)
    const { data, error } = await evaluationEvaluationTryRunPost(payload, {
      signal: controller.signal,
      timeout: TRY_RUN_REQUEST_TIMEOUT,
    })
    setTryRunRunning(false)
    tryRunAbortRef.current = null
    if (error) {
      if ((error as any)?.code === 'ERR_CANCELED') return
      toast.error(t('evaluation.tryRunFailed'))
      return
    }
    const results: TryRunResultItem[] = Array.isArray(data?.results) ? data.results : []
    const rows = results.map((item, index) => ({
      index: index + 1,
      input: item?.input ?? tryRunSamples[index]?.input ?? '',
      referenceOutput:
        item?.referenceOutput ?? tryRunSamples[index]?.output ?? '',
      actualOutput: item?.actualOutput ?? '',
      score: item?.score ?? '',
      reason: item?.reason ?? '',
    }))
    setTryRunRows(rows)
  }, [
    execType,
    flowVersion,
    handleStopTryRun,
    hasRulePrompt,
    rulePrompt,
    t,
    toast,
    tryRunRunning,
    tryRunSamples,
    uniqueId,
  ])

  const handleRefreshTryRun = useCallback(() => {
    if (tryRunRunning) return
    void fetchTryRunSamples()
  }, [fetchTryRunSamples, tryRunRunning])

  const tryRunColumns: TableColumn<TryRunRow>[] = useMemo(
    () => [
      {
        key: 'input',
        title: t('evaluation.tryRunTable.input'),
        dataIndex: 'input',
        align: 'left',
        width: 200,
        render: (value) => formatTryRunValue(value as string),
      },
      {
        key: 'referenceOutput',
        title: t('evaluation.tryRunTable.referenceOutput'),
        dataIndex: 'referenceOutput',
        align: 'left',
        width: 220,
        render: (value) => formatTryRunValue(value as string),
      },
      {
        key: 'actualOutput',
        title: t('evaluation.tryRunTable.actualOutput'),
        dataIndex: 'actualOutput',
        align: 'left',
        width: 220,
        render: (value) => formatTryRunValue(value as string),
      },
      {
        key: 'score',
        title: t('evaluation.tryRunTable.score'),
        dataIndex: 'score',
        align: 'left',
        width: 120,
        render: (value) => formatTryRunValue(value as number),
      },
      {
        key: 'reason',
        title: t('evaluation.tryRunTable.reason'),
        dataIndex: 'reason',
        align: 'left',
        width: 260,
        render: (value) => formatTryRunValue(value as string),
      },
    ],
    [t]
  )

  const onSubmit = async (values: FormValues) => {
    const valid = await form.trigger()
    if (!valid) return
    if (!activeSpace?.id) {
      toast.error(t('evaluation.selectSpaceRequired'))
      return
    }

    const payload: any = {
      task_name: values.taskName.trim(),
      rule_id: Number(values.ruleId),
      rule_prompt: (values.rulePrompt ?? '').trim(),
      exec_type: values.execType,
      unique_id: Number(values.uniqueId),
      model_id: Number(values.judgeModel),
      space_id: activeSpace.id,
    }
    if (values.execType === 'WORKFLOW' && values.flowVersion) {
      payload.flow_version = values.flowVersion
    }
    if (values.datasetId) {
      payload.dataset_id = Number(values.datasetId)
    }
    if (values.file instanceof File) payload.file = values.file as unknown as string
    else if (typeof values.file === 'string' && values.file.trim()) payload.file = values.file

    const res = await evaluationEvaluationCreatePost(payload)
    if (res.error) return
    toast.success(t('createSuccess'))
    navigate({ to: '/space/evaluation', search: { type: 'task' } })
  }

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  const renderOptionList = (
    options: ListOption[],
    value: string | undefined,
    onChange: (value: string) => void,
    emptyText: string,
    loading?: boolean,
    showDefaultIcon = true
  ) => {
    if (loading) {
      return (
        <div className="rounded-sm border border-dashed bg-muted/30 p-4 text-sm flex items-center gap-2">
          <Spinner className="size-4" />
          {t('loading')}
        </div>
      )
    }
    if (!options.length) {
      return (
        <div className="rounded-sm border border-dashed bg-muted/20 p-4 text-sm">
          {emptyText}
        </div>
      )
    }
    return (
      <div className="rounded-sm">
        <div className="space-y-2 pr-1">
          {options.map((opt) => (
            <OptionRow
              key={opt.value}
              option={opt}
              selected={value === opt.value}
              onSelect={onChange}
              showDefaultIcon={showDefaultIcon}
            />
          ))}
        </div>
      </div>
    )
  }

  const renderStepHeader = () => (
    <StepHeader steps={steps} currentStep={step} />
  )

  return (
    <ViewLayout
      header={(
        <BreadcrumbComp
          list={[
            { name: t('evaluationApp'), to: '/space/evaluation?type=task' },
            { name: t('evaluation.newTask'), to: '/space/evaluation/task/create' },
          ]}
          className="mb-4"
        />
      )}
    >
      <div className="flex flex-col flex-1 min-h-0 pb-16">
        {renderStepHeader()}
        <Form {...form}>
        <form className="flex-1 overflow-y-auto space-y-4">
          {step === 1 && (
            <Card>
              <CardHeader>
                <CardTitle>{t('evaluation.task.steps.selectTarget')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="taskName"
                  render={({ field }) => (
                    <FormItem>
                      <RequiredLabel>{t('evaluation.taskNameCreateLabel')}</RequiredLabel>
                      <FormControl>
                        <Input placeholder={t('evaluation.taskNamePlaceholder')} maxLength={20} showCount {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="execType"
                  render={({ field }) => (
                    <FormItem>
                      <RequiredLabel>{t('evaluation.evalTargetLabel')}</RequiredLabel>
                      <Tabs value={field.value} onValueChange={field.onChange}>
                        <TabsList>
                          <TabsTrigger value="ASSISTANT">{t('evaluation.execType.assistant')}</TabsTrigger>
                          <TabsTrigger value="WORKFLOW">{t('evaluation.execType.workflow')}</TabsTrigger>
                        </TabsList>
                      </Tabs>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-4">
                  <FormField
                    control={form.control}
                    name="uniqueId"
                    render={({ field }) => (
                      <FormItem className='flex-1'>
                        <RequiredLabel>{t('evaluation.selectObject')}</RequiredLabel>
                        <FormControl>
                          {renderOptionList(
                            execType === 'WORKFLOW' ? workflowOptions : assistantOptions,
                            field.value,
                            field.onChange,
                            execType === 'WORKFLOW'
                              ? t('evaluation.emptyWorkflow')
                              : t('evaluation.emptyAssistant'),
                            execType === 'WORKFLOW' ? workflowLoading : assistantLoading
                          )}
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {execType === 'WORKFLOW' && (
                    <FormField
                      control={form.control}
                      name="flowVersion"
                      render={({ field }) => (
                        <FormItem className='flex-1'>
                          <RequiredLabel>{t('evaluation.flowVersion')}</RequiredLabel>
                          {renderOptionList(
                            versionOptions,
                            field.value,
                            field.onChange,
                            uniqueId ? t('evaluation.noVersion') : t('evaluation.selectWorkflowFirst'),
                            versionLoading,
                            false
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {step === 2 && (
            <Card>
              <CardHeader>
                <CardTitle>{t('evaluation.task.steps.prepareData')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Tabs value={datasetMode} onValueChange={(val) => setDatasetMode(val as 'upload' | 'select')}>
                  <TabsList>
                    <TabsTrigger value="select">{t('evaluation.dataset.selectExisting')}</TabsTrigger>
                    <TabsTrigger value="upload">{t('evaluation.dataset.upload')}</TabsTrigger>
                  </TabsList>
                </Tabs>

                {datasetMode === 'select' ? (
                  <FormField
                    control={form.control}
                    name="datasetId"
                    render={({ field }) => (
                      <FormItem>
                        <RequiredLabel>{t('evaluation.dataset.label')}</RequiredLabel>
                        <FormControl>
                          {renderOptionList(
                            datasetOptions,
                            field.value,
                            field.onChange,
                            t('evaluation.dataset.empty'),
                            datasetLoading,
                            false
                          )}
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                ) : (
                  <FormField
                    control={form.control}
                    name="file"
                    render={({ field }) => (
                      <FormItem>
                        <RequiredLabel>{t('uploadFile')}</RequiredLabel>
                        <FormControl>
                          <Upload
                            filekey="file"
                            accept={['xlsx', 'xls', 'csv', 'json', 'txt']}
                            onSuccess={(_filePath: string, _fileName: string, files: File[]) => {
                              const nextFile = Array.isArray(files) && files.length ? files[0] : (_filePath || undefined)
                              field.onChange(nextFile)
                            }}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </CardContent>
            </Card>
          )}

          {step === 3 && (
            <Card>
              <CardHeader>
                <CardTitle>{t('evaluation.task.steps.setRule')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  control={form.control}
                  name="judgeModel"
                  render={({ field }) => (
                    <FormItem>
                      <RequiredLabel>{t('evaluation.judgeModel')}</RequiredLabel>
                      <Select value={field.value} onValueChange={field.onChange} disabled={modelLoading}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('evaluation.judgeModelPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          {judgeOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="ruleId"
                  render={({ field }) => (
                    <FormItem>
                      <RequiredLabel>{t('evaluation.rule')}</RequiredLabel>
                      <FormControl>
                        {renderOptionList(
                          ruleOptions,
                          field.value,
                          field.onChange,
                          t('evaluation.ruleEmpty'),
                          ruleLoading,
                          false
                        )}
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {ruleDetail && !ruleDetailLoading && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <RequiredLabel>{t('evaluation.ruleContent')}</RequiredLabel>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleOpenTryRun}
                        >
                          {t('evaluation.tryRun')}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => setOptimizeOpen(true)}
                          disabled={!hasRulePrompt}
                        >
                          {t('prompt.optimizePrompt')}
                        </Button>
                      </div>
                    </div>
                    <FormField
                      control={form.control}
                      name="rulePrompt"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <PromptVariableInput
                              value={field.value ?? ''}
                              onChange={(nextValue) => field.onChange(nextValue)}
                              placeholder={t('rulePromptPlaceholder')}
                              onBlur={field.onBlur}
                              editorClassName="min-h-[160px]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </form>
        </Form>
        <FixedActionBar>
        <Button
          variant="outline"
          onClick={goPrev}
          disabled={!canGoPrev}
          className={cn(!canGoPrev && 'opacity-50')}
        >
          {t('evaluation.prevStep')}
        </Button>
        {
          step !== steps.length ?
            <Button
              onClick={goNext}
              disabled={!canGoNext}
              className={cn(!canGoNext && 'opacity-50')}
            >
              {t('evaluation.nextStep')}
            </Button>
            : null
        }
        {step === steps.length && (
          <Button onClick={form.handleSubmit(onSubmit)} disabled={isSubmitting}>
            {isSubmitting && <Spinner className="mr-1 h-4 w-4" />}
            {t('submit')}
          </Button>
        )}
        </FixedActionBar>
        <Dialog
        open={tryRunOpen}
        onOpenChange={(open) => {
          setTryRunOpen(open)
          if (!open) resetTryRunState()
        }}
      >
        <DialogContent className="sm:max-w-[1000px] max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>{t('evaluation.tryRunTitle')}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0">
            <Table
              data={tryRunRows}
              loading={tryRunLoading}
              columns={tryRunColumns}
              rowKey="index"
              boxClassName="h-full"
              className="min-w-[900px]"
              emptyText={t('evaluation.tryRunEmpty')}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={handleRefreshTryRun}
              disabled={tryRunRunning || tryRunLoading}
            >
              {tryRunLoading && <Spinner className="mr-1 h-4 w-4" />}
              {t('evaluation.tryRunRefresh')}
            </Button>
            <Button
              onClick={handleRunTryRun}
              disabled={tryRunLoading || (!tryRunSamples.length && !tryRunRunning)}
            >
              {tryRunRunning && <Spinner className="mr-1 h-4 w-4" />}
              {tryRunRunning ? t('evaluation.tryRunStop') : t('evaluation.tryRunRun')}
            </Button>
          </DialogFooter>
        </DialogContent>
        </Dialog>
        <PromptOptimizeDialog
          open={optimizeOpen}
          setOpen={setOptimizeOpen}
          prompt={rulePrompt ?? ''}
          type={1}
          onApply={(content) => {
            form.setValue('rulePrompt', content, { shouldDirty: true, shouldValidate: true })
          }}
        />
      </div>
    </ViewLayout>
  )
}
