import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@gce/ui'
import Tag, { type TagType } from '@gce/ui/custom/tag'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import EmptyComp from '@/components/common/empty-comp'
import RequiredLabel from '@/components/data-table/required-label'
import DialogComp from '@/components/common/dialog'
import { useToast } from '@/hooks/use-toast'
import { useFilePreview } from '@/hooks/use-file-preview'
import { useDict } from '@/hooks/use-dict'
import BookIcon from '@/assets/imgs/book-icon.png'
import {
  assistantModelToolsTestApiPost,
  assistantModelToolsTestMcpPost,
  type ModelToolsDetailVO,
  type ModelToolsSquareResponse,
  type ModelToolsTestRequest,
} from '@/servers'
import { readCachedPluginDetail } from '@/features/space/resource/plugin/utils'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ArrowLeft, BrainCircuit, LaptopMinimalCheck, RotateCwSquare, ToolCase } from 'lucide-react'
import dayjs from 'dayjs'
import { ViewLayout } from '@/components/layout/view-layout'

const buildTestTagConfig = (t: TFunction) => [
  { label: t('plugin.testTab.params'), value: 'params' },
  { label: t('plugin.testTab.json'), value: 'json' },
]

type ApiParamField = {
  name: string
  required: boolean
  type?: string
  description?: string
}

type ToolItem = ModelToolsDetailVO & {
  parsedExtra?: Record<string, any>
  method?: string
  path?: string
}

type StatusTagProps = {
  label: string
  type: TagType
}

type BuildTagOptions = {
  positive: string
  negative: string
}

type BuildTagTypes = {
  positiveType?: TagType
  negativeType?: TagType
}

const normalizeBoolean = (value: any) => {
  if (value === undefined || value === null || value === '') return undefined

  if (value === true || value === 'true' || value === 1 || value === '1') return true
  if (value === false || value === 'false' || value === 0 || value === '0') return false

  return Boolean(value)
}

const buildTag = (value: any, labels: BuildTagOptions, types: BuildTagTypes) => {
  const boolValue = normalizeBoolean(value)
  if (boolValue === undefined) {
    return { label: '', type: 'default' as TagType }
  }
  return boolValue
    ? { label: labels.positive, type: (types.positiveType || 'primary') as TagType }
    : { label: labels.negative, type: (types.negativeType || 'default') as TagType }
}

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
  if (type === 'boolean') return t('plugin.paramType.booleanPlaceholder')
  return t('plugin.paramType.placeholder', {
    type: type || t('plugin.paramType.default'),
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

    const options = { message }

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
        schema = z.preprocess(preprocessJsonValue, z.array(z.any(), options))
        break
      case 'object':
        schema = z.preprocess(preprocessJsonValue, z.record(z.string(), z.any(), options))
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

const buildParamColumns = (t: TFunction): TableColumn<ApiParamField>[] => [
  { key: 'name', title: t('recommendPlugin.toolParams.name'), dataIndex: 'name' },
  { key: 'type', title: t('recommendPlugin.toolParams.type'), dataIndex: 'type', render: (val) => val || '-' },
  {
    key: 'required',
    title: t('recommendPlugin.toolParams.required'),
    dataIndex: 'required',
    render: (val) => (val ? t('recommendPlugin.toolParams.yes') : t('recommendPlugin.toolParams.no')),
  },
  {
    key: 'description',
    title: t('recommendPlugin.toolParams.description'),
    dataIndex: 'description',
    render: (val) => val || '-',
  },
]

function StatusTag({ label, type }: StatusTagProps) {
  if (!label) return <></>
  return <Tag type={type} size="mini">{label}</Tag>
}

export default function RecommendPluginViewPage() {
  const navigate = useNavigate()
  const { t } = useTranslation('space')
  const testTagConfig = useMemo(() => buildTestTagConfig(t), [t])
  const paramColumns = useMemo(() => buildParamColumns(t), [t])
  const search = useSearch({ from: '/_authenticated/recommend/plugin/view/' })
  const { toast } = useToast()
  const { dataMap: tagMap } = useDict('model_tools_tag')
  const hasInitRef = useRef(false)
  const searchId = search?.id

  const [pluginDetail, setPluginDetail] = useState<ModelToolsSquareResponse | null>(null)
  const [toolList, setToolList] = useState<ToolItem[]>([])
  const [detailLoading, setDetailLoading] = useState(true)
  const logoCacheRef = useRef<any>(null)
  const [mainTab, setMainTab] = useState('intro')
  const [activeToolKey, setActiveToolKey] = useState<string>('')
  const { previewUrl: logoUrl, load: loadLogoPreview, clear: clearLogoPreview } = useFilePreview({
    onLoadError: (err) => {
      console.error('Failed to load plugin logo', err)
    },
  })

  const [testDialogOpen, setTestDialogOpen] = useState(false)
  const [currentTool, setCurrentTool] = useState<ToolItem | null>(null)
  const [testParams, setTestParams] = useState('{}')
  const [testResult, setTestResult] = useState('')
  const [testLoading, setTestLoading] = useState(false)
  const [testTabsType, setTestTabsType] = useState(() => testTagConfig[0].value)
  const testForm = useForm<Record<string, any>>({
    defaultValues: {},
  })

  const paramFields = useMemo(() => normalizeApiParams(currentTool?.api_params), [currentTool])
  const paramSchema = useMemo(() => buildParamSchema(paramFields, t), [paramFields, t])
  const testFormDefaults = useMemo(() => buildFormDefaultValues(paramFields), [paramFields])
  const testJsonTemplateValues = useMemo(() => buildJsonTemplateValues(paramFields), [paramFields])

  const loadLogo = useCallback(async (logo: any) => {
    if (logoCacheRef.current === logo) return
    logoCacheRef.current = logo

    if (!logo) {
      clearLogoPreview()
      return
    }

    const logoSource = String(logo)
    await loadLogoPreview(logoSource)
  }, [clearLogoPreview, loadLogoPreview])

  useEffect(() => {
    if (hasInitRef.current) return
    hasInitRef.current = true
    const detail = readCachedPluginDetail(searchId) as ModelToolsSquareResponse | undefined
    if (detail) {
      setPluginDetail(detail)
      const mappedTools = mapToolList(detail.children)
      setToolList(mappedTools)
      if (mappedTools[0]?.tool_key) setActiveToolKey(mappedTools[0].tool_key)
      const logo = (detail as any).logoUrl || detail.logo_file_id
      loadLogo(logo)
    } else {
      toast.error(t('plugin.missingPluginData'))
      navigate({ to: '/recommend/plugin' })
    }
    setDetailLoading(false)
  }, [loadLogo, navigate, searchId, toast])

  useEffect(() => {
    if (!testDialogOpen || !currentTool) return
    testForm.reset(testFormDefaults)
    testForm.clearErrors()
    setTestParams(JSON.stringify(testJsonTemplateValues, null, 2))
    setTestResult('')
    setTestTabsType(testTagConfig[0].value)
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
        toast.error(parsed.error.issues?.[0]?.message || t('plugin.testParamsInvalid'))
        return null
      }
      if (source === 'params') testForm.clearErrors()
      return cleanUndefinedParams(parsed.data)
    },
    [applyParamErrors, paramFields, paramSchema, testForm, toast]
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
        if (testParams.trim()) {
          try {
            const parsed = JSON.parse(testParams)
            const validated = validateTestParams(parsed, 'json')
            if (validated !== null) {
              testForm.reset(buildFormValuesFromData(paramFields, validated))
            }
          } catch {
            toast.error(t('plugin.testParamsJsonRequired'))
            return
          }
        } else {
          testForm.reset(testFormDefaults)
        }
      }
      setTestTabsType(value as (typeof testTagConfig)[number]['value'])
    },
    [paramFields, testForm, testFormDefaults, testJsonTemplateValues, testParams, testTabsType, toast, validateTestParams]
  )

  const openTestDialog = (tool: ToolItem) => {
    const { parsedExtra, method, path } = extractToolExtraInfo(tool)
    const normalizedTool = { ...tool, parsedExtra, method, path }
    setCurrentTool(normalizedTool)
    setTestResult('')
    setTestDialogOpen(true)
  }

  const handleRunTest = async () => {
    if (!currentTool || !pluginDetail) return
    const { method, path } = extractToolExtraInfo(currentTool)
    const toolExtra = buildToolExtraPayload(currentTool) ?? ''
    let paramsObj: Record<string, any> = {}
    if (testTabsType === 'json') {
      if (testParams.trim()) {
        let parsedJson: Record<string, any> = {}
        try {
          parsedJson = JSON.parse(testParams)
        } catch (err) {
          toast.error(t('plugin.testParamsJsonRequired'))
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

    const payload: ModelToolsTestRequest = {
      server_host: pluginDetail.server_host || undefined,
      openapi_schema: pluginDetail.openapi_schema || undefined,
      extra: toolExtra,
      auth_method: pluginDetail.auth_method,
      auth_type: pluginDetail.auth_type,
      api_key: pluginDetail.api_key,
      api_location: pluginDetail.api_location,
      parameter_name: pluginDetail.parameter_name,
      request_params: {
        ...paramsObj,
        path,
        method,
      },
    }
    setTestResult('')
    setTestLoading(true)
    const api = Number(pluginDetail.type) === 2 ? assistantModelToolsTestMcpPost : assistantModelToolsTestApiPost
    const { data, error } = await api(payload)
    setTestLoading(false)
    if (error) return
    setTestResult(formatJsonDisplay(data))
  }

  const successRate = useMemo(() => {
    const invokeCount = pluginDetail?.invoke_count ?? 0
    const successCount = pluginDetail?.success_count ?? 0
    return invokeCount > 0 ? `${((successCount / invokeCount) * 100).toFixed(2)}%` : '0%'
  }, [pluginDetail])

  if (detailLoading) {
    return (
      <div className="h-full w-full flex items-center justify-center">
        <Spinner />
      </div>
    )
  }

  if (!pluginDetail) return null

  const extendedDetail = pluginDetail as ModelToolsSquareResponse & {
    logoUrl?: string
    auth_status?: boolean
    pay_status?: boolean
  }
  const systemTag = buildTag(
    extendedDetail.system,
    { positive: t('recommendPlugin.tags.official'), negative: '' },
    { positiveType: 'primary', negativeType: 'default' }
  )
  const payTag = buildTag(
    extendedDetail.pay_status,
    { positive: t('recommendPlugin.tags.paid'), negative: '' },
    { positiveType: 'error', negativeType: 'success' }
  )
  const authTag = buildTag(
    extendedDetail.auth_status,
    { positive: t('recommendPlugin.tags.authRequired'), negative: '' },
    { positiveType: 'warning', negativeType: 'default' }
  )

  return (
    <ViewLayout
      header={
        <div className="flex items-center gap-3 mb-4">
          <Button className='bg-layout rounded-md h-8 w-8' variant={'outline'} size={'icon'} onClick={() => navigate({ to: '/recommend/plugin' })}>
            <ArrowLeft></ArrowLeft>
          </Button>
          <img src={logoUrl || BookIcon} className="w-10 h-10 object-cover rounded" alt="" />
          <h1 className="text-xl font-semibold text-text-primary">
            {pluginDetail.name || t('recommendPlugin.detail.title')}
          </h1>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-xl">
          <div className='flex flex-col gap-1'>
            <h1 className='text-text-primary text-[18px] font-medium'>{t('recommendPlugin.detail.infoTitle')}</h1>
            <p className='text-text-regular text-[14px]'>{pluginDetail.description}</p>
            <p className='text-text-regular text-[14px]'>
              {t('recommendPlugin.detail.publishedAt', { time: dayjs(pluginDetail.updated_time).format('YYYY-MM-DD hh:mm:ss') })}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusTag {...systemTag} />
            <StatusTag {...payTag} />
            <StatusTag {...authTag} />
            {pluginDetail.tag_list && pluginDetail.tag_list.length ? (
              pluginDetail.tag_list.map((item) => (
                <Tag key={item} size="mini">
                  {tagMap?.[item]?.label || t('recommendPlugin.detail.tagFallback', { tag: item })}
                </Tag>
              ))
            ) : <></>}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="flex items-center justify-between gap-2 bg-layout rounded-sm px-3 py-2">
              <div className="flex flex-col">
                <span className="text-sm text-text-tertiary">{t('recommendPlugin.stats.tools')}</span>
                <span className="text-[20px] text-text-primary font-bold">{pluginDetail.tools_count ?? 0}</span>
              </div>
              <ToolCase size={16} />
            </div>
            <div className="flex items-center justify-between gap-2 bg-layout rounded-sm px-3 py-2">
              <div className="flex flex-col">
                <span className="text-sm text-text-tertiary">{t('recommendPlugin.stats.invocationsCount')}</span>
                <span className="text-[20px] text-text-primary font-bold">{pluginDetail.invoke_count ?? 0}</span>
              </div>
              <RotateCwSquare size={16} />
            </div>
            <div className="flex items-center justify-between gap-2 bg-layout rounded-sm px-3 py-2">
              <div className="flex flex-col">
                <span className="text-sm text-text-tertiary">{t('recommendPlugin.stats.agentUsage')}</span>
                <span className="text-[20px] text-text-primary font-bold">{pluginDetail.application_used_count ?? 0}</span>
              </div>
              <BrainCircuit size={16} />
            </div>
            <div className="flex items-center justify-between gap-2 bg-layout rounded-sm px-3 py-2">
              <div className="flex flex-col">
                <span className="text-sm text-text-tertiary">{t('recommendPlugin.stats.successRate')}</span>
                <span className="text-[20px] text-text-primary font-bold">{successRate}</span>
              </div>
              <LaptopMinimalCheck size={16} />
            </div>
          </div>
        </div>

        <Tabs value={mainTab} onValueChange={setMainTab} className="w-full">
          <TabsList className="w-full flex items-center justify-start gap-6 bg-transparent border-b border-transparent px-0">
            <TabsTrigger
              className="px-0 py-2 text-[16px] font-medium text-text-regular bg-transparent rounded-none border-0 data-[state=active]:text-primary data-[state=active]:underline data-[state=active]:decoration-[3px] data-[state=active]:underline-offset-[6px] data-[state=active]:shadow-none"
              value="intro"
            >
              {t('recommendPlugin.detail.intro')}
            </TabsTrigger>
            <TabsTrigger
              className="px-0 py-2 text-[16px] font-medium text-text-regular bg-transparent rounded-none border-0 data-[state=active]:text-primary data-[state=active]:underline data-[state=active]:decoration-[3px] data-[state=active]:underline-offset-[6px] data-[state=active]:shadow-none"
              value="tools"
            >
              {t('recommendPlugin.detail.tools')}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="intro" className="mt-3">
            <div className="bg-card rounded-xl text-sm text-text-regular leading-6 min-h-[180px]">
              {pluginDetail.description || t('recommendPlugin.detail.emptyIntro')}
            </div>
          </TabsContent>
          <TabsContent value="tools" className="mt-3">
            {toolList.length ? (
              <Tabs value={activeToolKey} onValueChange={setActiveToolKey} className="w-full">
                <TabsList className="w-full flex items-center justify-start flex-wrap gap-4 bg-transparent border-b border-transparent h-auto">
                  {toolList.map((tool) => (
                    <TabsTrigger key={tool.tool_key} value={tool.tool_key}
                      className="rounded-sm text-foreground bg-muted data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                    >
                      {tool.name}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {toolList.map((tool) => {
                  const params = normalizeApiParams(tool.api_params)
                  return (
                    <TabsContent key={tool.tool_key} value={tool.tool_key}>
                      <div className="flex flex-col gap-3 bg-card rounded-xl p-4">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                          <div className="flex flex-col gap-1">
                            <div className="text-base text-text-primary font-medium">{tool.name}</div>
                            {tool.desc && <div className="text-sm text-text-regular">{tool.desc}</div>}
                            <div className="text-xs text-text-tertiary">
                              {tool.method && (
                                <span className="mr-3">
                                  {t('recommendPlugin.detail.method')}
                                  {tool.method}
                                </span>
                              )}
                              {tool.path && (
                                <span>
                                  {t('recommendPlugin.detail.path')}
                                  {tool.path}
                                </span>
                              )}
                            </div>
                          </div>
                          <Button variant="outline" onClick={() => openTestDialog(tool)}>
                            {t('recommendPlugin.detail.runTest')}
                          </Button>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-text-primary mb-2">
                            {t('recommendPlugin.detail.params')}
                          </div>
                          <Table<ApiParamField>
                            data={params}
                            columns={paramColumns}
                            rowKey="name"
                            emptyText={
                              <span className="text-sm text-text-tertiary py-4">
                                {t('plugin.noEditableParams')}
                              </span>
                            }
                          />
                        </div>
                      </div>
                    </TabsContent>
                  )
                })}
              </Tabs>
            ) : (
              <div className="h-[240px]">
                <EmptyComp />
              </div>
            )}
          </TabsContent>
        </Tabs>

        <DialogComp
          open={testDialogOpen}
          setOpen={setTestDialogOpen}
          title={t('plugin.testDialogTitle', { name: currentTool?.name ?? '' })}
          className="w-[620px]"
          customFooterRender={() => (
            <div className="flex items-center w-full gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setTestDialogOpen(false)}>
                {t('cancel')}
              </Button>
              <Button className="flex-1" disabled={testLoading} onClick={handleRunTest}>
                {testLoading && <Spinner className="mr-1" />}
                {t('plugin.run')}
              </Button>
            </div>
          )}
        >
          <Tabs value={testTabsType} onValueChange={handleTestTabChange} className="w-full">
            <TabsList className="w-full flex">
              {testTagConfig.map((tab) => (
                <TabsTrigger className="flex-1" key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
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
                    <div className="text-sm text-text-tertiary">{t('plugin.noEditableParams')}</div>
                  )}
                </div>
              </Form>
            }
            {
              testTabsType === 'json' &&
              <div>
                <span className="mb-2 block text-sm font-medium text-text-primary">
                  {t('plugin.requestParamsJson')}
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
                {t('plugin.responseResult')}
              </span>
              <Textarea
                value={testResult}
                readOnly
                className="min-h-[200px] font-mono"
                placeholder={t('plugin.testResultPlaceholder')}
              />
            </div>
          </div>
        </DialogComp>
      </div>
    </ViewLayout>

  )
}
