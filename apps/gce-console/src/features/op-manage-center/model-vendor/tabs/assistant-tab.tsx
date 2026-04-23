import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { type Resolver, useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ChevronDown,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react'
import {
  type AssistantLLMConfig,
  type AssistantLLMItem,
  type AssistantLLMItemUpdate,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  configGetAssistantLlmGet,
  configUpdateAssistantLlmPost,
} from '@/servers/api/atai-agent-platform/v1/v1'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  Input,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@gce/ui'
import { useToast } from '@/hooks/use-toast'
import Card from '@/components/common/card'
import { ModelSelect } from '@/components/common/model-select'
import { cn } from '@/lib/utils'

// 执行模式选项 - labels are kept as technical terms
const EXECUTOR_TYPES = [
  { value: 'function_call', label: 'Function Call' },
  { value: 'react', label: 'ReAct' },
]

// 流式输出选项
const STREAMING_OPTIONS = [
  { value: true, label: 'yes' },
  { value: false, label: 'no' },
]

// 重排选项
const SORT_OPTIONS = [
  { value: true, label: 'yes' },
  { value: false, label: 'no' },
]

// LLM列表项类型
interface LLMListItem extends AssistantLLMItem {
  tempId?: string // 用于新添加项的临时ID
}

// 表单验证schema
const createFormSchema = (t: (key: string) => string) =>
  z.object({
    llmList: z.array(
      z.object({
        modelId: z.number().refine((val) => val > 0, {
          message: t('page.opManageCenter.modelVendor.assistant.pleaseSelectModel'),
        }),
        modelName: z.string(),
        agentExecutorType: z.string().default('function_call'),
        streaming: z.boolean().default(true),
        knowledgeMaxContent: z.number().default(15000),
        knowledgeSortIndex: z.boolean().default(true),
        default: z.boolean().default(false),
        tempId: z.string().optional(),
      })
    ),
    autoLlm: z.object({
      modelId: z.number().refine((val) => val > 0, {
        message: t('page.opManageCenter.modelVendor.assistant.pleaseSelectModel'),
      }),
      modelName: z.string(),
      streaming: z.boolean().default(true),
    }),
  })

type FormValues = z.infer<ReturnType<typeof createFormSchema>>

// 生成临时ID
const generateTempId = () => `temp_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`

// 工具提示组件
function HelpTooltip({ content }: { content: string }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <HelpCircle className='h-4 w-4 cursor-help text-muted-foreground' />
        </TooltipTrigger>
        <TooltipContent>
          <p className='max-w-xs text-xs'>{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// 模型选择触发器组件
interface ModelSelectTriggerProps {
  modelName: string
  onClick: () => void
  disabled?: boolean
  loading?: boolean
  t: (key: string) => string
}

function ModelSelectTrigger({
  modelName,
  onClick,
  disabled,
  loading,
  t,
}: ModelSelectTriggerProps) {
  return (
    <Button
      variant='outline'
      role='combobox'
      type='button'
      disabled={disabled || loading}
      className={cn(
        'w-full justify-between font-normal',
        !modelName && 'text-muted-foreground'
      )}
      onClick={onClick}
    >
      {loading ? (
        <>
          <Loader2 className='mr-2 h-4 w-4 animate-spin' />
          {t('page.opManageCenter.modelVendor.assistant.loading')}
        </>
      ) : (
        <>
          <span className='truncate'>{modelName || t('page.opManageCenter.modelVendor.assistant.pleaseSelectModel')}</span>
          <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
        </>
      )}
    </Button>
  )
}

export function AssistantTab() {
  const { t } = useTranslation()
  const { message } = useToast()

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [modelSelectOpen, setModelSelectOpen] = useState(false)
  const [currentSelectIndex, setCurrentSelectIndex] = useState<number | null>(
    null
  )
  const [selectMode, setSelectMode] = useState<'llm' | 'auto'>('llm')

  const formSchema = createFormSchema(t)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as Resolver<FormValues>,
    defaultValues: {
      llmList: [],
      autoLlm: {
        modelId: 0,
        modelName: '',
        streaming: true,
      },
    },
  })

  const { fields, append, remove, update } = useFieldArray({
    control: form.control,
    name: 'llmList',
  })

  // 加载配置
  const loadConfig = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await configGetAssistantLlmGet()
      if (!error && data) {
        const config = data as AssistantLLMConfig

        // 设置助手推理模型列表
        const llmList: FormValues['llmList'] = (config.llmList || []).map((item) => ({
          modelId: item.modelId || 0,
          modelName: item.modelName || '',
          agentExecutorType: item.agentExecutorType || 'function_call',
          streaming: item.streaming ?? true,
          knowledgeMaxContent: item.knowledgeMaxContent ?? 15000,
          knowledgeSortIndex: item.knowledgeSortIndex ?? true,
          default: item.default || false,
          tempId: generateTempId(),
        }))

        // 确保至少有一个默认项
        if (llmList.length > 0 && !llmList.some((item) => item.default)) {
          llmList[0].default = true
        }

        form.setValue('llmList', llmList)

        // 设置自动优化模型
        if (config.autoLlm) {
          form.setValue('autoLlm', {
            modelId: config.autoLlm.modelId || 0,
            modelName: config.autoLlm.modelName || '',
            streaming: config.autoLlm.streaming ?? true,
          })
        }
      }
    } finally {
      setLoading(false)
    }
  }, [form])

  // 初始化加载
  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  // 保存配置
  const handleSave = useCallback(
    async (values: FormValues) => {
      setSaving(true)
      try {
        // 构建更新数据
        const updateData: {
          llmList?: AssistantLLMItemUpdate[]
          autoLlm?: AssistantLLMItemUpdate
        } = {}

        // 处理助手推理模型列表
        if (values.llmList.length > 0) {
          updateData.llmList = values.llmList.map((item) => ({
            modelId: item.modelId,
            modelName: item.modelName,
            agentExecutorType: item.agentExecutorType || 'function_call',
            streaming: item.streaming,
            knowledgeMaxContent: item.knowledgeMaxContent,
            knowledgeSortIndex: item.knowledgeSortIndex,
            default: item.default,
          }))
        }

        // 处理自动优化模型
        if (values.autoLlm.modelId > 0) {
          updateData.autoLlm = {
            modelId: values.autoLlm.modelId,
            modelName: values.autoLlm.modelName,
            streaming: values.autoLlm.streaming,
          }
        }

        const { error } = await configUpdateAssistantLlmPost(updateData)
        if (error) {
          message({ description: t('page.opManageCenter.modelVendor.assistant.saveFailed'), variant: 'error' })
          return
        }

        message({ description: t('page.opManageCenter.modelVendor.assistant.saveSuccess'), variant: 'success' })
      } finally {
        setSaving(false)
      }
    },
    [message, t]
  )

  // 添加新模型行
  const handleAddModel = useCallback(() => {
    const newItem: FormValues['llmList'][number] = {
      modelId: 0,
      modelName: '',
      agentExecutorType: 'function_call',
      streaming: true,
      knowledgeMaxContent: 15000,
      knowledgeSortIndex: true,
      default: fields.length === 0, // 第一个设为默认
      tempId: generateTempId(),
    }
    append(newItem)
  }, [append, fields.length])

  // 删除模型行
  const handleRemoveModel = useCallback(
    (index: number) => {
      const wasDefault = fields[index]?.default
      remove(index)

      // 如果删除的是默认项，且还有其他项，将第一个设为默认
      if (wasDefault && fields.length > 1) {
        const newIndex = index === 0 ? 0 : 0
        const remainingItem = form.getValues(`llmList.${newIndex}`)
        if (remainingItem) {
          update(newIndex, { ...remainingItem, default: true })
        }
      }
    },
    [fields, form, remove, update]
  )

  // 打开模型选择器
  const openModelSelect = useCallback((index: number, mode: 'llm' | 'auto') => {
    setCurrentSelectIndex(index)
    setSelectMode(mode)
    setModelSelectOpen(true)
  }, [])

  // 处理模型选择
  const handleModelSelect = useCallback(
    (ids: string[], models: { id: number; name: string }[]) => {
      if (ids.length === 0) return

      const modelId = Number(ids[0])
      const modelName = models[0]?.name || ''

      if (selectMode === 'llm' && currentSelectIndex !== null) {
        const currentValues = form.getValues(`llmList.${currentSelectIndex}`)
        update(currentSelectIndex, {
          ...currentValues,
          modelId,
          modelName,
        })
      } else if (selectMode === 'auto') {
        form.setValue('autoLlm', {
          ...form.getValues('autoLlm'),
          modelId,
          modelName,
        })
      }

      setModelSelectOpen(false)
    },
    [currentSelectIndex, form, selectMode, update]
  )

  // 处理字段变化
  const handleFieldChange = useCallback(
    (index: number, field: keyof LLMListItem, value: unknown) => {
      const currentValues = form.getValues(`llmList.${index}`)
      update(index, { ...currentValues, [field]: value })
    },
    [form, update]
  )

  // 处理自动优化模型字段变化
  const handleAutoLlmChange = useCallback(
    (field: keyof FormValues['autoLlm'], value: unknown) => {
      form.setValue(`autoLlm.${field}`, value as never)
    },
    [form]
  )

  // 设置默认模型
  const handleSetDefault = useCallback(
    (index: number) => {
      fields.forEach((_, i) => {
        const values = form.getValues(`llmList.${i}`)
        update(i, { ...values, default: i === index })
      })
    },
    [fields, form, update]
  )

  // 获取当前选中的模型ID
  const getSelectedModelIds = useCallback((): string[] => {
    if (selectMode === 'llm' && currentSelectIndex !== null) {
      const modelId = form.getValues(`llmList.${currentSelectIndex}.modelId`)
      return modelId ? [String(modelId)] : []
    } else if (selectMode === 'auto') {
      const modelId = form.getValues('autoLlm.modelId')
      return modelId ? [String(modelId)] : []
    }
    return []
  }, [currentSelectIndex, form, selectMode])

  return (
    <div className='flex h-full flex-col gap-6 overflow-auto p-6'>
      <Form {...form}>
        <form className='flex flex-col gap-6'>
          {/* 上半部分：助手推理模型 */}
          <Card title={t('page.opManageCenter.modelVendor.assistant.assistantReasoningModel')}>
            <div className='space-y-4'>
              {/* 表头 */}
              <div className='grid grid-cols-[minmax(180px,1.5fr)_minmax(100px,1fr)_minmax(80px,0.8fr)_minmax(120px,1fr)_minmax(80px,0.8fr)_minmax(90px,0.8fr)_60px] gap-3 px-4 text-sm font-medium text-muted-foreground'>
                <div className='flex items-center gap-1'>
                  {t('page.opManageCenter.modelVendor.assistant.selectModel')}
                  <span className='text-destructive'>*</span>
                </div>
                <div className='flex items-center gap-1'>
                  {t('page.opManageCenter.modelVendor.assistant.executionMode')}
                  <HelpTooltip content={t('page.opManageCenter.modelVendor.assistant.executionModeTooltip')} />
                </div>
                <div className='flex items-center gap-1'>
                  {t('page.opManageCenter.modelVendor.assistant.streamingOutput')}
                </div>
                <div className='flex items-center gap-1'>
                  {t('page.opManageCenter.modelVendor.assistant.retrievalCharCount')}
                  <HelpTooltip content={t('page.opManageCenter.modelVendor.assistant.retrievalCharCountTooltip')} />
                </div>
                <div className='flex items-center gap-1'>
                  {t('page.opManageCenter.modelVendor.assistant.enableRerank')}
                  <HelpTooltip content={t('page.opManageCenter.modelVendor.assistant.rerankTooltip')} />
                </div>
                <div className='flex items-center gap-1'>
                  {t('page.opManageCenter.modelVendor.assistant.defaultModel')}
                </div>
                <div>{t('page.opManageCenter.modelVendor.assistant.operations')}</div>
              </div>

              {/* 模型列表 */}
              {fields.length === 0 && !loading ? (
                <div className='py-8 text-center text-sm text-muted-foreground'>
                  {t('page.opManageCenter.modelVendor.assistant.noModelConfig')}
                </div>
              ) : (
                <div className='max-h-[calc(100vh-540px)] overflow-auto space-y-2'>
                  {fields.map((field, index) => {
                    const hasModelError = !!form.formState.errors.llmList?.[index]?.modelId
                    return (
                      <div
                        key={field.tempId || field.modelId}
                        className={cn(
                          'grid grid-cols-[minmax(180px,1.5fr)_minmax(100px,1fr)_minmax(80px,0.8fr)_minmax(120px,1fr)_minmax(80px,0.8fr)_minmax(90px,0.8fr)_60px] gap-3 items-center rounded-sm border bg-card px-4',
                          hasModelError ? 'py-3 pb-6' : 'py-3'
                        )}
                      >
                        {/* 模型选择 */}
                        <FormField
                          control={form.control}
                          name={`llmList.${index}.modelId`}
                          render={({ field: formField }) => (
                            <FormItem className='relative mb-0 space-y-0'>
                              <FormControl>
                                <ModelSelectTrigger
                                  modelName={field.modelName}
                                  onClick={() => openModelSelect(index, 'llm')}
                                  disabled={saving}
                                  loading={loading}
                                  t={t}
                                />
                              </FormControl>
                              <FormMessage className='absolute -bottom-5 left-0 whitespace-nowrap' />
                            </FormItem>
                          )}
                        />

                        {/* 执行模式 */}
                        <Select
                          value={field.agentExecutorType || 'function_call'}
                          onValueChange={(value) =>
                            handleFieldChange(index, 'agentExecutorType', value)
                          }
                          disabled={saving}
                        >
                          <SelectTrigger className='w-full'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {EXECUTOR_TYPES.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {/* 流式输出 */}
                        <Select
                          value={String(field.streaming ?? true)}
                          onValueChange={(value) =>
                            handleFieldChange(
                              index,
                              'streaming',
                              value === 'true'
                            )
                          }
                          disabled={saving}
                        >
                          <SelectTrigger className='w-full'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STREAMING_OPTIONS.map((option) => (
                              <SelectItem
                                key={String(option.value)}
                                value={String(option.value)}
                              >
                                {t(`page.opManageCenter.modelVendor.assistant.${option.label}`)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {/* 最大字符数 */}
                        <Input
                          type='number'
                          value={field.knowledgeMaxContent || 15000}
                          onChange={(e) =>
                            handleFieldChange(
                              index,
                              'knowledgeMaxContent',
                              Number(e.target.value)
                            )
                          }
                          className='w-full'
                          disabled={saving}
                          min={0}
                        />

                        {/* 是否重排 */}
                        <Select
                          value={String(field.knowledgeSortIndex ?? true)}
                          onValueChange={(value) =>
                            handleFieldChange(
                              index,
                              'knowledgeSortIndex',
                              value === 'true'
                            )
                          }
                          disabled={saving}
                        >
                          <SelectTrigger className='w-full'>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SORT_OPTIONS.map((option) => (
                              <SelectItem
                                key={String(option.value)}
                                value={String(option.value)}
                              >
                                {t(`page.opManageCenter.modelVendor.assistant.${option.label}`)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>

                        {/* 设为默认 */}
                        <RadioGroup
                          value={field.default ? 'default' : ''}
                          onValueChange={() => handleSetDefault(index)}
                          className='flex justify-center'
                        >
                          <RadioGroupItem
                            value='default'
                            id={`default-${index}`}
                            disabled={saving}
                          />
                        </RadioGroup>

                        {/* 删除操作 */}
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          onClick={() => handleRemoveModel(index)}
                          disabled={saving || fields.length <= 1}
                          className='text-muted-foreground hover:text-destructive'
                        >
                          <Trash2 className='h-4 w-4' />
                        </Button>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* 添加按钮 */}
              <Button
                type='button'
                variant='outline'
                onClick={handleAddModel}
                disabled={saving || loading}
                className='w-10 h-10 p-0'
              >
                <Plus className='h-4 w-4' />
              </Button>
            </div>
          </Card>

          {/* 下半部分：助手画像自动优化模型 */}
          <Card title={t('page.opManageCenter.modelVendor.assistant.autoOptimizeModel')}>
            <div className='space-y-4'>
              {/* 表头 */}
              <div className='flex gap-3 px-4 text-sm font-medium text-muted-foreground'>
                <div className='flex w-[320px] items-center gap-1'>
                  {t('page.opManageCenter.modelVendor.assistant.selectModel')}
                  <span className='text-destructive'>*</span>
                </div>
                <div className='w-[150px]'>{t('page.opManageCenter.modelVendor.assistant.streamingOutput')}</div>
              </div>

              {/* 自动优化模型行 */}
              <div className={cn(
                'flex gap-3 items-center rounded-sm border bg-card px-4',
                form.formState.errors.autoLlm?.modelId ? 'py-3 pb-6' : 'py-3'
              )}>
                {/* 模型选择 */}
                <FormField
                  control={form.control}
                  name='autoLlm.modelId'
                  render={({ field: formField }) => (
                    <FormItem className='relative mb-0 space-y-0 w-[320px]'>
                      <FormControl>
                        <ModelSelectTrigger
                          modelName={form.watch('autoLlm.modelName')}
                          onClick={() => openModelSelect(0, 'auto')}
                          disabled={saving}
                          loading={loading}
                          t={t}
                        />
                      </FormControl>
                      <FormMessage className='absolute -bottom-5 left-0 whitespace-nowrap' />
                    </FormItem>
                  )}
                />

                {/* 流式输出 */}
                <Select
                  value={String(form.watch('autoLlm.streaming') ?? true)}
                  onValueChange={(value) =>
                    handleAutoLlmChange('streaming', value === 'true')
                  }
                  disabled={saving}
                >
                  <SelectTrigger className='w-[150px]'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STREAMING_OPTIONS.map((option) => (
                      <SelectItem
                        key={String(option.value)}
                        value={String(option.value)}
                      >
                        {t(`page.opManageCenter.modelVendor.assistant.${option.label}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </Card>
        </form>
      </Form>

      {/* 保存按钮 */}
      <div className='flex justify-end pt-4'>
        <Button
          type='button'
          onClick={form.handleSubmit(handleSave)}
          disabled={saving || loading}
        >
          {saving ? t('page.opManageCenter.modelVendor.assistant.saving') : t('page.opManageCenter.modelVendor.assistant.saveConfig')}
        </Button>
      </div>

      {/* 模型选择弹窗 */}
      <ModelSelect
        open={modelSelectOpen}
        onOpenChange={setModelSelectOpen}
        mode='single'
        value={getSelectedModelIds()}
        onChange={handleModelSelect}
      />
    </div>
  )
}
