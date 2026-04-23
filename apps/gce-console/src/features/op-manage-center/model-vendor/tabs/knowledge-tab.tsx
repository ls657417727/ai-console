import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { type Resolver, type SubmitHandler, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown } from 'lucide-react'
import {
  type BuiltinModelResponse,
  type KnowledgeLLMConfig,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  builtinModelListGet,
  configGetKnowledgeLlmGet,
  configUpdateKnowledgeLlmPost,
} from '@/servers/api/atai-agent-platform/v1/v1'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from '@gce/ui'
import { useToast } from '@/hooks/use-toast'
import Card from '@/components/common/card'
import { ModelSelect } from '@/components/common/model-select'
import { cn } from '@/lib/utils'

// 模型配置项类型
type ModelConfigItem = {
  id: keyof KnowledgeLLMConfig
  nameId: keyof KnowledgeLLMConfig
  title: string
  required?: boolean
}

// 四个模型配置项定义 - title 使用 i18n key
const MODEL_CONFIG_ITEMS: ModelConfigItem[] = [
  {
    id: 'embeddingModelId',
    nameId: 'embeddingModelName',
    title: 'embeddingModelTitle',
    required: true,
  },
  {
    id: 'sourceModelId',
    nameId: 'sourceModelName',
    title: 'sourceModelTitle',
  },
  {
    id: 'extractTitleModelId',
    nameId: 'extractTitleModelName',
    title: 'extractTitleModelTitle',
  },
  {
    id: 'qaSimilarModelId',
    nameId: 'qaSimilarModelName',
    title: 'qaSimilarModelTitle',
    required: true,
  },
]

// 表单值类型
type FormValues = {
  embeddingModelId: string
  sourceModelId: string
  extractTitleModelId: string
  qaSimilarModelId: string
}

// 创建表单验证schema
const createFormSchema = () =>
  z.object({
    embeddingModelId: z.string().optional(),
    sourceModelId: z.string().optional(),
    extractTitleModelId: z.string().optional(),
    qaSimilarModelId: z.string().optional(),
  })

// 单个模型选择卡片组件
interface ModelSelectCardProps {
  item: ModelConfigItem
  modelList: BuiltinModelResponse[]
  selectedModelId: string
  configModelName: string // 配置中的模型名称
  onModelChange: (modelKey: string, modelId: string, modelName: string) => void
  form: ReturnType<typeof useForm<FormValues>>
}

function ModelSelectCard({
  item,
  modelList,
  selectedModelId,
  configModelName,
  onModelChange,
  form,
  t,
}: ModelSelectCardProps & { t: (key: string) => string }) {
  const modelKey = item.id as string
  const [open, setOpen] = useState(false)

  const selectedModelName = useMemo(() => {
    // 优先使用配置中的名称
    if (configModelName) {
      return configModelName
    }
    // 否则从模型列表中查找
    return modelList.find((m) => String(m.id) === selectedModelId)?.name || ''
  }, [configModelName, modelList, selectedModelId])

  return (
    <Card
      title={
        item.required ? (
          <>
            <span className="mr-1 text-red-500">*</span>
            {t(`page.opManageCenter.modelVendor.knowledge.${item.title}`)}
          </>
        ) : (
          t(`page.opManageCenter.modelVendor.knowledge.${item.title}`)
        )
      }
    >
      <FormField
        control={form.control}
        name={modelKey as keyof FormValues}
        render={() => (
          <FormItem>
            <FormLabel>{t('page.opManageCenter.modelVendor.knowledge.model')}</FormLabel>
            <FormControl>
              <Button
                variant='outline'
                role='combobox'
                type='button'
                className={cn(
                  'w-full justify-between font-normal',
                  !selectedModelName && 'text-muted-foreground'
                )}
                onClick={() => setOpen(true)}
              >
                {selectedModelName || t('page.opManageCenter.modelVendor.knowledge.pleaseSelectModel')}
                <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
              </Button>
            </FormControl>
          </FormItem>
        )}
      />
      <ModelSelect
        open={open}
        onOpenChange={setOpen}
        mode='single'
        required={item.required}
        value={selectedModelId ? [selectedModelId] : []}
        onChange={(ids, models) => {
          if (ids.length > 0) {
            onModelChange(modelKey, ids[0], models[0]?.name || '')
          } else {
            // 处理清空的情况，如果允许清空
            onModelChange(modelKey, '', '')
          }
        }}
      />
    </Card>
  )
}

export function KnowledgeTab() {
  const { t } = useTranslation()
  const { message } = useToast()

  const [modelList, setModelList] = useState<BuiltinModelResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  // 保存配置中的模型名称（用于卡片展示）
  const [configModelNames, setConfigModelNames] = useState<
    Record<string, string>
  >({})

  const formSchema = useMemo(() => createFormSchema(), [])

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as Resolver<FormValues>,
    defaultValues: {
      embeddingModelId: '',
      sourceModelId: '',
      extractTitleModelId: '',
      qaSimilarModelId: '',
    },
  })

  const selectedModelRef = useRef<Record<string, { id: string; name: string }>>(
    {}
  )

  // 加载内置模型列表
  const loadModels = useCallback(async () => {
    const { data, error } = await builtinModelListGet({ status: 1 })
    if (!error && data) {
      setModelList(data)
    }
  }, [])

  // 加载知识库模型配置
  const loadConfig = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await configGetKnowledgeLlmGet()
      if (!error && data) {
        const config = data as KnowledgeLLMConfig

        // 设置表单值
        form.reset({
          embeddingModelId: config.embeddingModelId
            ? String(config.embeddingModelId)
            : '',
          sourceModelId: config.sourceModelId
            ? String(config.sourceModelId)
            : '',
          extractTitleModelId: config.extractTitleModelId
            ? String(config.extractTitleModelId)
            : '',
          qaSimilarModelId: config.qaSimilarModelId
            ? String(config.qaSimilarModelId)
            : '',
        })

        // 保存配置中的模型名称
        setConfigModelNames({
          embeddingModelId: config.embeddingModelName || '',
          sourceModelId: config.sourceModelName || '',
          extractTitleModelId: config.extractTitleModelName || '',
          qaSimilarModelId: config.qaSimilarModelName || '',
        })
      }
    } finally {
      setLoading(false)
    }
  }, [form])

  // 初始化加载数据
  useEffect(() => {
    loadModels()
  }, [loadModels])

  // 模型列表加载完成后加载配置
  useEffect(() => {
    if (modelList.length > 0) {
      loadConfig()
    }
  }, [modelList, loadConfig])

  // 提交表单
  const onSubmit: SubmitHandler<FormValues> = useCallback(
    async (values) => {
      setSaving(true)
      try {
        // 构建更新请求
        const updateData: {
          embeddingModelId?: number
          embeddingModelName?: string
          sourceModelId?: number
          sourceModelName?: string
          extractTitleModelId?: number
          extractTitleModelName?: string
          qaSimilarModelId?: number
          qaSimilarModelName?: string
        } = {}

        // 处理每个配置项
        MODEL_CONFIG_ITEMS.forEach((item) => {
          const modelIdValue = values[item.id as keyof FormValues]
          if (modelIdValue) {
            const modelId = Number(modelIdValue)
            const override = selectedModelRef.current[item.id as string]
            const modelName =
              override && override.id === modelIdValue
                ? override.name
                : modelList.find((m) => m.id === modelId)?.name
              ; (updateData as Record<string, number | string | undefined>)[
                item.id as string
              ] = modelId
            if (modelName) {
              ; (updateData as Record<string, number | string | undefined>)[
                item.nameId as string
              ] = modelName
            }
          }
        })

        const { error } = await configUpdateKnowledgeLlmPost(updateData)
        if (error) {
          message({ description: t('page.opManageCenter.modelVendor.knowledge.saveFailed'), variant: 'error' })
          return
        }

        message({ description: t('page.opManageCenter.modelVendor.knowledge.saveSuccess'), variant: 'success' })
      } finally {
        setSaving(false)
      }
    },
    [message, modelList]
  )

  // 处理模型选择变化
  const handleModelChange = useCallback(
    (modelKey: string, modelId: string, modelName: string) => {
      form.setValue(modelKey as keyof FormValues, modelId, {
        shouldValidate: true,
      })
      if (modelId) {
        selectedModelRef.current[modelKey] = { id: modelId, name: modelName }
        // 更新配置名称，以便卡片立即显示
        setConfigModelNames((prev) => ({
          ...prev,
          [modelKey]: modelName,
        }))
      } else {
        delete selectedModelRef.current[modelKey]
        setConfigModelNames((prev) => ({
          ...prev,
          [modelKey]: '',
        }))
      }
    },
    [form]
  )

  return (
    <div className='flex h-full flex-col gap-6 overflow-auto p-6'>
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className='flex flex-col gap-6'
        >
          <div className='grid grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-4'>
            {MODEL_CONFIG_ITEMS.map((item) => (
              <ModelSelectCard
                key={item.id as string}
                item={item}
                modelList={modelList}
                selectedModelId={form.watch(item.id as keyof FormValues) || ''}
                configModelName={configModelNames[item.id as string] || ''}
                onModelChange={handleModelChange}
                form={form}
                t={t}
              />
            ))}
          </div>

          <div className='flex justify-end'>
            <Button type='submit' disabled={saving || loading}>
              {saving ? t('page.opManageCenter.modelVendor.knowledge.saving') : t('page.opManageCenter.modelVendor.knowledge.saveConfig')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
