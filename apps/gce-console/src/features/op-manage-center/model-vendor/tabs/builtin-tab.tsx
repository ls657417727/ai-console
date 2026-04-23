import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { type Resolver, type SubmitHandler, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  type BodyBatchDeleteBuiltinModelApiV1BuiltinModelBatchDeletePost,
  type BodyDeleteBuiltinModelApiV1BuiltinModelDeletePost,
  type BodyUpdateBuiltinModelStatusApiV1BuiltinModelStatusPost,
  type BuiltinModelCreateReq,
  type BuiltinModelResponse,
  type BuiltinModelUpdateReq,
  type ModelVendorResponse,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  builtinModelBatchDeletePost,
  builtinModelCreatePost,
  builtinModelDeletePost,
  builtinModelGetByIdByModelIdGet,
  builtinModelListGet,
  builtinModelStatusPost,
  builtinModelUpdatePost,
  modelVendorListGet,
} from '@/servers/api/atai-agent-platform/v1/v1'
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormRequiredLabel,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from '@gce/ui'
import { cn } from '@gce/ui/lib/utils'
import { Check, ChevronDown, HelpCircle, Plus } from 'lucide-react'
import { useConfirm } from '@/hooks/use-confirm'
import { useDict } from '@/hooks/use-dict'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import EmptyComp from '@/components/common/empty-comp'
import Table from '@/components/table'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import type { TableColumn } from '@/components/table/type'

type BuiltinModelFormValues = {
  vendorId: string
  name: string
  categories: string[]
  maxLength: string
  status: boolean
  description?: string
}

type BuiltinModelTableParams = {
  current?: number
  size?: number
  vendor_id?: string
  status?: string
}

const createModelFormSchema = (t: (key: string) => string) =>
  z.object({
    vendorId: z.string().min(1, t('page.opManageCenter.modelVendor.builtin.pleaseSelectServiceProvider')),
    name: z.string().trim().min(1, t('page.opManageCenter.modelVendor.builtin.pleaseInputModelName')),
    categories: z.array(z.string()).optional(),
    maxLength: z.string().min(1, t('page.opManageCenter.modelVendor.builtin.pleaseSelectContextLength')),
    status: z.boolean(),
    description: z.string().max(100, t('page.opManageCenter.modelVendor.builtin.modelDescriptionMaxLength')).optional(),
  })

export function BuiltinTab() {
  const { t } = useTranslation()
  const { toast, message } = useToast()
  const { confirm } = useConfirm()
  const toastRef = useRef(toast)

  useEffect(() => {
    toastRef.current = toast
  }, [toast])

  const modelFormSchema = useMemo(() => createModelFormSchema(t), [t])

  const [modelDialogOpen, setModelDialogOpen] = useState(false)
  const [modelDialogMode, setModelDialogMode] = useState<'create' | 'edit'>(
    'create'
  )
  const [modelSaving, setModelSaving] = useState(false)
  const [editingModel, setEditingModel] = useState<BuiltinModelResponse | null>(
    null
  )
  const [vendorList, setVendorList] = useState<ModelVendorResponse[]>([])
  const [selectedModels, setSelectedModels] = useState<BuiltinModelResponse[]>(
    []
  )
  const [isCustomContextLength, setIsCustomContextLength] = useState(false)

  const modelForm = useForm<BuiltinModelFormValues>({
    resolver: zodResolver(modelFormSchema) as Resolver<BuiltinModelFormValues>,
    defaultValues: {
      vendorId: '',
      name: '',
      categories: [],
      maxLength: '',
      status: true,
      description: '',
    },
    mode: 'onChange',
  })

  const defaultParams = useMemo<BuiltinModelTableParams>(
    () => ({
      current: 1,
      size: 10,
      vendor_id: undefined,
      status: undefined,
    }),
    []
  )

  const normalizeListParams = useCallback((params: BuiltinModelTableParams) => {
    const statusValue = params.status ? Number(params.status) : undefined
    const vendorValue = params.vendor_id ? Number(params.vendor_id) : undefined
    return {
      status: Number.isNaN(statusValue) ? undefined : statusValue,
      vendor_id: Number.isNaN(vendorValue) ? undefined : vendorValue,
    }
  }, [])

  const fetchBuiltinModels = useCallback(
    async (params: BuiltinModelTableParams) => {
      const { current = 1, size = 10 } = params
      const listParams = normalizeListParams(params)
      const { data, error } = await builtinModelListGet(listParams)
      const source = data || []
      const start = (current - 1) * size
      const content = source.slice(start, start + size)
      return {
        data: {
          content,
          page: {
            total: source.length,
          },
        },
        error,
      }
    },
    [normalizeListParams]
  )

  const {
    data: modelData,
    loading,
    pagination,
    search,
    reset,
    reload,
    setData,
    setSearchParams,
  } = useTable({
    apiFn: fetchBuiltinModels,
    apiParams: defaultParams,
  })

  const { data: modelTypeOptions, dataMap: modelTypeMap } =
    useDict('model_type')
  const { data: contextLengthOptions } = useDict('context_length')

  const modelSearchOptions = useMemo<
    TableFormSearchConfig<BuiltinModelTableParams>
  >(
    () => ({
      searchFields: [
        {
          label: t('page.opManageCenter.modelVendor.builtin.serviceProvider'),
          key: 'vendor_id',
          type: 'select',
          placeholder: t('page.opManageCenter.modelVendor.builtin.pleaseSelectServiceProvider'),
          options: vendorList.map((vendor) => ({
            label: vendor.name || '-',
            value: String(vendor.id),
          })),
        },
        {
          label: t('common.status'),
          key: 'status',
          type: 'select',
          placeholder: t('common.pleaseSelect'),
          options: [
            { label: t('common.enable'), value: '1' },
            { label: t('common.disable'), value: '0' },
          ],
        },
      ],
    }),
    [vendorList, t]
  )

  const selectedIds = useMemo(
    () => selectedModels.map((item) => item.id),
    [selectedModels]
  )
  const selectedKeys = useMemo(
    () => selectedIds.map((id) => String(id)),
    [selectedIds]
  )

  const loadVendors = useCallback(async () => {
    const { data, error } = await modelVendorListGet({})
    if (!error && data) {
      setVendorList(data)
      return
    }
    toastRef.current.error(t('page.opManageCenter.modelVendor.builtin.getVendorListFailed'))
  }, [t])

  useEffect(() => {
    loadVendors()
  }, [loadVendors])

  useEffect(() => {
    setSelectedModels([])
  }, [modelData])

  const openCreateModelDialog = useCallback(() => {
    setModelDialogMode('create')
    setEditingModel(null)
    setIsCustomContextLength(false)
    modelForm.reset({
      vendorId: '',
      name: '',
      categories: [],
      maxLength: '',
      status: true,
      description: '',
    })
    setModelDialogOpen(true)
  }, [modelForm])

  const openEditModelDialog = useCallback(
    async (model: BuiltinModelResponse) => {
      setModelDialogMode('edit')
      setEditingModel(model)
      const contextLengthValues = contextLengthOptions.map((opt) => opt.value)
      const isCustom = model.maxLength ? !contextLengthValues.includes(model.maxLength) : false
      setIsCustomContextLength(isCustom)
      modelForm.reset({
        vendorId: String(model.vendorId),
        name: model.name,
        categories: model.categories || [],
        maxLength: model.maxLength ?? '',
        status: model.status === 1,
        description: model.description ?? '',
      })
      setModelDialogOpen(true)
      const { data, error } = await builtinModelGetByIdByModelIdGet(model.id)
      if (!error && data?.name) {
        modelForm.setValue('name', data.name, { shouldValidate: true })
        return
      }
      if (error) {
        toast.error(t('page.opManageCenter.modelVendor.builtin.getModelInfoFailed'))
      }
    },
    [contextLengthOptions, modelForm, toast, t]
  )

  const submitModel: SubmitHandler<BuiltinModelFormValues> = useCallback(
    async (values) => {
      const vendorId = Number(values.vendorId)
      if (!vendorId) {
        toast.error(t('page.opManageCenter.modelVendor.builtin.pleaseSelectServiceProvider'))
        return
      }

      const categories = values.categories?.length
        ? values.categories
        : undefined
      const statusValue = values.status ? 1 : 0

      setModelSaving(true)
      try {
        if (modelDialogMode === 'create') {
          const createReq: BuiltinModelCreateReq = {
            vendorId,
            name: values.name.trim(),
            description: values.description?.trim() || undefined,
            categories,
            maxLength: values.maxLength,
            status: statusValue,
          }
          const { error } = await builtinModelCreatePost(createReq)
          if (error) {
            toast.error(t('page.opManageCenter.modelVendor.builtin.createFailed'))
            return
          }
          message({ description: t('page.opManageCenter.modelVendor.builtin.createSuccess'), variant: 'success' })
          setModelDialogOpen(false)
          reload()
          return
        }

        if (editingModel) {
          const updateReq: BuiltinModelUpdateReq = {
            id: editingModel.id,
            vendorId,
            name: values.name.trim(),
            description: values.description?.trim() || undefined,
            categories,
            maxLength: values.maxLength,
            status: statusValue,
          }
          const { error } = await builtinModelUpdatePost(updateReq)
          if (error) {
            toast.error(t('page.opManageCenter.modelVendor.builtin.updateFailed'))
            return
          }
          message({ description: t('page.opManageCenter.modelVendor.builtin.updateSuccess'), variant: 'success' })
          setModelDialogOpen(false)
          reload()
        }
      } finally {
        setModelSaving(false)
      }
    },
    [editingModel, message, modelDialogMode, reload, toast, t]
  )

  const handleStatusChange = useCallback(
    async (model: BuiltinModelResponse, checked: boolean) => {
      const payload: BodyUpdateBuiltinModelStatusApiV1BuiltinModelStatusPost = {
        model_id: model.id,
        status: checked ? 1 : 0,
      }
      const { error } = await builtinModelStatusPost(payload)
      if (error) {
        toast.error(t('page.opManageCenter.modelVendor.builtin.updateFailed'))
        return
      }
      setData((prev) =>
        prev.map((item) =>
          item.id === model.id ? { ...item, status: payload.status } : item
        )
      )
      message({ description: t('common.operateSuccess'), variant: 'success' })
    },
    [message, setData, toast, t]
  )

  const deleteModel = useCallback(
    (model: BuiltinModelResponse) => {
      confirm({
        desc: t('page.opManageCenter.modelVendor.builtin.confirmDeleteModel'),
        destructive: true,
        async onOk() {
          const payload: BodyDeleteBuiltinModelApiV1BuiltinModelDeletePost = {
            model_id: model.id,
          }
          const { error } = await builtinModelDeletePost(payload)
          if (error) {
            toast.error(t('page.opManageCenter.modelVendor.builtin.deleteFailed'))
            return
          }
          message({ description: t('page.opManageCenter.modelVendor.builtin.deleteSuccess'), variant: 'success' })
          reload()
        },
      })
    },
    [confirm, message, reload, toast, t]
  )

  const handleBatchDelete = useCallback(() => {
    if (!selectedIds.length) {
      toast.error(t('page.opManageCenter.modelVendor.builtin.pleaseSelectModelsToDelete'))
      return
    }
    confirm({
      desc: t('page.opManageCenter.modelVendor.builtin.confirmBatchDeleteModels'),
      destructive: true,
      async onOk() {
        const payload: BodyBatchDeleteBuiltinModelApiV1BuiltinModelBatchDeletePost =
        {
          model_ids: selectedIds,
        }
        const { error } = await builtinModelBatchDeletePost(payload)
        if (error) {
          toast.error(t('page.opManageCenter.modelVendor.builtin.deleteFailed'))
          return
        }
        message({ description: t('page.opManageCenter.modelVendor.builtin.deleteSuccess'), variant: 'success' })
        reload()
      },
    })
  }, [confirm, message, reload, selectedIds, toast, t])

  const modelColumns = useMemo<TableColumn<BuiltinModelResponse>[]>(
    () => [
      {
        key: 'vendorName',
        title: t('page.opManageCenter.modelVendor.builtin.serviceProvider'),
        dataIndex: 'vendorName',
        width: 160,
      },
      {
        key: 'name',
        title: t('page.opManageCenter.modelVendor.builtin.modelName'),
        dataIndex: 'name',
        width: 180,
      },
      {
        key: 'categories',
        title: t('page.opManageCenter.modelVendor.builtin.modelCategory'),
        dataIndex: 'categories',
        width: 140,
        render: (value?: string[]) => {
          if (!value || value.length === 0) return '-'
          return value.map((v) => modelTypeMap[v]?.label || v).join(' / ')
        },
      },
      {
        key: 'maxLength',
        title: t('page.opManageCenter.modelVendor.builtin.contextLength'),
        dataIndex: 'maxLength',
        width: 140,
        render: (value?: string) => value || '-',
      },
      {
        key: 'status',
        title: t('common.status'),
        dataIndex: 'status',
        width: 160,
        render: (value, record) => {
          if (!record) return null
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={value === 1}
                onCheckedChange={(checked) =>
                  handleStatusChange(record, checked)
                }
              />
              <span className='text-muted-foreground text-sm'>
                {value === 1 ? t('common.enable') : t('common.disable')}
              </span>
            </div>
          )
        },
      },
      {
        key: 'operate',
        title: t('common.operations'),
        dataIndex: 'operate',
        width: 220,
        fixed: 'right',
        render: (_value, record) => {
          if (!record) return null
          return (
            <div className='flex items-center gap-2'>
              <Button
                variant='outline'
                size='sm'
                onClick={() => openEditModelDialog(record)}
              >
                {t('common.edit')}
              </Button>
              <Button
                variant='outline'
                size='sm'
                onClick={() => deleteModel(record)}
              >
                {t('common.delete')}
              </Button>
            </div>
          )
        },
      },
    ],
    [deleteModel, handleStatusChange, modelTypeMap, openEditModelDialog, t]
  )

  return (
    <div className='flex flex-1 flex-col gap-4 overflow-hidden'>
      <div className='flex items-center justify-between gap-2'>
        <div className='text-muted-foreground flex items-center gap-2 text-sm'>
          <span>{t('page.opManageCenter.modelVendor.builtin.builtinModelList')}</span>
          <Popover>
            <PopoverTrigger asChild>
              <HelpCircle className='h-4 w-4 cursor-pointer' />
            </PopoverTrigger>
            <PopoverContent>
              <p className='text-sm'>
                {t('page.opManageCenter.modelVendor.builtin.listDescription')}
              </p>
            </PopoverContent>
          </Popover>
        </div>
        <div className='flex items-center gap-2'>
          <Button
            variant='outline'
            onClick={handleBatchDelete}
            disabled={!selectedIds.length}
          >
            {t('page.opManageCenter.modelVendor.builtin.batchDelete')}
          </Button>
          <Button className='gap-2' onClick={openCreateModelDialog}>
            <Plus className='h-4 w-4' />
            {t('page.opManageCenter.modelVendor.builtin.createModel')}
          </Button>
        </div>
      </div>

      <SearchForm
        options={modelSearchOptions}
        onSearch={search}
        onChange={setSearchParams}
        onReset={() => {
          reset()
          reload()
        }}
        loading={loading}
      />

      <Table
        loading={loading}
        data={modelData}
        columns={modelColumns}
        pagination={pagination}
        rowKey='id'
        rowSelection={{
          selectKeys: selectedKeys,
          onRowSelectionChange: setSelectedModels,
        }}
        emptyText={
          <EmptyComp title={t('page.opManageCenter.modelVendor.builtin.noBuiltinModels')} description='NO BUILTIN MODEL' />
        }
      />

      <DialogComp
        open={modelDialogOpen}
        setOpen={setModelDialogOpen}
        title={modelDialogMode === 'create' ? t('page.opManageCenter.modelVendor.builtin.createModel') : t('page.opManageCenter.modelVendor.builtin.editModel')}
        customFooterRender={() => (
          <div className='flex justify-end gap-2'>
            <Button variant='outline' onClick={() => setModelDialogOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button onClick={modelForm.handleSubmit(submitModel)}>
              {t('common.save')}
            </Button>
          </div>
        )}
      >
        <Form {...modelForm}>
          <div className='grid grid-cols-2 gap-4'>
            <FormField
              control={modelForm.control}
              name='vendorId'
              render={({ field }) => (
                <FormItem className='col-span-2'>
                  <FormRequiredLabel>{t('page.opManageCenter.modelVendor.builtin.serviceProvider')}</FormRequiredLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder={t('page.opManageCenter.modelVendor.builtin.pleaseSelectServiceProvider')} />
                      </SelectTrigger>
                      <SelectContent>
                        {vendorList.map((vendor) => (
                          <SelectItem key={vendor.id} value={String(vendor.id)}>
                            {vendor.name || '-'}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={modelForm.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormRequiredLabel>{t('page.opManageCenter.modelVendor.builtin.modelName')}</FormRequiredLabel>
                  <FormControl>
                    <Input placeholder={t('page.opManageCenter.modelVendor.builtin.pleaseInputModelName')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={modelForm.control}
              name='categories'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('page.opManageCenter.modelVendor.builtin.modelCategory')}</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant='outline'
                          type='button'
                          role='combobox'
                          className={cn(
                            'w-full min-w-[240px] justify-between text-left font-normal',
                            !field.value.length && 'text-muted-foreground'
                          )}
                        >
                          {field.value.length > 0
                            ? modelTypeOptions
                              .filter((option) =>
                                field.value.includes(option.value)
                              )
                              .map((option) => option.label)
                              .join(', ')
                            : t('page.opManageCenter.modelVendor.builtin.pleaseSelectModelCategory')}
                          <ChevronDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className='w-[300px] p-0' align='start'>
                      <Command>
                        <CommandInput placeholder={t('page.opManageCenter.modelVendor.builtin.searchCategory')} />
                        <CommandList>
                          <CommandEmpty>{t('page.opManageCenter.modelVendor.builtin.noCategoryFound')}</CommandEmpty>
                          <CommandGroup>
                            {modelTypeOptions.map((option) => (
                              <CommandItem
                                key={option.value}
                                value={option.value}
                                onSelect={() => {
                                  const isSelected = field.value.includes(
                                    option.value
                                  )
                                  if (isSelected) {
                                    field.onChange(
                                      field.value.filter(
                                        (v) => v !== option.value
                                      )
                                    )
                                  } else if (field.value.length < 3) {
                                    field.onChange([
                                      ...field.value,
                                      option.value,
                                    ])
                                  } else {
                                    toastRef.current.warning(
                                      t('page.opManageCenter.modelVendor.builtin.maxCategoryCount')
                                    )
                                  }
                                }}
                              >
                                <Check
                                  className={cn(
                                    'mr-2 h-4 w-4',
                                    field.value.includes(option.value)
                                      ? 'opacity-100'
                                      : 'opacity-0'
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
            />
            <FormField
              control={modelForm.control}
              name='maxLength'
              render={({ field }) => (
                <FormItem>
                  <FormRequiredLabel>{t('page.opManageCenter.modelVendor.builtin.contextLength')}</FormRequiredLabel>
                  <FormControl>
                    {isCustomContextLength ? (
                      <div className='flex items-center gap-2'>
                        <div className='relative flex-1'>
                          <Input
                            type='number'
                            min={0}
                            placeholder={t('page.opManageCenter.modelVendor.builtin.pleaseInputContextLength')}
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
                          {t('common.cancel')}
                        </Button>
                      </div>
                    ) : (
                      <Select
                        value={field.value}
                        onValueChange={(value) => {
                          if (value === '__custom__') {
                            setIsCustomContextLength(true)
                            field.onChange('')
                          } else {
                            field.onChange(value)
                          }
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={t('page.opManageCenter.modelVendor.builtin.pleaseSelectContextLength')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='__custom__'>
                            {t('page.opManageCenter.modelVendor.builtin.customContextLength')}
                          </SelectItem>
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
            />
            <FormField
              control={modelForm.control}
              name='status'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('common.status')}</FormLabel>
                  <FormControl>
                    <div className='flex items-center gap-2'>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                      <span className='text-muted-foreground text-sm'>
                        {field.value ? t('common.enable') : t('common.disable')}
                      </span>
                    </div>
                  </FormControl>
                </FormItem>
              )}
            />
            <FormField
              control={modelForm.control}
              name='description'
              render={({ field }) => (
                <FormItem className='col-span-2'>
                  <FormLabel>{t('page.opManageCenter.modelVendor.builtin.modelDescription')}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('page.opManageCenter.modelVendor.builtin.pleaseInputModelDescription')}
                      {...field}
                      maxLength={100}
                    />
                  </FormControl>
                  <div className='flex justify-end'>
                    <span>{field.value?.length || 0}/100</span>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </Form>
      </DialogComp>
    </div>
  )
}
