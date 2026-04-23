import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  Input,
} from '@gce/ui'
import { Loader2, Plus, X } from 'lucide-react'

import { ModelSelect } from '@/components/common/model-select'
import UploadImage from '@/components/upload/upload-image'
import { useToast } from '@/hooks/use-toast'
import { getImageUrlById } from '@/lib/utils'
import {
  configGetAiPortalPcGet,
  configUpdateAiPortalPcPost,
  fileUploadPost,
  llmGetAllLlmGet,
  llmGetModelDetailGet,
  type FileUploadPostBody,
  type LlmGetAllLlmGetParams,
  type LLMServerWithModelsInfo,
} from '@/servers'
import type { ClientConfigModelOption, PcHomeFormValues, PortalAgentItem } from '../types'
import SectionTitle from '@gce/ui/custom/section-title'
import DialogComp from '@/components/common/dialog'
import Loading from '@/components/common/loading'
import appConfig from '@/config/app'
import { getAtaiAppDomain, getClientAppDomain, getClientH5AppDomain } from '@/lib/base-ur'
import { prepareSsoBridgeToken } from '@gce/sso-utils/sso-bridge'
import {
  PortalAgentLogo,
  PortalAgentSelect,
  getPortalAgentKey,
  resolvePortalAgentDetails,
} from './portal-agent-select'

const TITLE_MAX_LENGTH = 15
const MAX_AI_QUESTION_COUNT = 3
const DEFAULT_AI_QUESTION_FLOW_TYPE = 2
const HOME_PREVIEW_MESSAGE_TYPE = 'onPortalHomeConfig'
const HOME_PREVIEW_MESSAGE_ACTION = 'updatePreview'
type PcHomeInitialData = PcHomeFormValues & {
  menuTopIconPreview: string
  avatarPreview: string
  aiQuestionAgents: PortalAgentItem[]
}
const DEFAULT_PC_HOME_INITIAL: PcHomeInitialData = {
  topTitle: '',
  inputPlaceholder: '',
  menuTopIcon: '',
  avatar: '',
  modelIds: [],
  footerAgentList: [],
  menuTopIconPreview: '',
  avatarPreview: '',
  aiQuestionAgents: [],
}

const normalizeModelIds = (raw: unknown): number[] => {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => Number(item))
      .filter((item) => Number.isFinite(item) && item > 0)
  }

  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? [raw] : []
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return []

    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => Number(item))
            .filter((item) => Number.isFinite(item) && item > 0)
        }
      } catch {
        // ignore parse error and fallback to comma split
      }
    }

    return trimmed
      .split(',')
      .map((item) => Number(item.trim()))
      .filter((item) => Number.isFinite(item) && item > 0)
  }

  return []
}

const normalizeAiQuestionAgents = (raw: unknown): PortalAgentItem[] => {
  if (!Array.isArray(raw)) return []

  return raw
    .map((item) => {
      if (!item || typeof item !== 'object') return null
      const record = item as Record<string, unknown>
      const id = Number(record.id ?? record.flowId ?? record.flow_id)
      const flowType = Number(
        record.flowType ?? record.flow_type ?? DEFAULT_AI_QUESTION_FLOW_TYPE
      )
      if (!Number.isFinite(id) || id <= 0) return null
      return {
        id,
        flowType: Number.isFinite(flowType)
          ? flowType
          : DEFAULT_AI_QUESTION_FLOW_TYPE,
        name: String(record.name ?? record.agentName ?? record.agent_name ?? ''),
        logo: String(record.logo ?? ''),
      }
    })
    .filter(Boolean) as PortalAgentItem[]
}

const normalizeAiQuestionRefs = (raw: unknown) => {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === 'number' || typeof item === 'string') {
          const flowId = Number(item)
          return {
            flowId,
            flowType: DEFAULT_AI_QUESTION_FLOW_TYPE,
          }
        }

        if (!item || typeof item !== 'object') return null
        const record = item as Record<string, unknown>
        const flowId = Number(record.id ?? record.flowId ?? record.flow_id)
        const flowType = Number(
          record.flowType ?? record.flow_type ?? DEFAULT_AI_QUESTION_FLOW_TYPE
        )
        return {
          flowId,
          flowType: Number.isFinite(flowType)
            ? flowType
            : DEFAULT_AI_QUESTION_FLOW_TYPE,
        }
      })
      .filter(
        (item): item is { flowId: number; flowType: number } =>
          item !== null && Number.isFinite(item.flowId) && item.flowId > 0
      )
  }

  return normalizeModelIds(raw).map((flowId) => ({
    flowId,
    flowType: DEFAULT_AI_QUESTION_FLOW_TYPE,
  }))
}

const getAiQuestionInfoList = (agents: PortalAgentItem[]) =>
  agents.map((item) => ({
    id: item.id,
    flowId: item.id,
    flowType: item.flowType,
    name: item.name || '',
    logo: item.logo || '',
  }))

const getWorkbenchAgentInfoList = (
  agents: PortalAgentItem[]
): PcHomeFormValues['footerAgentList'] =>
  agents.map((item) => ({
    id: item.id,
    flowType: item.flowType,
    name: item.name || '',
    logo: item.logo || '',
  }))

export function PcHomeConfig() {
  const { t, i18n } = useTranslation()
  const { message } = useToast()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [initialData, setInitialData] = useState<PcHomeInitialData>(DEFAULT_PC_HOME_INITIAL)
  const [modelOptions, setModelOptions] = useState<ClientConfigModelOption[]>([])
  const [menuTopIconPreview, setMenuTopIconPreview] = useState(initialData.menuTopIconPreview)
  const [avatarPreview, setAvatarPreview] = useState(initialData.avatarPreview)
  const [modelSelectOpen, setModelSelectOpen] = useState(false)
  const [aiQuestionSelectOpen, setAiQuestionSelectOpen] = useState(false)
  const [selectedModelNameMap, setSelectedModelNameMap] = useState<Record<number, string>>({})
  const [selectedAiQuestionAgents, setSelectedAiQuestionAgents] = useState<PortalAgentItem[]>([])
  const [previewUrl] = useState(getClientAppDomain() + '/workspace')
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const previewDialogIframeRef = useRef<HTMLIFrameElement>(null)
  const previewTargetOrigin = useMemo(() => {
    if (!previewUrl) return undefined
    try {
      const parsedUrl =
        typeof window !== 'undefined'
          ? new URL(previewUrl, window.location.origin)
          : new URL(previewUrl)
      return parsedUrl.origin
    } catch {
      return undefined
    }
  }, [previewUrl])

  useEffect(() => {
    prepareSsoBridgeToken(previewUrl, {
      ataiDomain: getAtaiAppDomain(),
      clientDomain: getClientAppDomain(),
      clientH5Domain: getClientH5AppDomain(),
      tokenKey: appConfig.localStorage.tokenKey,
    })
  }, [previewUrl])

  const formSchema = useMemo(
    () =>
      z.object({
        topTitle: z
          .string()
          .trim()
          .min(1, t('page.clientConfig.validation.titleRequired'))
          .max(TITLE_MAX_LENGTH, t('page.clientConfig.validation.titleLength', { count: TITLE_MAX_LENGTH })),
        inputPlaceholder: z
          .string()
          .trim()
          .min(1, t('page.clientConfig.validation.inputPlaceholderRequired')),
        menuTopIcon: z.string().min(1, t('page.clientConfig.validation.menuTopIconRequired')),
        avatar: z.string().min(1, t('page.clientConfig.validation.avatarRequired')),
        modelIds: z.array(z.number()).min(1, `${t('common.pleaseSelect')}${t('common.selectModel')}`),
        footerAgentList: z
          .array(
            z.object({
              id: z.number(),
              flowType: z.number(),
              name: z.string(),
              logo: z.string(),
            })
          )
          .max(
            MAX_AI_QUESTION_COUNT,
            t('page.clientConfig.validation.maxAgentCount', {
              count: MAX_AI_QUESTION_COUNT,
            })
          ),
      }),
    [t]
  )

  const form = useForm<PcHomeFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topTitle: initialData.topTitle,
      inputPlaceholder: initialData.inputPlaceholder,
      menuTopIcon: initialData.menuTopIcon,
      avatar: initialData.avatar,
      modelIds: initialData.modelIds,
      footerAgentList: initialData.footerAgentList,
    },
  })

  const getModelNameById = useCallback((modelId: number) => {
    const mappedName = selectedModelNameMap[modelId]
    if (mappedName) return mappedName

    const option = modelOptions.find((item) => item.modelId === modelId)
    return option?.modelName || ''
  }, [modelOptions, selectedModelNameMap])

  const postPreviewMessage = useCallback((targetWindow?: Window | null) => {
    if (!targetWindow || !previewTargetOrigin) return

    const values = form.getValues()
    const modelIds = values.modelIds || []
    const modelInfoList = modelIds.map((id) => ({
      modelId: id,
      modelName: getModelNameById(id),
    }))
    const footerAgentList = values.footerAgentList || []
    const aiQuestionInfoList = getAiQuestionInfoList(selectedAiQuestionAgents)
    targetWindow.postMessage(
      {
        type: HOME_PREVIEW_MESSAGE_TYPE,
        action: HOME_PREVIEW_MESSAGE_ACTION,
        data: {
          topTitle: values.topTitle || '',
          inputPlaceholder: values.inputPlaceholder || '',
          menuTopIcon: values.menuTopIcon || '',
          avatar: values.avatar || '',
          modelList: modelIds,
          modelInfoList,
          // footerAgentList:[73],
          footerAgentList,
          aiQuestionInfoList,

          // modelIds: values.modelIds || [],
          // model_ids: values.modelIds || [],
        },
      },
      previewTargetOrigin
    )
  }, [form, getModelNameById, previewTargetOrigin, selectedAiQuestionAgents])

  const handleUpdatePreview = useCallback(() => {
    postPreviewMessage(iframeRef.current?.contentWindow)
    postPreviewMessage(previewDialogIframeRef.current?.contentWindow)
  }, [postPreviewMessage])

  const handleReloadPreview = useCallback(() => {
    const reloadToken = String(Date.now())
    const reloadIframe = (iframe?: HTMLIFrameElement | null) => {
      if (!iframe || typeof window === 'undefined') return
      const currentSrc = iframe.getAttribute('src') || previewUrl
      if (!currentSrc) return
      const parsed = new URL(currentSrc, window.location.origin)
      parsed.searchParams.set('_preview_reload', reloadToken)
      const nextUrl = parsed.toString()
      prepareSsoBridgeToken(nextUrl, {
        ataiDomain: getAtaiAppDomain(),
        clientDomain: getClientAppDomain(),
        clientH5Domain: getClientH5AppDomain(),
        tokenKey: appConfig.localStorage.tokenKey,
      })
      iframe.src = nextUrl
    }

    if (previewDialogOpen) {
      setPreviewLoading(true)
    }
    reloadIframe(iframeRef.current)
    reloadIframe(previewDialogIframeRef.current)
  }, [previewDialogOpen, previewUrl])

  const uploadFile = useCallback(async (file?: File) => {
    if (!file) return ''
    const formData = new FormData()
    formData.append('file', file)
    const payload = formData as unknown as FileUploadPostBody
    const { data, error } = await fileUploadPost(payload, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    if (error || !data?.result) {
      return ''
    }
    return String(data.result)
  }, [])

  const loadConfig = useCallback(async () => {
    setLoading(true)
    const [
      { data: pcHomeData, error: pcHomeError },
      { data: modelData, error: modelError },
    ] = await Promise.all([
      configGetAiPortalPcGet(),
      llmGetAllLlmGet({ status: 0 } as LlmGetAllLlmGetParams),
    ])

    const nextModelOptions: ClientConfigModelOption[] = !modelError && modelData
      ? (modelData as LLMServerWithModelsInfo[])
        .flatMap((server) =>
          (server.models ?? [])
            .map((model) => ({
              modelId: Number(
                (model as { id?: number; modelId?: number; model_id?: number }).id ??
                (model as { id?: number; modelId?: number; model_id?: number }).modelId ??
                (model as { id?: number; modelId?: number; model_id?: number }).model_id ??
                0
              ),
              modelName: String(
                (model as { modelName?: string; name?: string; model_name?: string }).modelName ??
                (model as { modelName?: string; name?: string; model_name?: string }).name ??
                (model as { modelName?: string; name?: string; model_name?: string }).model_name ??
                ''
              ),
            }))
            .filter((model) => model.modelId > 0 && Boolean(model.modelName))
        )
      : []
    const uniqueModelOptions = Array.from(
      new Map(nextModelOptions.map((item) => [item.modelId, item])).values()
    )
    setModelOptions(uniqueModelOptions)

    if (!pcHomeError && pcHomeData) {
      const [menuTopIconPreviewValue, avatarPreviewValue] = await Promise.all([
        pcHomeData.menuTopIcon ? getImageUrlById(pcHomeData.menuTopIcon) : Promise.resolve(''),
        pcHomeData.avatar ? getImageUrlById(pcHomeData.avatar) : Promise.resolve(''),
      ])
      const pcHomeRaw = pcHomeData as Record<string, unknown>
      const modelIds = normalizeModelIds(
        pcHomeRaw.modelList ??
        pcHomeRaw.modelIds ??
        pcHomeRaw.model_ids ??
        pcHomeRaw.modelIdList ??
        pcHomeRaw.model_id_list
      )
      const aiQuestionAgentsFromInfo = normalizeAiQuestionAgents(
        pcHomeRaw.aiQuestionInfoList ?? pcHomeRaw.ai_question_info_list
      )
      const footerAgentListRaw =
        pcHomeRaw.footerAgentList ?? pcHomeRaw.footer_agent_list
      const aiQuestionAgentsFromFooterAgentList =
        normalizeAiQuestionAgents(footerAgentListRaw)
      const aiQuestionAgents =
        aiQuestionAgentsFromInfo.length > 0
          ? aiQuestionAgentsFromInfo
          : aiQuestionAgentsFromFooterAgentList.length > 0
            ? aiQuestionAgentsFromFooterAgentList
            : await resolvePortalAgentDetails(
              normalizeAiQuestionRefs(footerAgentListRaw),
              t
            )
      const footerAgentList = getWorkbenchAgentInfoList(aiQuestionAgents)

      setInitialData({
        topTitle: pcHomeData.topTitle || '',
        inputPlaceholder: pcHomeData.inputPlaceholder || '',
        menuTopIcon: pcHomeData.menuTopIcon || '',
        avatar: pcHomeData.avatar || '',
        modelIds,
        footerAgentList,
        menuTopIconPreview: menuTopIconPreviewValue || '',
        avatarPreview: avatarPreviewValue || '',
        aiQuestionAgents,
      })
    } else {
      setInitialData(DEFAULT_PC_HOME_INITIAL)
    }
    setLoading(false)
  }, [t])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const handleSubmit = useCallback(
    async (values: PcHomeFormValues) => {
      setSaving(true)
      const payload = {
        topTitle: values.topTitle.trim(),
        inputPlaceholder: values.inputPlaceholder.trim(),
        menuTopIcon: values.menuTopIcon || undefined,
        avatar: values.avatar || undefined,
        modelList: values.modelIds,
        modelIds: values.modelIds,
        model_ids: values.modelIds,
        footerAgentList: values.footerAgentList,
        aiQuestionInfoList: getAiQuestionInfoList(selectedAiQuestionAgents),
      }
      const { error } = await configUpdateAiPortalPcPost(payload)
      if (!error) {
        message({ description: t('page.clientConfig.message.pcHomeSaved'), variant: 'success' })
        setInitialData((prev) => ({
          ...prev,
          topTitle: payload.topTitle || '',
          inputPlaceholder: payload.inputPlaceholder || '',
          menuTopIcon: payload.menuTopIcon || '',
          avatar: payload.avatar || '',
          modelIds: values.modelIds,
          footerAgentList: values.footerAgentList,
          aiQuestionAgents: selectedAiQuestionAgents,
          menuTopIconPreview,
          avatarPreview,
        }))
        handleUpdatePreview()
      }
      setSaving(false)
    },
    [avatarPreview, handleUpdatePreview, menuTopIconPreview, message, selectedAiQuestionAgents, t]
  )

  useEffect(() => {
    form.reset({
      topTitle: initialData.topTitle,
      inputPlaceholder: initialData.inputPlaceholder,
      menuTopIcon: initialData.menuTopIcon,
      avatar: initialData.avatar,
      modelIds: initialData.modelIds,
      footerAgentList: initialData.footerAgentList,
    })
    setMenuTopIconPreview(initialData.menuTopIconPreview)
    setAvatarPreview(initialData.avatarPreview)
    setSelectedAiQuestionAgents(initialData.aiQuestionAgents)
  }, [form, initialData])

  useEffect(() => {
    form.clearErrors()
  }, [form, i18n.language])

  useEffect(() => {
    if (!previewDialogOpen) return
    const timer = setTimeout(() => {
      postPreviewMessage(previewDialogIframeRef.current?.contentWindow)
    }, 120)
    return () => {
      clearTimeout(timer)
    }
  }, [postPreviewMessage, previewDialogOpen])

  useEffect(() => {
    if (modelOptions.length === 0) return
    setSelectedModelNameMap((prev) => {
      const next = { ...prev }
      modelOptions.forEach((item) => {
        if (item.modelName) {
          next[item.modelId] = item.modelName
        }
      })
      return next
    })
  }, [modelOptions])

  const handleMenuTopIconUpload = useCallback(
    async (_url: string, _fileName: string, files: File[] = []) => {
      const file = files[0]
      if (!file) {
        form.setValue('menuTopIcon', '', { shouldValidate: true })
        // setMenuTopIconPreview(initialData.menuTopIconPreview)
        return
      }

      const fileId = await uploadFile(file)
      if (!fileId) return
      form.setValue('menuTopIcon', fileId, { shouldValidate: true })
      setMenuTopIconPreview(URL.createObjectURL(file))
    },
    [form, initialData.menuTopIconPreview, uploadFile]
  )

  const handleAvatarUpload = useCallback(
    async (_url: string, _fileName: string, files: File[] = []) => {
      const file = files[0]
      if (!file) {
        form.setValue('avatar', '', { shouldValidate: true })
        // setAvatarPreview(initialData.avatarPreview)
        return
      }

      const fileId = await uploadFile(file)
      if (!fileId) return
      form.setValue('avatar', fileId, { shouldValidate: true })
      setAvatarPreview(URL.createObjectURL(file))
    },
    [form, initialData.avatarPreview, uploadFile]
  )

  const menuTopIconValue = form.watch('menuTopIcon')
  const avatarValue = form.watch('avatar')
  const selectedModelIdsValue = form.watch('modelIds')
  const selectedModelIds = useMemo(
    () => selectedModelIdsValue || [],
    [selectedModelIdsValue]
  )
  const unresolvedModelIds = useMemo(
    () => selectedModelIds.filter((id) => !selectedModelNameMap[id]),
    [selectedModelIds, selectedModelNameMap]
  )

  useEffect(() => {
    if (unresolvedModelIds.length === 0) return

    let cancelled = false
    const fetchMissingModelNames = async () => {
      const responses = await Promise.all(
        unresolvedModelIds.map((id) => llmGetModelDetailGet({ model_id: id }))
      )
      if (cancelled) return

      setSelectedModelNameMap((prev) => {
        const next = { ...prev }
        responses.forEach((res, index) => {
          const modelId = unresolvedModelIds[index]
          const modelName = res.error ? '' : res.data?.modelName || ''
          if (modelId > 0 && modelName) {
            next[modelId] = modelName
          }
        })
        return next
      })
    }

    fetchMissingModelNames()
    return () => {
      cancelled = true
    }
  }, [unresolvedModelIds])

  const handleModelSelectChange = useCallback(
    (ids: string[], models: { id: number; name: string }[]) => {
      const nextModelIds = ids
        .map((item) => Number(item))
        .filter((item) => Number.isFinite(item) && item > 0)
      form.setValue('modelIds', nextModelIds, { shouldDirty: true, shouldValidate: true })
      setSelectedModelNameMap((prev) => {
        const next = { ...prev }
        models.forEach((item) => {
          if (item.id > 0 && item.name) {
            next[item.id] = item.name
          }
        })
        return next
      })
    },
    [form]
  )

  const handleRemoveSelectedModel = useCallback(
    (modelId: number) => {
      const current = form.getValues('modelIds') || []
      const next = current.filter((id) => id !== modelId)
      form.setValue('modelIds', next, { shouldDirty: true, shouldValidate: true })
    },
    [form]
  )

  const handleAiQuestionSelectChange = useCallback(
    (agents: PortalAgentItem[]) => {
      const nextAgents = agents.slice(0, MAX_AI_QUESTION_COUNT)
      setSelectedAiQuestionAgents(nextAgents)
      form.setValue(
        'footerAgentList',
        getWorkbenchAgentInfoList(nextAgents),
        { shouldDirty: true, shouldValidate: true }
      )
    },
    [form]
  )

  const handleRemoveAiQuestion = useCallback(
    (agent: PortalAgentItem) => {
      const nextAgents = selectedAiQuestionAgents.filter(
        (item) => getPortalAgentKey(item) !== getPortalAgentKey(agent)
      )
      handleAiQuestionSelectChange(nextAgents)
    },
    [handleAiQuestionSelectChange, selectedAiQuestionAgents]
  )

  return (

    <div className='flex-1 flex flex-col overflow-hidden gap-4'>
      <Form {...form}>
        <div className='flex-1 flex flex-col gap-4 overflow-auto'>
          <SectionTitle className='mb-0!'>{t('page.clientConfig.pcHome.pageTitle')}</SectionTitle>
          <div className='grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(420px,1fr)_minmax(420px,1fr)]'>
            <div className='space-y-6'>
              <FormField
                control={form.control}
                name='topTitle'
                render={({ field }) => (
                  <FormItem>
                    <FormRequiredLabel>{t('page.clientConfig.pcHome.topTitle')}</FormRequiredLabel>
                    <FormControl>
                      <div className='relative'>
                        <Input
                          {...field}
                          maxLength={TITLE_MAX_LENGTH}
                          placeholder={t('page.clientConfig.pcHome.topTitlePlaceholder')}
                          className='pr-14'
                        />
                        {/* <span className='pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground'>
                          {topTitle.length}/{TITLE_MAX_LENGTH}
                        </span> */}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className='grid grid-cols-1 gap-6'>
                <FormField
                  control={form.control}
                  name='menuTopIcon'
                  render={() => (
                    <FormItem>
                      <FormRequiredLabel>{t('page.clientConfig.pcHome.menuTopIcon')}</FormRequiredLabel>
                      <FormControl>
                        <UploadImage
                          filekey='file'
                          value={menuTopIconPreview}
                          accept={['png', 'jpg', 'jpeg', 'svg']}
                          onSuccess={handleMenuTopIconUpload}
                          className='h-[80px] w-[280px] '
                        />
                      </FormControl>
                      {!menuTopIconValue ? (
                        <div className='text-xs text-text-regular'>{t('page.system.teamSpace.logoSuffixTips')}</div>
                      ) : null}
                      {!menuTopIconValue ? (
                        <div className='text-xs text-text-regular'>{t('page.clientConfig.uploadIconSuggess')}</div>
                      ) : null}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='avatar'
                  render={() => (
                    <FormItem>
                      <FormRequiredLabel>{t('page.clientConfig.pcHome.avatar')}</FormRequiredLabel>
                      <FormControl>
                        <UploadImage
                          filekey='file'
                          value={avatarPreview}
                          accept={['png', 'jpg', 'jpeg', 'svg']}
                          onSuccess={handleAvatarUpload}
                          className='h-[100px] w-[100px] '
                        />
                      </FormControl>
                      {!avatarValue ? (
                        <div className='text-xs text-text-regular'>{t('page.system.teamSpace.logoSuffixTips')}</div>
                      ) : null}
                      {!avatarValue ? (
                        <div className='text-xs text-text-regular'>{t('page.clientConfig.uploadIconSuggess1')}</div>
                      ) : null}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            <div className='space-y-6'>
              <FormField
                control={form.control}
                name='inputPlaceholder'
                render={({ field }) => (
                  <FormItem>
                    <FormRequiredLabel>{t('page.clientConfig.pcHome.inputPlaceholder')}</FormRequiredLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder={t('page.clientConfig.pcHome.inputPlaceholderPlaceholder')}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />



              <FormField
                control={form.control}
                name='modelIds'
                render={({ field }) => {
                  const selectedIds = Array.isArray(field.value) ? field.value : []
                  const selectedNames = selectedIds.map((id) => selectedModelNameMap[id] || String(id))

                  return (
                    <FormItem>
                      <FormRequiredLabel>{t('page.clientConfig.pcHome.switchModel')}</FormRequiredLabel>
                      <FormControl>
                        <div className='rounded-sm border bg-layout px-3 py-2'>
                          <div className='flex items-center justify-between gap-3'>
                            <div className='text-[base] font-semibold leading-none'>
                              {t('page.clientConfig.pcHome.selectedCount', { count: selectedIds.length })}
                            </div>
                            <Button type='button' variant='ghost' className='text-primary' onClick={() => setModelSelectOpen(true)}>
                              {t('common.selectModel')}
                            </Button>
                          </div>
                          {selectedNames.length === 0 ? (
                            <div className='mt-4 rounded-sm border border-dashed bg-background p-4 text-sm text-muted-foreground'>
                              {t('page.clientConfig.pcHome.noModel')}
                            </div>
                          ) : (
                            <div className='mt-4 flex flex-wrap gap-2'>
                              {selectedIds.map((id, index) => {
                                const name = selectedModelNameMap[id] || String(id)
                                return (
                                  <div
                                    key={`${id}-${index}`}
                                    className='inline-flex items-center gap-1 rounded-sm border bg-background px-3 py-1 text-sm'
                                  >
                                    <span>{name}</span>
                                    <button
                                      type='button'
                                      className='text-muted-foreground hover:text-foreground'
                                      onClick={() => handleRemoveSelectedModel(id)}
                                    >
                                      <X className='h-3.5 w-3.5' />
                                    </button>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )
                }}
              />

              <FormField
                control={form.control}
                name='footerAgentList'
                render={() => (
                  <FormItem>
                    <div>
                      <div className='flex items-center justify-between gap-3'>
                        <div className='text-sm font-medium text-text-primary'>
                          {t('page.clientConfig.pcHome.aiQuestionList')}
                        </div>
                        {selectedAiQuestionAgents.length < MAX_AI_QUESTION_COUNT ? (
                          <Button
                            type='button'
                            variant='outline'
                            onClick={() => setAiQuestionSelectOpen(true)}
                          >
                            <Plus className='h-4 w-4' />
                            {t('page.clientConfig.pcHome.addAiQuestion')}
                          </Button>
                        ) : null}
                      </div>
                      <div className='text-muted-foreground text-xs leading-5'>
                        {t('page.clientConfig.pcHome.aiQuestionHint', {
                          count: MAX_AI_QUESTION_COUNT,
                        })}
                      </div>
                    </div>
                    <FormControl>
                      {selectedAiQuestionAgents.length === 0 ? (
                        <div className='text-muted-foreground rounded-sm border border-dashed p-4 text-center text-sm'>
                          {t('page.clientConfig.pcHome.noAiQuestion')}
                        </div>
                      ) : (
                        <div className='flex flex-wrap gap-3'>
                          {selectedAiQuestionAgents.map((agent) => (
                            <div
                              key={getPortalAgentKey(agent)}
                              className='group bg-background relative flex w-[116px] flex-col items-center gap-2 rounded-sm border px-3 py-2'
                            >
                              <PortalAgentLogo
                                logo={agent.logo}
                                name={agent.name}
                                className='h-10 w-10'
                              />
                              <div className='line-clamp-2 text-center text-sm font-medium'>
                                {agent.name}
                              </div>
                              <button
                                type='button'
                                className='text-muted-foreground hover:text-foreground absolute top-[4px] right-[4px] opacity-0 transition-opacity group-hover:opacity-100'
                                onClick={() => handleRemoveAiQuestion(agent)}
                              >
                                <X className='h-4 w-4' />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <SectionTitle className=''>{t('page.clientConfig.preview')}</SectionTitle>
              <div className='relative h-[274px] w-[464px]  overflow-hidden group'>
                <Loading loading={loading} />
                {!loading && <iframe
                  ref={iframeRef}
                  src={previewUrl}
                  className='h-[880px] w-[1520px] scale-[0.3] rounded-2xl origin-top-left p-1 border-[4px] transition-colors group-hover:border-primary'
                  onLoad={() => {
                    setTimeout(() => {
                      handleUpdatePreview()
                    }, 1000)
                  }}
                />}
                <button
                  type='button'
                  className='absolute inset-3 z-10 cursor-zoom-in bg-transparent'
                  onClick={() => { setPreviewDialogOpen(true); setPreviewLoading(true) }}
                  aria-label='open-preview-dialog'
                />
              </div>
            </div>

          </div>


        </div>


      </Form>
      <div className='flex justify-center gap-4'>
        <Button variant={'outline'} onClick={handleReloadPreview}>
          {t('common.updatePreview')}
        </Button>
        <Button onClick={form.handleSubmit(handleSubmit)} disabled={saving || loading}>
          {saving || loading ? <Loader2 className='h-4 w-4 animate-spin' /> : null}
          {t('common.save')}
        </Button>
      </div>
      <ModelSelect
        open={modelSelectOpen}
        onOpenChange={setModelSelectOpen}
        mode='multiple'
        required
        value={selectedModelIds.map((id) => String(id))}
        onChange={handleModelSelectChange}
      />
      <PortalAgentSelect
        open={aiQuestionSelectOpen}
        onOpenChange={setAiQuestionSelectOpen}
        value={selectedAiQuestionAgents}
        maxCount={MAX_AI_QUESTION_COUNT}
        title={t('page.clientConfig.pcHome.selectAiQuestion')}
        onlyAiQuestionTag
        onChange={handleAiQuestionSelectChange}
      />
      <DialogComp
        open={previewDialogOpen}
        setOpen={setPreviewDialogOpen}
        title={t('page.clientConfig.preview')}
        footer={false}
        className='h-[90vh] w-[92vw] max-w-[1400px]'
        boxClassName='h-full overflow-auto p-2 relative'
      >
        <iframe
          ref={previewDialogIframeRef}
          src={previewUrl}
          className='h-[700px] w-full'
          onLoad={() => {
            setTimeout(() => {
              handleUpdatePreview()
              setPreviewLoading(false)
            }, 1000)
          }}
        />
        <Loading loading={previewLoading}></Loading>
      </DialogComp>
    </div>
  )
}
