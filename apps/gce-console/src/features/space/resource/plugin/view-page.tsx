import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  RadioGroup,
  RadioGroupItem,
  Spinner,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import BreadcrumbComp from '@/components/breadcrumb'
import FixedActionBar from '@/components/common/fixed-action-bar'
import RequiredLabel from '@/components/data-table/required-label'
import MultiSelect from '@/components/select/multi-select'
import UploadImage from '@/components/upload/upload-image'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import DialogComp from '@/components/common/dialog'
import { useToast } from '@/hooks/use-toast'
import { useFilePreview } from '@/hooks/use-file-preview'
import { useAuth } from '@/context/auth-provider'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { useDict } from '@/hooks/use-dict'
import {
  assistantModelToolsAddPost,
  assistantModelToolsSchemaApiPost,
  assistantModelToolsSchemaMcpPost,
  assistantModelToolsTestApiPost,
  assistantModelToolsTestMcpPost,
  assistantModelToolsUpdatePost,
  type ModelToolsAddRequest,
  type ModelToolsDetailVO,
  type ModelToolsTestRequest,
  type ModelToolsTypeResponse,
} from '@/servers'
import { cachePluginDetail, readCachedPluginDetail } from './utils'
import { Plus } from 'lucide-react'
import { ViewLayout } from '@/components/layout/view-layout'

const buildAuthMethodOptions = (t: TFunction) => [
  { label: t('space:plugin.authMethod.none'), value: '0' },
  { label: t('space:plugin.authMethod.apiKey'), value: '1' },
]

const buildAuthTypeOptions = (t: TFunction) => [
  { label: t('space:plugin.authType.basic'), value: 'basic' },
  { label: t('space:plugin.authType.bearer'), value: 'bearer' },
  { label: t('space:plugin.authType.custom'), value: 'custom' },
]

const buildApiLocationOptions = (t: TFunction) => [
  { label: t('space:plugin.apiLocation.header'), value: 'header' },
  { label: t('space:plugin.apiLocation.query'), value: 'query' },
]

const buildTestTagConfig = (t: TFunction) => [
  { label: t('space:plugin.testTab.params'), value: 'params' },
  { label: t('space:plugin.testTab.json'), value: 'json' },
]

const buildFormSchema = (t: TFunction): z.ZodType<ModelToolsAddRequest, any, any> => z
  .object({
    name: z.string().trim().min(1, t('space:plugin.nameRequired')),
    description: z.string().trim().optional(),
    type: z.coerce.number(),
    tag_list: z.array(z.coerce.number()).min(1, t('space:plugin.typeRequired')),
    logo_file_id: z.string().trim().min(1, t('space:plugin.logoRequired')),
    server_host: z.string().trim().optional(),
    auth_method: z.coerce.number().optional(),
    auth_type: z.string().trim().optional(),
    api_key: z.string().trim().optional(),
    api_location: z.string().trim().optional(),
    parameter_name: z.string().trim().optional(),
    openapi_schema: z.string().optional(),
    extra: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    const authMethod = Number(val.auth_method ?? 0)
    const authType = val.auth_type?.trim()

    if (Number(val.type) === 1 && !val.openapi_schema?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['openapi_schema'],
        message: t('space:plugin.openapiSchemaRequired'),
      })
    }
    if (Number(val.type) === 2 && !val.extra?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['extra'],
        message: t('space:plugin.mcpServerConfigRequired'),
      })
    }
    if (authMethod === 1) {
      if (!authType) {
        ctx.addIssue({
          code: 'custom',
          path: ['auth_type'],
          message: t('space:plugin.authTypeRequired'),
        })
      }
      if (!val.api_key?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['api_key'],
          message: t('space:plugin.apiKeyRequired'),
        })
      }
      if (authType === 'custom') {
        if (!val.api_location?.trim()) {
          ctx.addIssue({
            code: 'custom',
            path: ['api_location'],
            message: t('space:plugin.apiLocationRequired'),
          })
        }
        if (!val.parameter_name?.trim()) {
          ctx.addIssue({
            code: 'custom',
            path: ['parameter_name'],
            message: t('space:plugin.parameterNameRequired'),
          })
        }
      }
    }
  })

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>

type ToolItem = ModelToolsDetailVO & {
  parsedExtra?: Record<string, any>
  method?: string
  path?: string
}

const getDefaultFormValues = (): FormValues => ({
  name: '',
  description: '',
  type: 1,
  tag_list: [],
  logo_file_id: '',
  server_host: '',
  auth_method: 0,
  auth_type: 'basic',
  api_key: '',
  api_location: '',
  parameter_name: '',
  openapi_schema: '',
  extra: '',
})

const parseJSON = (value?: unknown) => {
  if (!value) return undefined
  if (typeof value === 'object') return value as Record<string, any>
  try {
    return JSON.parse(String(value))
  } catch {
    return undefined
  }
}

const extractToolExtraInfo = (tool: ModelToolsDetailVO | ToolItem) => {
  const parsedExtra = {
    ...((tool as ToolItem).parsedExtra ?? parseJSON((tool as any).extra) ?? {}),
  }
  const method =
    (tool as ToolItem).method ||
    parsedExtra.method ||
    parsedExtra.httpMethod ||
    parsedExtra.methodType ||
    (tool as any).method
  const path =
    (tool as ToolItem).path ||
    parsedExtra.path ||
    parsedExtra.url ||
    parsedExtra.endpoint ||
    (tool as any).path

  if (method && !parsedExtra.method) parsedExtra.method = method
  if (path && !parsedExtra.path) parsedExtra.path = path

  return { parsedExtra, method, path }
}

const mapToolList = (list?: ModelToolsDetailVO[]): ToolItem[] => {
  if (!list) return []
  return list.map((tool) => {
    const { parsedExtra, method, path } = extractToolExtraInfo(tool)
    return {
      ...tool,
      parsedExtra,
      method,
      path,
    }
  })
}

const buildToolExtraPayload = (tool: ToolItem) => {
  const { parsedExtra, method, path } = extractToolExtraInfo(tool)
  const extraPayload = { ...parsedExtra }
  if (method) extraPayload.method = method
  if (path) extraPayload.path = path

  const hasExtraData = Object.keys(extraPayload).length > 0
  if (!hasExtraData && typeof tool.extra === 'string') return tool.extra
  if (!hasExtraData && tool.extra && typeof tool.extra === 'object') {
    try {
      return JSON.stringify(tool.extra)
    } catch {
      return undefined
    }
  }
  if (!hasExtraData) return undefined

  try {
    return JSON.stringify(extraPayload)
  } catch {
    return typeof tool.extra === 'string' ? tool.extra : undefined
  }
}

const buildTypeOptions = (t: TFunction) => [
  { label: t('space:plugin.type.apiTool'), value: 1 },
  { label: t('space:plugin.type.mcpService'), value: 2 },
]

type ApiParamField = {
  name: string
  required: boolean
  type?: string
  description?: string
}

const normalizeParamType = (type?: string) => (typeof type === 'string' ? type.trim().toLowerCase() : undefined)

const normalizeApiParams = (params?: ModelToolsDetailVO['api_params']): ApiParamField[] => {
  if (!Array.isArray(params)) return []
  return params
    .map((item) => {
      const param = item as Record<string, any>
      const name = param?.name || param?.key
      if (!name) return null
      const schema = param?.schema || {}
      const normalizedType = normalizeParamType(schema?.type || param?.type)
      return {
        name,
        required: Boolean(param?.required),
        type: normalizedType,
        description: param?.description || param?.desc,
      }
    })
    .filter(Boolean) as ApiParamField[]
}

const getTypePlaceholder = (t: TFunction, type?: string) => {
  if (type === 'boolean') return t('space:plugin.paramType.booleanPlaceholder')
  return t('space:plugin.paramType.placeholder', {
    type: type || t('space:plugin.paramType.default'),
  })
}

const getJsonDefaultValue = (type?: string) => {
  switch (normalizeParamType(type)) {
    case 'number':
    case 'integer':
      return 0
    case 'boolean':
      return false
    case 'array':
      return []
    case 'object':
      return {}
    default:
      return ''
  }
}

const buildFormDefaultValues = (fields: ApiParamField[]) =>
  fields.reduce<Record<string, string>>((acc, cur) => {
    acc[cur.name] = ''
    return acc
  }, {})

const buildJsonTemplateValues = (fields: ApiParamField[]) =>
  fields.reduce<Record<string, any>>((acc, cur) => {
    acc[cur.name] = cur.required ? getJsonDefaultValue(cur.type) : ''
    return acc
  }, {})

const preprocessString = (val: unknown) => {
  if (val === '' || val === undefined || val === null) return undefined
  if (typeof val === 'string') return val
  return String(val)
}

const preprocessNumber = (val: unknown) => {
  if (val === '' || val === undefined || val === null) return undefined
  if (typeof val === 'number') return val
  const num = Number(val)
  return Number.isNaN(num) ? val : num
}

const preprocessBoolean = (val: unknown) => {
  if (val === '' || val === undefined || val === null) return undefined
  if (typeof val === 'boolean') return val
  if (val === 'true' || val === '1' || val === 1) return true
  if (val === 'false' || val === '0' || val === 0) return false
  return val
}

const preprocessJsonValue = (val: unknown) => {
  if (val === '' || val === undefined || val === null) return undefined
  if (typeof val === 'string') {
    try {
      return JSON.parse(val)
    } catch {
      return val
    }
  }
  return val
}

const buildParamSchema = (fields: ApiParamField[], t: TFunction) => {
  const shape: Record<string, z.ZodTypeAny> = {}

  fields.forEach((field) => {
    const normalizedType = normalizeParamType(field.type)
    const message = getTypePlaceholder(t, normalizedType)
    let schema: z.ZodTypeAny

    const options = { message };

    switch (normalizedType) {
      case 'number':
        schema = z.preprocess(preprocessNumber, z.number(options))
        break
      case 'integer':
        schema = z.preprocess(preprocessNumber, z.number(options).int())
        break
      case 'boolean':
        schema = z.preprocess(preprocessBoolean, z.boolean(options))
        break
      case 'array':
        schema = z.preprocess(
          preprocessJsonValue,
          z.array(z.any(), options)
        )
        break
      case 'object':
        schema = z.preprocess(
          preprocessJsonValue,
          z.record(z.string(), z.any(), options)
        )
        break
      default:
        schema = z.preprocess(preprocessString, z.string(options))
        break
    }

    shape[field.name] = field.required ? schema : schema.optional()
  })

  return z.object(shape).passthrough()
}

const stringifyValueForForm = (value: any, type?: string) => {
  if (value === undefined || value === null) return ''
  const normalizedType = normalizeParamType(type)
  if (normalizedType === 'array' || normalizedType === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return ''
    }
  }
  return String(value)
}

const buildFormValuesFromData = (fields: ApiParamField[], data?: Record<string, any>) =>
  fields.reduce<Record<string, string>>((acc, cur) => {
    acc[cur.name] = stringifyValueForForm(data?.[cur.name], cur.type)
    return acc
  }, buildFormDefaultValues(fields))

const mergeTemplateWithValues = (fields: ApiParamField[], values?: Record<string, any>) => {
  const template = buildJsonTemplateValues(fields)
  fields.forEach((field) => {
    const val = values?.[field.name]
    if (val !== undefined) template[field.name] = val
  })
  return template
}

const cleanUndefinedParams = (params: Record<string, any>) => {
  const result: Record<string, any> = {}
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined) {
      result[key] = value
    }
  })
  return result
}

const formatJsonDisplay = (value: any) => {
  try {
    if (typeof value === 'string') {
      const parsed = JSON.parse(value)
      return JSON.stringify(parsed, null, 2)
    }
    return JSON.stringify(value ?? {}, null, 2)
  } catch {
    return String(value ?? '')
  }
}

export default function PluginViewPage() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/space/resource/plugin/' })
  const actionType = search?.actionType ?? 'create'
  const id = search?.id
  const isEditMode = actionType === 'edit' && !!id
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const authMethodOptions = useMemo(() => buildAuthMethodOptions(t), [t])
  const authTypeOptions = useMemo(() => buildAuthTypeOptions(t), [t])
  const apiLocationOptions = useMemo(() => buildApiLocationOptions(t), [t])
  const testTagConfig = useMemo(() => buildTestTagConfig(t), [t])
  const typeOptions = useMemo(() => buildTypeOptions(t), [t])
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const { activeSpace } = useAuth()
  const { data: tagOptions } = useDict('model_tools_tag')

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: getDefaultFormValues(),
  })

  const [toolList, setToolList] = useState<ToolItem[]>([])
  const {
    previewUrl: logoPreview,
    load: loadLogoPreview,
    setLocalFile: setLogoLocalFile,
    upload: uploadLogoFile,
    clear: clearLogoPreview,
  } = useFilePreview({
    onLoadError: (err) => {
      console.error('load logo failed', err)
    },
    onUploadError: () => {
      toast.error(t('space:plugin.uploadIconFailed'))
    },
  })
  const [schemaUrl, setSchemaUrl] = useState('')
  const [parseLoading, setParseLoading] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [testDialogOpen, setTestDialogOpen] = useState(false)
  const [currentTool, setCurrentTool] = useState<ToolItem | null>(null)
  const [testParams, setTestParams] = useState<string>('{}')
  const [testResult, setTestResult] = useState<string>('')
  const [testLoading, setTestLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(isEditMode)
  const [appliedDetailId, setAppliedDetailId] = useState<string | number | null>(null)
  const [hasAppliedDetail, setHasAppliedDetail] = useState(false)
  const [testTabsType, setTestTagType] = useState(() => testTagConfig[0].value)

  const testForm = useForm<Record<string, any>>({
    defaultValues: {},
  })

  const paramFields = useMemo(() => normalizeApiParams(currentTool?.api_params), [currentTool])
  const paramSchema = useMemo(() => buildParamSchema(paramFields, t), [paramFields, t])
  const testFormDefaults = useMemo(() => buildFormDefaultValues(paramFields), [paramFields])
  const testJsonTemplateValues = useMemo(() => buildJsonTemplateValues(paramFields), [paramFields])

  const cachedPluginDetail = useMemo(() => readCachedPluginDetail(id), [id])
  const pluginDetail = useMemo(() => cachedPluginDetail, [cachedPluginDetail])

  const currentType = form.watch('type')
  const authMethod = form.watch('auth_method')
  const authType = form.watch('auth_type')
  const authMethodValue = Number(authMethod ?? 0)
  const showAuthType = authMethodValue === 1
  const showApiKey = authMethodValue === 1 || authType === 'custom'
  const showCustomAuthFields = authType === 'custom' && authMethodValue !== 0

  const applyDetail = useCallback(
    (detail: ModelToolsTypeResponse) => {
      const tagList = ((detail as any).tag_list || (detail as any).tagList || []) as number[]
      const extraStr =
        typeof detail.extra === 'string'
          ? detail.extra
          : detail.extra
            ? JSON.stringify(detail.extra)
            : ''
      form.reset({
        name: detail.name || '',
        description: detail.description || '',
        type: Number(detail.type || 1),
        tag_list: tagList,
        logo_file_id: detail.logo_file_id || '',
        server_host: detail.server_host || '',
        auth_method: detail.auth_method,
        auth_type: detail.auth_type || 'basic',
        api_key: detail.api_key || '',
        api_location: detail.api_location || '',
        parameter_name: detail.parameter_name || '',
        openapi_schema: detail.openapi_schema || '',
        extra: extraStr,
      })
      setToolList(mapToolList(detail.children))

      const logoId = detail.logo_file_id
      if (logoId) {
        loadLogoPreview(logoId).then((ok) => {
          if (!ok) {
            form.setValue('logo_file_id', '')
          }
        })
      } else {
        clearLogoPreview()
      }
    },
    [clearLogoPreview, form, loadLogoPreview]
  )

  useEffect(() => {
    if (authMethodValue === 0) {
      form.setValue('auth_type', '')
      form.setValue('api_key', '')
      form.setValue('api_location', '')
      form.setValue('parameter_name', '')
    }
  }, [authMethodValue, form])

  useEffect(() => {
    if (isEditMode) {
      setDetailLoading(true)
      setAppliedDetailId(null)
      setHasAppliedDetail(false)
    }
  }, [id, isEditMode])

  useEffect(() => {
    if (isEditMode) return
    setDetailLoading(false)
    form.reset(getDefaultFormValues())
    setToolList([])
    clearLogoPreview()
    setSchemaUrl('')
  }, [clearLogoPreview, form, isEditMode])

  useEffect(() => {
    if (!isEditMode) return
    if (pluginDetail) {
      const detailId = pluginDetail.id ?? null
      if (hasAppliedDetail && (detailId === null || appliedDetailId === detailId)) {
        setDetailLoading(false)
        return
      }
      cachePluginDetail(pluginDetail)
      applyDetail(pluginDetail)
      if (detailId !== null) setAppliedDetailId(detailId)
      setHasAppliedDetail(true)
      setDetailLoading(false)
      return
    }
    setDetailLoading(false)
    toast.error(t('space:plugin.missingPluginData'))
    navigate({ to: '/space/resource', search: { type: 'plugin' } })
  }, [appliedDetailId, applyDetail, hasAppliedDetail, isEditMode, navigate, pluginDetail, toast])

  useEffect(() => {
    if (!testDialogOpen || !currentTool) return
    testForm.reset(testFormDefaults)
    testForm.clearErrors()
    setTestParams(JSON.stringify(testJsonTemplateValues, null, 2))
    setTestResult('')
    setTestTagType(testTagConfig[0].value)
  }, [currentTool, testDialogOpen, testForm, testFormDefaults, testJsonTemplateValues, testTagConfig])

  const applyParamErrors = useCallback(
    (issues: any[]) => {
      testForm.clearErrors()
      issues.forEach((issue) => {
        const pathName = issue.path?.[0]
        if (typeof pathName === 'string') {
          testForm.setError(pathName as any, { type: 'manual', message: issue.message })
        }
      })
    },
    [testForm]
  )

  const validateTestParams = useCallback(
    (rawParams: Record<string, any>, source: 'json' | 'params') => {
      const sanitized: Record<string, any> = { ...(rawParams || {}) }
      paramFields.forEach((field) => {
        if (field.required) return
        const val = sanitized[field.name]
        if (val === '' || val === undefined || val === null) {
          delete sanitized[field.name]
        }
      })
      const parsed = paramSchema.safeParse(sanitized)
      if (!parsed.success) {
        if (source === 'params') applyParamErrors(parsed.error.issues)
        toast.error(parsed.error.issues?.[0]?.message || t('space:plugin.testParamsInvalid'))
        return null
      }
      if (source === 'params') testForm.clearErrors()
      return cleanUndefinedParams(parsed.data)
    },
    [applyParamErrors, paramSchema, testForm, toast]
  )

  const handleTestTabChange = useCallback(
    (value: string) => {
      if (value === testTabsType) return
      if (value === 'json') {
        const formValues = testForm.getValues()
        const isFormEmpty = Object.values(formValues || {}).every(
          (item) => item === '' || item === undefined || item === null
        )
        if (isFormEmpty) {
          setTestParams(JSON.stringify(testJsonTemplateValues, null, 2))
        } else {
          const merged = mergeTemplateWithValues(paramFields, formValues)
          setTestParams(JSON.stringify(merged, null, 2))
        }
      } else {
        if (!testParams.trim()) {
          testForm.reset(testFormDefaults)
        } else {
          let parsedJson: Record<string, any> = {}
          try {
            parsedJson = JSON.parse(testParams)
          } catch (err) {
            testForm.reset(testFormDefaults)
            testForm.clearErrors()
            setTestTagType(value)
            return
          }
          testForm.reset(buildFormValuesFromData(paramFields, parsedJson))
        }
        testForm.clearErrors()
      }
      setTestTagType(value)
    },
    [
      paramFields,
      testForm,
      testFormDefaults,
      testJsonTemplateValues,
      testParams,
      testTabsType,
    ]
  )

  const uploadLogo = async (file: File | undefined) => {
    if (!file) return
    const fileId = await uploadLogoFile(file)
    if (!fileId) return
    form.setValue('logo_file_id', fileId)
    setLogoLocalFile(file)
    return fileId
  }

  const handleSchemaParse = async (mode: 'url' | 'content') => {
    const currentSchema = form.getValues('openapi_schema')
    if (mode === 'url' && !schemaUrl.trim()) {
      toast.error(t('space:plugin.openapiSchemaUrlRequired'))
      return
    }
    if (mode === 'content' && !currentSchema?.trim()) {
      toast.error(t('space:plugin.openapiSchemaContentRequired'))
      return
    }
    setParseLoading(true)
    const { data, error } = await assistantModelToolsSchemaApiPost({
      download_url: mode === 'url' ? schemaUrl.trim() : undefined,
      file_content: mode === 'content' ? currentSchema : undefined,
    })
    setParseLoading(false)
    if (error || !data) {
      return
    }
    applySchemaData(data)
  }

  const handleMcpParse = async () => {
    const currentSchema = form.getValues('openapi_schema')
    if (!currentSchema?.trim()) {
      toast.error(t('space:plugin.mcpConfigContentRequired'))
      return
    }
    setParseLoading(true)
    const { data, error } = await assistantModelToolsSchemaMcpPost({ file_content: currentSchema })
    setParseLoading(false)
    if (error || !data) {
      return
    }
    applySchemaData(data)
  }

  const applySchemaData = (data: ModelToolsTypeResponse) => {
    form.setValue('name', data.name || form.getValues('name'))
    form.setValue('description', data.description || form.getValues('description'))
    form.setValue('openapi_schema', data.openapi_schema || form.getValues('openapi_schema'))
    form.setValue('server_host', data.server_host || form.getValues('server_host'))
    form.setValue('auth_method', data.auth_method ?? form.getValues('auth_method'))
    form.setValue('auth_type', data.auth_type || form.getValues('auth_type'))
    form.setValue('api_location', data.api_location || form.getValues('api_location'))
    form.setValue('parameter_name', data.parameter_name || form.getValues('parameter_name'))
    form.setValue(
      'extra',
      typeof data.extra === 'string'
        ? data.extra
        : data.extra
          ? JSON.stringify(data.extra)
          : form.getValues('extra')
    )
    setToolList(mapToolList(data.children))
  }

  const breadcrumbList = [
    { name: t('space:resourceCenter'), to: '/space/resource?type=plugin' },
    {
      name: isEditMode ? t('space:plugin.editTitle') : t('space:plugin.createTitle'),
      to: '/space/resource/plugin',
    },
  ]

  const toolColumns: TableColumn<ToolItem>[] = useMemo(
    () => [
      {
        key: 'name',
        title: t('space:plugin.toolName'),
        dataIndex: 'name',
        width: 200,
        render: (value) => value || '-',
      },
      {
        key: 'desc',
        title: t('space:plugin.toolDescription'),
        dataIndex: 'desc',
        render: (value) => value || '-',
      },
      {
        key: 'method',
        title: t('space:plugin.toolMethod'),
        width: 150,
        dataIndex: 'method',
        render: (_value, record) => record?.method || '-',
      },
      {
        key: 'path',
        title: t('space:plugin.toolPath'),
        width: 150,
        dataIndex: 'path',
        render: (_value, record) => record?.path || '-',
      },
      {
        key: 'op',
        title: t('space:plugin.toolAction'),
        dataIndex: 'op',
        width: 120,
        render: (_value, record) => (
          <Button type='button' variant="link" size="sm" onClick={() => openTestDialog(record!)}>
            {t('space:plugin.toolTest')}
          </Button>
        ),
      },
    ],
    []
  )

  const onSubmit = async (values: FormValues) => {
    if (!activeSpace?.id) {
      toast.error(t('space:plugin.selectSpaceFirst'))
      return
    }
    if (!toolList.length) {
      toast.error(t('space:plugin.parseToolsFirst'))
      return
    }
    const payload = {
      ...values,
      type: Number(values.type),
      tag_list: values.tag_list.map((item: string) => Number(item)),
      logo_file_id: values.logo_file_id,
      space_id: activeSpace.id,
      openapi_schema: values.openapi_schema,
      extra: values.extra,
      children: toolList.map((tool) => ({
        name: tool.name,
        desc: tool.desc,
        tool_key: tool.tool_key,
        api_params: tool.api_params,
        extra: buildToolExtraPayload(tool),
      })),
    }
    setSubmitLoading(true)
    let res
    if (isEditMode) {
      res = await assistantModelToolsUpdatePost({
        ...payload,
        id: Number(id),
      })
    } else {
      res = await assistantModelToolsAddPost(payload)
    }
    setSubmitLoading(false)
    if (res?.error) return
    toast.success(isEditMode ? t('space:plugin.editSuccess') : t('space:plugin.createSuccess'))
    navigate({ to: '/space/resource', search: { type: 'plugin' } })
  }

  const openTestDialog = (tool: ToolItem) => {
    const { parsedExtra, method, path } = extractToolExtraInfo(tool)
    const normalizedTool = { ...tool, parsedExtra, method, path }
    setCurrentTool(normalizedTool)
    setTestResult('')
    setTestDialogOpen(true)
  }

  const handleRunTest = async () => {
    if (!currentTool) return
    const { method, path } = extractToolExtraInfo(currentTool)
    const toolExtra = buildToolExtraPayload(currentTool) ?? ''
    let paramsObj: Record<string, any> = {}
    if (testTabsType === 'json') {
      if (testParams.trim()) {
        let parsedJson: Record<string, any> = {}
        try {
          parsedJson = JSON.parse(testParams)
        } catch (err) {
          toast.error(t('space:plugin.testParamsJsonRequired'))
          return
        }
        const validated = validateTestParams(parsedJson, 'json')
        if (validated === null) return
        paramsObj = validated
      }
    } else {
      const validated = validateTestParams(testForm.getValues(), 'params')
      if (validated === null) return
      paramsObj = validated
    }
    const values = form.getValues()
    const payload: ModelToolsTestRequest = {
      server_host: values.server_host || undefined,
      openapi_schema: values.openapi_schema || undefined,
      extra: toolExtra,
      auth_method: values.auth_method,
      auth_type: values.auth_type,
      api_key: values.api_key,
      api_location: values.api_location,
      parameter_name: values.parameter_name,
      request_params: {
        ...paramsObj,
        path,
        method,
      },
    }
    setTestResult('')
    setTestLoading(true)
    const api = Number(values.type) === 2 ? assistantModelToolsTestMcpPost : assistantModelToolsTestApiPost
    const { data, error } = await api(payload)
    setTestLoading(false)
    if (error) return
    setTestResult(formatJsonDisplay(data))
  }

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  const disabled = detailLoading || submitLoading

  return (
    <ViewLayout header={<BreadcrumbComp list={breadcrumbList} className="mb-6" />}>
      <Form {...form}>
        <div className="mb-4">
          <Controller
            control={form.control}
            name="type"
            render={({ field }) => (
              <RadioGroup
                className="flex gap-4 w-full"
                value={String(field.value)}
                onValueChange={(value) => field.onChange(Number(value))}
                disabled={disabled}
              >
                {typeOptions.map((item) => (
                  <label key={item.value} className="flex flex-1 items-center gap-2 p-4 bg-layout rounded-xl">
                    <RadioGroupItem value={String(item.value)} id={`type-${item.value}`} />
                    <span>{item.label}</span>
                  </label>
                ))}
              </RadioGroup>
            )}
          />
        </div>
        <form id="plugin-form" onSubmit={form.handleSubmit(onSubmit)} className="pb-24">
          <SectionTitle title={t('space:plugin.section.basicInfo')} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <RequiredLabel>{t('space:plugin.field.name')}</RequiredLabel>
                  <FormControl>
                    <Input placeholder={t('space:plugin.placeholder.name')} disabled={disabled} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="tag_list"
              render={({ field }) => (
                <FormItem>
                  <RequiredLabel>{t('space:plugin.field.type')}</RequiredLabel>
                  <FormControl>
                    <MultiSelect
                      value={field.value.map((item: number) => String(item))}
                      options={tagOptions}
                      placeholder={t('space:plugin.placeholder.type')}
                      disabled={disabled}
                      onValueChange={(val) => field.onChange(val || [])}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel>{t('space:plugin.field.description')}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t('space:plugin.placeholder.description')}
                    rows={3}
                    disabled={disabled}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="logo_file_id"
            render={({ field }) => (
              <FormItem className="mt-4">
                <FormLabel className="mb-2 block">
                  <RequiredLabel>{t('space:plugin.field.logo')}</RequiredLabel>
                </FormLabel>
                <FormControl>
                  <UploadImage
                    value={logoPreview}
                    filekey="file"
                    accept={['png', 'jpg', 'jpeg', 'svg']}
                    onSuccess={async (_url: string, _fileName: string, files: File[]) => {
                      const file = files?.[0]
                      if (file) {
                        const fileId = await uploadLogo(file)
                        if (fileId) {
                          field.onChange(fileId)
                        }
                      } else {
                        clearLogoPreview()
                        form.setValue('logo_file_id', '')
                        field.onChange('')
                      }
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {
            Number(currentType) === 1 &&
            <>
              <SectionTitle title={t('space:plugin.section.auth')} className="mt-6" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="auth_method"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t('space:plugin.field.authType')}</FormLabel>
                      <FormControl>
                        <RadioGroup
                          className="flex gap-4"
                          value={String(field.value)}
                          onValueChange={(value) => field.onChange(Number(value))}
                          disabled={disabled}
                        >
                          {authMethodOptions.map((item) => (
                            <label key={item.value} className="flex items-center gap-2">
                              <RadioGroupItem value={item.value} id={item.value} />
                              <span>{item.label}</span>
                            </label>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                {showAuthType && (
                  <FormField
                    control={form.control}
                    name="auth_type"
                    render={({ field }) => (
                      <FormItem>
                        <RequiredLabel>Auth Type</RequiredLabel>
                        <FormControl>
                          <RadioGroup
                            className="flex gap-4"
                            value={String(field.value)}
                            onValueChange={(value) => field.onChange(value)}
                            disabled={disabled}
                          >
                            {authTypeOptions.map((item) => (
                              <label key={item.value} className="flex items-center gap-2">
                                <RadioGroupItem value={item.value} id={item.value} />
                                <span>{item.label}</span>
                              </label>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                {showApiKey && (
                  <FormField
                    control={form.control}
                    name="api_key"
                    render={({ field }) => (
                      <FormItem>
                        <RequiredLabel>API Key</RequiredLabel>
                        <FormControl>
                          <Input
                            placeholder={t('space:plugin.placeholder.apiKeyValue')}
                            disabled={disabled}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                {showCustomAuthFields && (
                  <FormField
                    control={form.control}
                    name="api_location"
                    render={({ field }) => (
                      <FormItem>
                        <RequiredLabel>{t('space:plugin.field.apiKeyLocation')}</RequiredLabel>
                        <FormControl>
                          <RadioGroup
                            className="flex gap-4"
                            value={String(field.value)}
                            onValueChange={(value) => field.onChange(value)}
                            disabled={disabled}
                          >
                            {apiLocationOptions.map((item) => (
                              <label key={item.value} className="flex items-center gap-2">
                                <RadioGroupItem value={item.value} id={item.value} />
                                <span>{item.label}</span>
                              </label>
                            ))}
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
                {showCustomAuthFields && (
                  <FormField
                    control={form.control}
                    name="parameter_name"
                    render={({ field }) => (
                      <FormItem>
                        <RequiredLabel>Parameter name</RequiredLabel>
                        <FormControl>
                          <Input
                            placeholder={t('space:plugin.placeholder.apiKeyName')}
                            disabled={disabled}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}
              </div>
            </>
          }

          {Number(currentType) === 1 && (
            <>
              <SectionTitle title="API Schema" className="mt-6" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <Input
                      placeholder={t('space:plugin.placeholder.schemaUrl')}
                      value={schemaUrl}
                      onChange={(e) => setSchemaUrl(e.target.value)}
                      disabled={parseLoading || disabled}
                    />
                    <Button variant="outline" disabled={parseLoading || disabled} onClick={() => handleSchemaParse('url')}>
                      {parseLoading ? <Spinner className="mr-1" /> : <Plus size={14} className="mr-1" />}
                      {t('space:plugin.importFromUrl')}
                    </Button>
                  </div>
                </div>
              </div>
              <FormField
                control={form.control}
                name="openapi_schema"
                render={({ field }) => (
                  <FormItem className="mt-4">
                    <RequiredLabel>OpenAPI Schema</RequiredLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t('space:plugin.placeholder.openapiSchema')}
                        className="min-h-[300px]"
                        disabled={disabled}
                        {...field}
                        onBlur={(e) => {
                          field.onBlur()
                          if (!e.target.value?.trim()) return
                          handleSchemaParse('content')
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}
          {Number(currentType) === 2 && (
            <>
              <SectionTitle title={t('space:plugin.section.mcpConfig')} className="mt-6" />
              <FormField
                control={form.control}
                name="openapi_schema"
                render={({ field }) => (
                  <FormItem>
                    <RequiredLabel>{t('space:plugin.field.mcpServerConfig')}</RequiredLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t('space:plugin.placeholder.mcpConfig')}
                        className="min-h-[300px]"
                        disabled={disabled}
                        {...field}
                        onBlur={(e) => {
                          field.onBlur()
                          if (!e.target.value?.trim()) return
                          handleMcpParse()
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}

          <SectionTitle title={t('space:plugin.section.tools')} className="mt-6" />
          <div className="mt-2">
            <Table
              data={toolList}
              columns={toolColumns}
              loading={detailLoading}
              rowKey="tool_key"
            />
          </div>
        </form>
      </Form>

      <FixedActionBar>
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate({ to: '/space/resource', search: { type: 'plugin' } })}
          disabled={submitLoading}
        >
          {t('space:cancel')}
        </Button>
        <Button size="sm" type="submit" form="plugin-form" disabled={submitLoading || detailLoading}>
          {submitLoading && <Spinner className="mr-1" />}
          {t('space:submit')}
        </Button>
      </FixedActionBar>

      <DialogComp
        open={testDialogOpen}
        setOpen={setTestDialogOpen}
        title={t('space:plugin.testDialogTitle', { name: currentTool?.name ?? '' })}
        className="w-[560px]"
        customFooterRender={() =>
          <div className='flex items-center w-full gap-2'>
            <Button variant="outline" className='flex-1' onClick={() => setTestDialogOpen(false)}>
              {t('space:cancel')}
            </Button>
            <Button className='flex-1' disabled={testLoading} onClick={handleRunTest}>
              {testLoading && <Spinner />}
              {t('space:plugin.run')}
            </Button>
          </div>
        }
      >
        <Tabs value={testTabsType} onValueChange={handleTestTabChange} className='w-full'>
          <TabsList className='w-full flex'>
            {testTagConfig.map((tab) => (
              <TabsTrigger className='flex-1' key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex flex-col gap-3 mt-3">
          {
            testTabsType === 'params' &&
            <Form {...testForm}>
              <div className="flex flex-col gap-3">
                {paramFields.length ? (
                  paramFields.map((param) => (
                    <FormField
                      key={param.name}
                      control={testForm.control}
                      name={param.name}
                      render={({ field }) => (
                        <FormItem>
                          {param.required ? (
                            <RequiredLabel>{param.name}</RequiredLabel>
                          ) : (
                            <FormLabel>{param.name}</FormLabel>
                          )}
                          {param.description && (
                            <div className="text-xs text-text-tertiary">{param.description}</div>
                          )}
                          <FormControl>
                            {param.type === 'object' || param.type === 'array' ? (
                              <Textarea
                                {...field}
                                placeholder={getTypePlaceholder(t, param.type)}
                                className="min-h-[100px]"
                                disabled={testLoading}
                              />
                            ) : (
                              <Input
                                {...field}
                                placeholder={getTypePlaceholder(t, param.type)}
                                disabled={testLoading}
                              />
                            )}
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))
                ) : (
                  <div className="text-sm text-text-tertiary">
                    {t('space:plugin.noEditableParams')}
                  </div>
                )}
              </div>
            </Form>
          }
          {
            testTabsType === 'json' &&
            <div>
              <span className="mb-2 block text-sm font-medium text-text-primary">
                {t('space:plugin.requestParamsJson')}
              </span>
              <Textarea
                value={testParams}
                onChange={(e) => setTestParams(e.target.value)}
                className="min-h-[180px]"
                placeholder='{"key":"value"}'
              />
            </div>
          }
          <div>
            <span className="mb-2 block text-sm font-medium text-text-primary">
              {t('space:plugin.responseResult')}
            </span>
            <Textarea
              value={testResult}
              readOnly
              className="min-h-[200px] font-mono"
              placeholder={t('space:plugin.testResultPlaceholder')}
            />
          </div>
        </div>
      </DialogComp>
    </ViewLayout>
  )
}
