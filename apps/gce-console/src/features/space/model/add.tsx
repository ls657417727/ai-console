import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { getImageUrlById } from '@/lib/utils'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  SelectGroup,
} from '@gce/ui'
import EmptyComp from '@/components/common/empty-comp'
import { cn } from '@gce/ui/lib/utils'
import { useToast } from '@/hooks/use-toast'
import { useDict } from '@/hooks/use-dict'
import { builtinModelListGet, type BuiltinModelResponse } from '@/servers'
import { llmAddLlmModelPost, llmGetModelDetailGet, llmUpdateLlmModelPost, modelVendorListGet } from '@/servers/api/atai-agent-platform/v1/v1'
import type { LLMServerCreateReq, LLMServerUpdateReq, LLMModelDetailInfo } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import BreadcrumbComp from '@/components/breadcrumb'
import { TableLayout } from '@/components/table/table-layout'
import Table from '@/components/table'
import RequiredLabel from '@/components/data-table/required-label'
import Card from '@/components/common/card'
import { ViewLayout } from '@/components/layout/view-layout'
import FixedActionBar from '@/components/common/fixed-action-bar'

interface ModelParam {
  id: string
  name: string
  description: string
  paramType: string
  range: string
  defaultValue: string
  isCustom: boolean
}

type ModelFormValues = {
  modelName: string
  accessModelId: string
  customAccessModelName: string
  description?: string
  vendorId: string
  modelType: string[]
  config: {
    openai_api_base: string
    openai_api_key: string
    maxLength: string
  }
}

type ModelDetail = Omit<LLMModelDetailInfo, 'modelType'> & {
  modelType?: string | string[]
  vendorId?: number
  maxLength?: string
  config?: {
    openai_api_base?: string
    openai_api_key?: string
  }
}

export default function SpaceModelAdd() {
  const CUSTOM_ACCESS_MODEL_VALUE = '__custom_access_model__'
  const navigate = useNavigate()
  const { t } = useTranslation('space')
  const search = useSearch({ from: '/_authenticated/space/model/add' })
  const { source = 1, mode, modelId, serverId } = search as {
    source?: number
    mode?: string
    modelId?: number | string
    serverId?: number | string
  }
  const isEditMode = mode === 'edit'
  const { toast } = useToast()
  const toastRef = useRef(toast)
  useEffect(() => {
    toastRef.current = toast
  }, [toast])

  const [submitting, setSubmitting] = useState(false)
  const [builtinModels, setBuiltinModels] = useState<BuiltinModelResponse[]>([])
  const [vendorOptions, setVendorOptions] = useState<Array<{ id: number; name: string; icon?: string }>>([])
  const [vendorIconUrl, setVendorIconUrl] = useState('')
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailData, setDetailData] = useState<ModelDetail | null>(null)
  const [isCustomContextLength, setIsCustomContextLength] = useState(false)
  const [isCustomAccessModel, setIsCustomAccessModel] = useState(false)

  const presetParams = useMemo(() => [
    {
      name: 'temperature',
      type: 'float',
      description: t('model.paramPresets.temperature'),
      range: '0-2',
      default: '1',
    },
    { name: 'top_p', type: 'float', description: t('model.paramPresets.topP'), range: '0-1', default: '0.7' },
    {
      name: 'max_tokens',
      type: 'int',
      description: t('model.paramPresets.maxTokens'),
      range: '1-4096',
      default: '1024',
    },
  ], [t])

  const [params, setParams] = useState<ModelParam[]>([
    { id: '1', name: '', description: '', paramType: '', range: '', defaultValue: '', isCustom: false },
  ])

  // 字典数据
  const { data: modelTypeOptions } = useDict('model_type')
  const { data: contextLengthOptions } = useDict('context_length')

  const contextLengthValues = useMemo(
    () => contextLengthOptions.map((opt) => opt.value),
    [contextLengthOptions]
  )

  const form = useForm<ModelFormValues>({
    mode: 'onBlur',
    defaultValues: {
      modelName: '',
      accessModelId: '',
      customAccessModelName: '',
      description: '',
      vendorId: '',
      modelType: [],
      config: {
        openai_api_base: '',
        openai_api_key: '',
        maxLength: '',
      },
    },
  })

  const breadcrumbList = [
    { name: t('model.title'), to: '/space/model' },
    { name: isEditMode ? t('model.editTitle') : t('model.addTitle'), to: '/space/model/add' },
  ]

  const formId = 'space-model-add-form'

  useEffect(() => {
    let active = true
    const loadVendors = async () => {
      const { data } = await modelVendorListGet({ status: 1 })
      if (!active) return
      if (data) {
        setVendorOptions(data.map((vendor) => ({ id: vendor.id, name: vendor.name, icon: vendor.icon })))
      }
    }
    loadVendors()
    return () => {
      active = false
    }
  }, [])

  const selectedVendorId = form.watch('vendorId')
  const selectedAccessModelId = form.watch('accessModelId')

  const filteredBuiltinModels = useMemo(() => {
    return builtinModels.filter((model) => {
      return !selectedVendorId || String(model.vendorId) === selectedVendorId
    })
  }, [builtinModels, selectedVendorId])

  const selectedBuiltinModel = useMemo(
    () => filteredBuiltinModels.find((model) => String(model.id) === selectedAccessModelId),
    [filteredBuiltinModels, selectedAccessModelId]
  )

  // 加载厂商图标
  useEffect(() => {
    const loadVendorIcon = async () => {
      if (!selectedVendorId) {
        setVendorIconUrl('')
        return
      }
      const vendor = vendorOptions.find((v) => String(v.id) === selectedVendorId)
      if (vendor?.icon) {
        const url = await getImageUrlById(vendor.icon)
        setVendorIconUrl(url)
      } else {
        setVendorIconUrl('')
      }
    }
    loadVendorIcon()
  }, [selectedVendorId, vendorOptions])

  useEffect(() => {
    let active = true
    const loadBuiltinModels = async () => {
      const { data } = await builtinModelListGet({
        status: 1,
      })
      if (!active) return
      setBuiltinModels(data || [])
    }
    loadBuiltinModels()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!isEditMode) return
    let active = true
    const loadDetail = async () => {
      setDetailLoading(true)
      const { data, error } = await llmGetModelDetailGet({ model_id: Number(modelId) })
      if (!active) return
      if (!error && data) {
        setDetailData(data as ModelDetail)
      }
      setDetailLoading(false)
    }
    loadDetail()
    return () => {
      active = false
    }
  }, [isEditMode, modelId])

  useEffect(() => {
    if (!isEditMode || !detailData) return
    const modelName = detailData.modelName ?? ''
    const modelTypeValue = Array.isArray(detailData.modelType)
      ? detailData.modelType
      : detailData.modelType
        ? detailData.modelType.split(',').map((type) => type.trim()).filter(Boolean)
        : []
    const vendorIdValue = detailData.vendorId
      ? String(detailData.vendorId)
      : detailData.vendorName
        ? String(vendorOptions.find((vendor) => vendor.name === detailData.vendorName)?.id ?? '')
        : ''
    const matchedBuiltinModel = builtinModels.find((model) => {
      if (model.name !== modelName) return false
      if (!vendorIdValue) return true
      return String(model.vendorId) === vendorIdValue
    })
    const isCustomModel = !!modelName && !matchedBuiltinModel
    setIsCustomAccessModel(isCustomModel)
    form.reset({
      modelName,
      accessModelId: matchedBuiltinModel ? String(matchedBuiltinModel.id) : isCustomModel ? CUSTOM_ACCESS_MODEL_VALUE : '',
      customAccessModelName: isCustomModel ? modelName : '',
      description: detailData.description || '',
      vendorId: vendorIdValue,
      modelType: modelTypeValue,
      config: {
        openai_api_base: detailData.config?.openai_api_base || '',
        openai_api_key: detailData.config?.openai_api_key || '',
        maxLength: detailData?.maxLength || '',
      },
    })
    const maxLengthValue = detailData?.maxLength || ''
    const isCustom = maxLengthValue
      ? !contextLengthValues.includes(maxLengthValue)
      : false
    setIsCustomContextLength(isCustom)
  }, [CUSTOM_ACCESS_MODEL_VALUE, builtinModels, contextLengthValues, detailData, form, isEditMode, vendorOptions])

  useEffect(() => {
    if (!selectedVendorId) {
      setIsCustomAccessModel(false)
      form.setValue('accessModelId', '')
      form.setValue('modelName', '')
      return
    }

    if (selectedAccessModelId === CUSTOM_ACCESS_MODEL_VALUE) {
      setIsCustomAccessModel(true)
      form.setValue('modelName', form.getValues('customAccessModelName') || '')
      return
    }

    if (!selectedAccessModelId) return

    if (!selectedBuiltinModel) {
      form.setValue('accessModelId', '')
      form.setValue('modelName', '')
      return
    }

    setIsCustomAccessModel(false)
    if (form.getValues('modelName') !== selectedBuiltinModel.name) {
      form.setValue('modelName', selectedBuiltinModel.name)
    }
  }, [CUSTOM_ACCESS_MODEL_VALUE, form, selectedAccessModelId, selectedBuiltinModel, selectedVendorId])

  // 添加参数行
  const addParamRow = () => {
    setParams([
      ...params,
      { id: Date.now().toString(), name: '', description: '', paramType: '', range: '', defaultValue: '', isCustom: false },
    ])
  }

  // 删除参数行
  const deleteParamRow = (id: string) => {
    if (params.length <= 1) return
    setParams(params.filter(p => p.id !== id))
  }

  // 更新参数行
  const updateParamRow = (id: string, field: keyof ModelParam, value: string) => {
    setParams(params.map(p => {
      if (p.id !== id) return p
      if (field === 'name') {
        const preset = presetParams.find(pre => pre.name === value)
        if (preset) {
          return {
            ...p,
            name: value,
            isCustom: false,
            description: preset.description,
            paramType: preset.type,
            range: preset.range,
            defaultValue: preset.default,
          }
        }
        const isSelectingCustom = value === 'custom'
        if (isSelectingCustom) {
          return {
            ...p,
            name: '',
            isCustom: true,
            description: '',
            paramType: '',
            range: '',
            defaultValue: '',
          }
        }
        return {
          ...p,
          name: value,
        }
      }
      return { ...p, [field]: value }
    }))
  }

  // 提交表单
  const onSubmit = async (values: ModelFormValues) => {
    setSubmitting(true)
    try {
      let modelName = ''
      if (values.accessModelId === CUSTOM_ACCESS_MODEL_VALUE) {
        modelName = values.customAccessModelName?.trim() || ''
        if (!modelName) {
          toast.warning(t('model.accessModelCustomRequired'))
          return
        }
      } else {
        const selectedModel = builtinModels.find((model) => String(model.id) === values.accessModelId)
        modelName = selectedModel?.name || ''
        if (!modelName) {
          toast.warning(t('model.accessModelRequired'))
          return
        }
      }

      // 构建模型参数配置
      const configParams: Record<string, unknown> = {}
      params.forEach(p => {
        if (p.name && p.defaultValue) {
          let value: unknown = p.defaultValue
          if (p.paramType === 'int') {
            value = parseInt(p.defaultValue, 10)
          } else if (p.paramType === 'float') {
            value = parseFloat(p.defaultValue)
          }
          configParams[p.name] = value
        }
      })

      const modelTypes = values.modelType?.length ? values.modelType : undefined
      const maxLength = values.config.maxLength || undefined

      if (isEditMode) {
        const submitData: LLMServerUpdateReq = {
          id: Number(serverId),
          config: {
            openai_api_base: values.config.openai_api_base,
            openai_api_key: values.config.openai_api_key,
            ...configParams,
            ...(maxLength ? { maxLength } : {}),
          },
          model: {
            id: Number(modelId),
            modelName,
            description: values.description || undefined,
            modelType: modelTypes && modelTypes.length ? modelTypes : undefined,
          },
        }
        const { error } = await llmUpdateLlmModelPost(submitData)
        if (!error) {
          toast.success(t('model.editSuccess'))
          navigate({ to: '/space/model' })
        }
      } else {
        const submitData: LLMServerCreateReq = {
          vendorId: Number(values.vendorId),
          limitFlag: false,
          limit: 0,
          config: {
            openai_api_base: values.config.openai_api_base,
            openai_api_key: values.config.openai_api_key,
            ...configParams,
            ...(maxLength ? { maxLength } : {}),
          },
          model: {
            modelName,
            description: values.description || undefined,
            modelType: modelTypes && modelTypes.length ? modelTypes : undefined,
          },
          source,
        }
        const { error } = await llmAddLlmModelPost(submitData)
        if (!error) {
          toast.success(t('model.addSuccess'))
          navigate({ to: '/space/model' })
        }
      }
    } finally {
      setSubmitting(false)
    }
  }

  // 参数表格列定义
  const paramColumns: Array<{
    key: string
    dataIndex: keyof ModelParam | 'op'
    title: string
    render: (value: unknown, record?: ModelParam, index?: number) => React.ReactNode
  }> = [
      {
        key: 'name',
        dataIndex: 'name',
        title: t('model.param.name'),
        render: (_value, record) => {
          if (!record) return null
          if (record.isCustom) {
            return (
              <Input
                className='h-8'
                id={`param-name-${record.id}`}
                name={`param-name-${record.id}`}
                value={record.name}
                onChange={(e) => updateParamRow(record.id, 'name', e.target.value)}
                placeholder={t('model.inputPlaceholder')}
              />
            )
          }
          return (
            <Select
              value={record.name || ''}
              onValueChange={(value) => updateParamRow(record.id, 'name', value)}
            >
              <SelectTrigger className='h-8 w-full'>
                <SelectValue placeholder={t('model.selectPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='custom'>{t('model.custom')}</SelectItem>
                {presetParams.map(preset => (
                  <SelectItem key={preset.name} value={preset.name}>{preset.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        },
      },
      {
        key: 'description',
        dataIndex: 'description',
        title: t('model.param.description'),
        render: (_value, record) => (
          <Input
            className='h-8'
            id={`param-desc-${record?.id}`}
            name={`param-desc-${record?.id}`}
            value={record?.description || ''}
            onChange={(e) => record && updateParamRow(record.id, 'description', e.target.value)}
            placeholder={t('model.inputPlaceholder')}
          />
        ),
      },
      {
        key: 'paramType',
        dataIndex: 'paramType',
        title: t('model.param.type'),
        render: (_value, record) => (
          <Input
            className='h-8'
            id={`param-type-${record?.id}`}
            name={`param-type-${record?.id}`}
            value={record?.paramType || ''}
            onChange={(e) => record && updateParamRow(record.id, 'paramType', e.target.value)}
            placeholder={t('model.inputPlaceholder')}
          />
        ),
      },
      {
        key: 'range',
        dataIndex: 'range',
        title: t('model.param.range'),
        render: (_value, record) => (
          <Input
            className='h-8'
            id={`param-range-${record?.id}`}
            name={`param-range-${record?.id}`}
            value={record?.range || ''}
            onChange={(e) => record && updateParamRow(record.id, 'range', e.target.value)}
            placeholder={t('model.inputPlaceholder')}
          />
        ),
      },
      {
        key: 'defaultValue',
        dataIndex: 'defaultValue',
        title: t('model.param.defaultValue'),
        render: (_value, record) => (
          <Input
            className='h-8'
            id={`param-default-${record?.id}`}
            name={`param-default-${record?.id}`}
            value={record?.defaultValue || ''}
            onChange={(e) => record && updateParamRow(record.id, 'defaultValue', e.target.value)}
            placeholder={t('model.inputPlaceholder')}
          />
        ),
      },
      {
        key: 'op',
        dataIndex: 'op',
        title: t('model.param.actions'),
        render: (_value, record) => (
          <Button
            type='button'
            variant='link'
            size='sm'
            className='h-auto p-0 text-primary'
            onClick={() => record && deleteParamRow(record.id)}
            disabled={params.length <= 1}
          >
            {t('model.param.delete')}
          </Button>
        ),
      },
    ]

  return (
    <ViewLayout header={<BreadcrumbComp className='mb-4' list={breadcrumbList} />}>
      <Form {...form}>
        <form id={formId} className='flex-1 overflow-y-auto pb-24' onSubmit={form.handleSubmit(onSubmit)}>
          <div className='grid grid-cols-2 gap-x-4'>
            <FormField
              control={form.control}
              name='modelName'
              render={({ field }) => (
                <FormItem className='mb-4'>
                  <div className='flex items-center justify-between mb-2'>
                    <FormLabel className="mb-0">{t('model.name')}</FormLabel>
                    {source === 2 && (
                      <Button variant='link' type='button' className='h-auto p-0 text-xs font-normal'>
                        {t('model.hostedAndFineTuned', '托管和微调模型')}
                      </Button>
                    )}
                  </div>
                  <FormControl>
                    <div className='flex items-center gap-3'>
                      <div className='w-9 h-9 rounded-sm bg-primary/10 border border-border/10 flex items-center justify-center shrink-0 overflow-hidden'>
                        {vendorIconUrl ? (
                          <img
                            src={vendorIconUrl}
                            alt=''
                            className='w-full h-full object-cover'
                          />
                        ) : (
                          <span className='text-sm font-semibold text-primary'>
                            {field.value ? field.value.slice(0, 1) : 'M'}
                          </span>
                        )}
                      </div>
                      <Input
                        value={field.value || ''}
                        readOnly
                        disabled
                        placeholder={t('model.nameDisplayHint')}
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='description'
              render={({ field }) => (
                <FormItem className='mb-4'>
                  <FormLabel>{t('model.description')}</FormLabel>
                  <FormControl>
                    <Textarea rows={4} placeholder={t('model.inputPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='vendorId'
              render={({ field }) => (
                <FormItem className='mb-4'>
                  <RequiredLabel>{t('model.vendor')}</RequiredLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder={t('model.selectPlaceholder')} />
                      </SelectTrigger>
                      <SelectContent>
                        {vendorOptions.map((vendor) => (
                          <SelectItem key={vendor.id} value={String(vendor.id)}>
                            {vendor.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              rules={{ required: t('model.vendorRequired') }}
            />

            <FormField
              control={form.control}
              name='modelType'
              render={({ field }) => (
                <FormItem className='mb-4'>
                  <RequiredLabel>{t('model.type')}</RequiredLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant='outline'
                          type='button'
                          role='combobox'
                          className={cn(
                            'w-full justify-between',
                            !field.value?.length && 'text-muted-foreground'
                          )}
                        >
                          {field.value?.length > 0
                            ? modelTypeOptions
                              .filter((option) => field.value.includes(option.value))
                              .map((option) => option.label)
                              .join(', ')
                            : t('model.typeRequired')}
                          <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className='w-[300px] p-0' align='start'>
                      <Command>
                        <CommandInput placeholder={t('model.typeSearchPlaceholder')} />
                        <CommandList>
                          <CommandEmpty>{t('model.typeEmpty')}</CommandEmpty>
                          <CommandGroup>
                            {modelTypeOptions.map((option) => (
                              <CommandItem
                                key={option.value}
                                value={option.value}
                                onSelect={() => {
                                  const currentValue = field.value || []
                                  const isSelected = currentValue.includes(option.value)
                                  if (isSelected) {
                                    field.onChange(currentValue.filter((v) => v !== option.value))
                                  } else if (currentValue.length < 3) {
                                    field.onChange([...currentValue, option.value])
                                  } else {
                                    toastRef.current.warning(t('model.typeLimit'))
                                  }
                                }}
                              >
                                <Check
                                  className={cn(
                                    'mr-2 h-4 w-4',
                                    field.value?.includes(option.value) ? 'opacity-100' : 'opacity-0'
                                  )}
                                />
                                {option.label}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
              rules={{ required: t('model.typeRequired') }}
            />
            <FormField
              control={form.control}
              name='accessModelId'
              render={({ field }) => (
                <FormItem className='mb-4'>
                  <RequiredLabel>{t('model.accessModel')}</RequiredLabel>
                  <FormControl>
                    {isCustomAccessModel ? (
                      <div className='flex items-center gap-2'>
                        <Input
                          placeholder={t('model.accessModelCustomPlaceholder')}
                          value={form.watch('customAccessModelName') || ''}
                          onChange={(e) => {
                            const nextValue = e.target.value
                            form.setValue('customAccessModelName', nextValue, { shouldValidate: true })
                            form.setValue('modelName', nextValue, { shouldValidate: true })
                          }}
                        />
                        <Button
                          type='button'
                          variant='outline'
                          onClick={() => {
                            setIsCustomAccessModel(false)
                            field.onChange('')
                            form.setValue('modelName', '')
                          }}
                        >
                          {t('cancel')}
                        </Button>
                      </div>
                    ) : (
                      <Select
                        value={field.value}
                        onValueChange={(value) => {
                          if (value === CUSTOM_ACCESS_MODEL_VALUE) {
                            setIsCustomAccessModel(true)
                            field.onChange(value)
                            const customName = form.getValues('customAccessModelName') || ''
                            form.setValue('modelName', customName, { shouldValidate: true })
                            return
                          }

                          setIsCustomAccessModel(false)
                          field.onChange(value)
                          const currentModel = filteredBuiltinModels.find((model) => String(model.id) === value)
                          form.setValue('modelName', currentModel?.name || '')
                          form.setValue('modelType', currentModel?.categories || [])
                        }}
                        disabled={!selectedVendorId}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t('model.accessModelPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem value={CUSTOM_ACCESS_MODEL_VALUE}>{t('model.accessModelInputAdd')}</SelectItem>
                            {filteredBuiltinModels.length > 0 ? (
                              filteredBuiltinModels.map((model) => (
                                <SelectItem key={model.id} value={String(model.id)}>
                                  {model.name}
                                </SelectItem>
                              ))
                            ) : (
                              <div className='w-full text-xs flex justify-center items-center py-2'>
                                <EmptyComp size={40} />
                              </div>
                            )}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    )}
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              rules={{ required: t('model.accessModelRequired') }}
            />

            <FormField
              control={form.control}
              name='config.openai_api_base'
              render={({ field }) => (
                <FormItem className='mb-4'>
                  <RequiredLabel>{t('model.apiUrl')}</RequiredLabel>
                  <FormControl>
                    <Input placeholder={t('model.inputPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              rules={{
                required: t('model.apiUrlRequired'),
                pattern: {
                  value: /^(https?:\/\/)[\w\-._~:/?#[\]@!$&'()*+,;=]+$/,
                  message: t('model.apiUrlInvalid'),
                },
              }}
            />

            <FormField
              control={form.control}
              name='config.openai_api_key'
              render={({ field }) => (
                <FormItem className='mb-4'>
                  <RequiredLabel>{t('model.apiKey')}</RequiredLabel>
                  <FormControl>
                    <Input placeholder={t('model.inputPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              rules={{
                required: t('model.apiKeyRequired'),
                pattern: {
                  value: /^[^\u4e00-\u9fa5]+$/,
                  message: t('model.apiKeyInvalid'),
                },
              }}
            />

            <FormField
              control={form.control}
              name='config.maxLength'
              render={({ field }) => (
                <FormItem className='mb-4'>
                  <RequiredLabel>{t('model.contextLength')}</RequiredLabel>
                  <FormControl>
                    {isCustomContextLength ? (
                      <div className='flex items-center gap-2'>
                        <div className='relative flex-1'>
                          <Input
                            type='number'
                            min={0}
                            placeholder={t('model.inputPlaceholder')}
                            value={field.value ? field.value.replace(/k$/i, '') : ''}
                            onChange={(e) => {
                              const value = e.target.value
                              field.onChange(value ? `${value}k` : '')
                            }}
                            className='pr-8'
                          />
                          <span className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground'>k</span>
                        </div>
                        <Button
                          type='button'
                          variant='outline'
                          onClick={() => {
                            setIsCustomContextLength(false)
                            field.onChange('')
                          }}
                        >
                          {t('cancel')}
                        </Button>
                      </div>
                    ) : (
                      <Select
                        value={field.value}
                        onValueChange={(value) => {
                          if (value === '__custom__') {
                            setIsCustomContextLength(true)
                            field.onChange('')
                            return
                          }
                          setIsCustomContextLength(false)
                          field.onChange(value)
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t('model.contextLengthSelect')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='__custom__'>{t('model.custom')}</SelectItem>
                          {contextLengthOptions.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
              rules={{ required: t('model.contextLengthRequired') }}
            />
          </div>
          {/* 模型参数部分暂时隐藏 */}
          {/* <Card className='mt-4'>
            <div className='font-semibold mb-4'>{t('model.paramsTitle')}</div>
            <Table
              data={params}
              columns={paramColumns}
              rowKey='id'
              boxClassName='border-0'
            />
            <Button
              type='button'
              variant='outline'
              size='sm'
              className='mt-3'
              onClick={addParamRow}
            >
              {t('model.param.add')}
            </Button>
          </Card> */}
        </form>

      </Form>
      <FixedActionBar>
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate({ to: '/space/model' })}
          disabled={submitting}
        >
          {t('cancel')}
        </Button>
        <Button size="sm" type="submit" form={formId} disabled={submitting || detailLoading}>
          {submitting
            ? isEditMode
              ? t('model.saving')
              : t('model.submitting')
            : isEditMode
              ? t('model.save')
              : t('model.submit')}
        </Button>
      </FixedActionBar>
    </ViewLayout>
  )
}
