import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import appConfig from '@/config/app'
import {
  configGetAiPortalGet,
  configUpdateAiPortalPost,
  fileUploadPost,
  type FileUploadPostBody,
} from '@/servers'
import { prepareSsoBridgeToken } from '@gce/sso-utils/sso-bridge'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  Input,
  Switch,
  Textarea,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import { Loader2, Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  getAtaiAppDomain,
  getClientAppDomain,
  getClientH5AppDomain,
} from '@/lib/base-ur'
import { getImageUrlById } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import Loading from '@/components/common/loading'
import UploadImage from '@/components/upload/upload-image'
import type { AppHomeFormValues } from '../types'
import {
  MAX_PORTAL_AGENT_COUNT,
  PortalAgentLogo,
  PortalAgentSelect,
  getPortalAgentKey,
  resolvePortalAgentDetails,
} from './portal-agent-select'

const TITLE_MAX_LENGTH = 15
const SLOGAN_MAX_LENGTH = 30
const RECOMMENDED_QUESTION_COUNT = 3
const MOBILE_HOME_PREVIEW_MESSAGE_TYPE = 'onPortalMobileHomeConfig'
const MOBILE_HOME_PREVIEW_MESSAGE_ACTION = 'updatePreview'

type AppHomeInitialData = AppHomeFormValues & {
  menuTopIconPreview: string
  avatarPreview: string
}

const DEFAULT_APP_HOME_INITIAL: AppHomeInitialData = {
  topTitle: '',
  menuTopIcon: '',
  avatar: '',
  slogan: '',
  recommendedAgentsSwitch: false,
  recommendedAgents: [],
  recommendedQuestionsSwitch: false,
  recommendedQuestions: Array.from(
    { length: RECOMMENDED_QUESTION_COUNT },
    () => ''
  ),
  inputPlaceholder: '',
  menuTopIconPreview: '',
  avatarPreview: '',
}

const normalizeRecommendedQuestions = (questions: unknown): string[] => {
  const source = Array.isArray(questions)
    ? questions.map((item) => String(item ?? ''))
    : []
  return Array.from(
    { length: RECOMMENDED_QUESTION_COUNT },
    (_, index) => source[index] || ''
  )
}

const sanitizeRecommendedQuestions = (questions: string[]) =>
  questions.map((item) => item.trim()).filter(Boolean)

export function AppHomeConfig() {
  const { t, i18n } = useTranslation()
  const { message } = useToast()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [initialData, setInitialData] = useState<AppHomeInitialData>(
    DEFAULT_APP_HOME_INITIAL
  )
  const [menuTopIconPreview, setMenuTopIconPreview] = useState(
    initialData.menuTopIconPreview
  )
  const [avatarPreview, setAvatarPreview] = useState(initialData.avatarPreview)
  const [agentSelectOpen, setAgentSelectOpen] = useState(false)
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewUrl] = useState(getClientH5AppDomain() + '/app/home')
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
          .max(
            TITLE_MAX_LENGTH,
            t('page.clientConfig.validation.titleLength', {
              count: TITLE_MAX_LENGTH,
            })
          ),
        menuTopIcon: z
          .string().optional(),
          // .min(1, t('page.clientConfig.validation.menuTopIconRequired')),
        avatar: z
          .string()
          .min(1, t('page.clientConfig.validation.avatarRequired')),
        slogan: z
          .string()
          .trim()
          .min(1, t('page.clientConfig.validation.sloganRequired'))
          .max(
            SLOGAN_MAX_LENGTH,
            t('page.clientConfig.validation.sloganLength', {
              count: SLOGAN_MAX_LENGTH,
            })
          ),
        recommendedAgentsSwitch: z.boolean(),
        recommendedAgents: z
          .array(
            z.object({
              id: z.number(),
              name: z.string(),
              logo: z.string().optional(),
              flowType: z.number(),
            })
          )
          .max(
            MAX_PORTAL_AGENT_COUNT,
            t('page.clientConfig.validation.maxAgentCount', {
              count: MAX_PORTAL_AGENT_COUNT,
            })
          ),
        recommendedQuestionsSwitch: z.boolean(),
        recommendedQuestions: z
          .array(z.string())
          .length(RECOMMENDED_QUESTION_COUNT)
          .refine(
            (items) => sanitizeRecommendedQuestions(items).length > 0,
            t('page.clientConfig.validation.recommendedQuestionsRequired')
          ),
        inputPlaceholder: z
          .string()
          .trim()
          .min(1, t('page.clientConfig.validation.inputPlaceholderRequired')),
      }),
    [t]
  )

  const form = useForm<AppHomeFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topTitle: initialData.topTitle,
      menuTopIcon: initialData.menuTopIcon,
      avatar: initialData.avatar,
      slogan: initialData.slogan,
      recommendedAgentsSwitch: initialData.recommendedAgentsSwitch,
      recommendedAgents: initialData.recommendedAgents,
      recommendedQuestionsSwitch: initialData.recommendedQuestionsSwitch,
      recommendedQuestions: initialData.recommendedQuestions,
      inputPlaceholder: initialData.inputPlaceholder,
    },
  })
    useEffect(() => {
    console.log('form',form.formState.errors)
  }, [form.formState.errors])
  const uploadFile = useCallback(async (file?: File) => {
    if (!file) return ''
    const formData = new FormData()
    formData.append('file', file)
    const payload = formData as unknown as FileUploadPostBody
    const { data, error } = await fileUploadPost(payload, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    if (error || !data?.result) return ''
    return String(data.result)
  }, [])

  const loadConfig = useCallback(async () => {
    setLoading(true)
    const { data: appHomeData, error } = await configGetAiPortalGet()

    if (!error && appHomeData) {
      const recommendedAgentRefs = Array.isArray(appHomeData.recommendedAgents)
        ? appHomeData.recommendedAgents.map((item) => ({
          flowId: Number(item.flowId),
          flowType: Number(item.flowType),
        }))
        : []

      const [menuPreview, avatarPreviewValue, recommendedAgents] =
        await Promise.all([
          appHomeData.menuTopIcon
            ? getImageUrlById(appHomeData.menuTopIcon)
            : Promise.resolve(''),
          appHomeData.avatar
            ? getImageUrlById(appHomeData.avatar)
            : Promise.resolve(''),
          resolvePortalAgentDetails(recommendedAgentRefs, t),
        ])

      setInitialData({
        topTitle: appHomeData.topTitle || '',
        menuTopIcon: appHomeData.menuTopIcon || '',
        avatar: appHomeData.avatar || '',
        slogan: appHomeData.slogan || '',
        recommendedAgentsSwitch:
          Number(appHomeData.recommendedAgentsSwitch) === 1,
        recommendedAgents,
        recommendedQuestionsSwitch:
          Number(appHomeData.recommendedQuestionsSwitch) === 1,
        recommendedQuestions: normalizeRecommendedQuestions(
          appHomeData.recommendedQuestions
        ),
        inputPlaceholder: appHomeData.inputPlaceholder || '',
        menuTopIconPreview: menuPreview || '',
        avatarPreview: avatarPreviewValue || '',
      })
    } else {
      setInitialData(DEFAULT_APP_HOME_INITIAL)
    }

    setLoading(false)
  }, [t])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const postPreviewMessage = useCallback(
    (targetWindow?: Window | null) => {
      if (!targetWindow || !previewTargetOrigin) return

      const values = form.getValues()
      const recommendedQuestions = sanitizeRecommendedQuestions(
        values.recommendedQuestions || []
      )
      const recommendedAgents = (values.recommendedAgents || []).map(
        (item) => ({
          flowId: item.id,
          flowType: item.flowType,
        })
      )
      const recommendedAgentInfoList = (values.recommendedAgents || []).map(
        (item) => ({
          id: item.id,
          flowId: item.id,
          flowType: item.flowType,
          name: item.name || '',
          logo: item.logo || '',
        })
      )

      targetWindow.postMessage(
        {
          type: MOBILE_HOME_PREVIEW_MESSAGE_TYPE,
          action: MOBILE_HOME_PREVIEW_MESSAGE_ACTION,
          data: {
            topTitle: values.topTitle?.trim() || '',
            menuTopIcon: values.menuTopIcon || '',
            avatar: values.avatar || '',
            slogan: values.slogan?.trim() || '',
            recommendedAgentsSwitch: values.recommendedAgentsSwitch ? 1 : 0,
            recommendedQuestionsSwitch: values.recommendedQuestionsSwitch
              ? 1
              : 0,
            recommendedQuestions,
            inputPlaceholder: values.inputPlaceholder?.trim() || '',
            recommendedAgents,
            recommendedAgentInfoList,
          },
        },
        previewTargetOrigin
      )
    },
    [form, previewTargetOrigin]
  )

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

  const handleSubmit = useCallback(
    async (values: AppHomeFormValues) => {
      setSaving(true)
      const payload = {
        topTitle: values.topTitle.trim(),
        menuTopIcon: values.menuTopIcon || undefined,
        avatar: values.avatar || undefined,
        slogan: values.slogan.trim(),
        recommendedQuestions: sanitizeRecommendedQuestions(
          values.recommendedQuestions
        ),
        recommendedAgents: values.recommendedAgents.map((item) => ({
          flowId: item.id,
          flowType: item.flowType,
        })),
        inputPlaceholder: values.inputPlaceholder.trim(),
        recommendedAgentsSwitch: values.recommendedAgentsSwitch ? 1 : 0,
        recommendedQuestionsSwitch: values.recommendedQuestionsSwitch ? 1 : 0,
      }

      const { error } = await configUpdateAiPortalPost(payload)
      if (!error) {
        message({
          description: t('page.clientConfig.message.appHomeSaved'),
          variant: 'success',
        })
        setInitialData((prev) => ({
          ...prev,
          topTitle: payload.topTitle,
          menuTopIcon: payload.menuTopIcon || '',
          avatar: payload.avatar || '',
          slogan: payload.slogan,
          recommendedAgentsSwitch: values.recommendedAgentsSwitch,
          recommendedAgents: values.recommendedAgents,
          recommendedQuestionsSwitch: values.recommendedQuestionsSwitch,
          recommendedQuestions: normalizeRecommendedQuestions(
            values.recommendedQuestions
          ),
          inputPlaceholder: payload.inputPlaceholder,
          menuTopIconPreview,
          avatarPreview,
        }))
        handleUpdatePreview()
      }
      setSaving(false)
    },
    [avatarPreview, handleUpdatePreview, menuTopIconPreview, message, t]
  )

  useEffect(() => {
    form.reset({
      topTitle: initialData.topTitle,
      menuTopIcon: initialData.menuTopIcon,
      avatar: initialData.avatar,
      slogan: initialData.slogan,
      recommendedAgentsSwitch: initialData.recommendedAgentsSwitch,
      recommendedAgents: initialData.recommendedAgents,
      recommendedQuestionsSwitch: initialData.recommendedQuestionsSwitch,
      recommendedQuestions: initialData.recommendedQuestions,
      inputPlaceholder: initialData.inputPlaceholder,
    })
    setMenuTopIconPreview(initialData.menuTopIconPreview)
    setAvatarPreview(initialData.avatarPreview)
  }, [form, initialData])

  useEffect(() => {
    form.clearErrors()
  }, [form, i18n.language])

  const handleMenuTopIconUpload = useCallback(
    async (_url: string, _fileName: string, files: File[] = []) => {
      const file = files[0]
      if (!file) {
        form.setValue('menuTopIcon', '', { shouldValidate: true })
        return
      }

      const fileId = await uploadFile(file)
      if (!fileId) return

      form.setValue('menuTopIcon', fileId, {
        shouldValidate: true,
        shouldDirty: true,
      })
      setMenuTopIconPreview(URL.createObjectURL(file))
    },
    [form, uploadFile]
  )

  useEffect(() => {
    if (!previewDialogOpen) return
    const timer = setTimeout(() => {
      postPreviewMessage(previewDialogIframeRef.current?.contentWindow)
    }, 120)

    return () => {
      clearTimeout(timer)
    }
  }, [postPreviewMessage, previewDialogOpen])

  const handleAvatarUpload = useCallback(
    async (_url: string, _fileName: string, files: File[] = []) => {
      const file = files[0]
      if (!file) {
        form.setValue('avatar', '', { shouldValidate: true })
        return
      }

      const fileId = await uploadFile(file)
      if (!fileId) return

      form.setValue('avatar', fileId, {
        shouldValidate: true,
        shouldDirty: true,
      })
      setAvatarPreview(URL.createObjectURL(file))
    },
    [form, uploadFile]
  )

  const topTitle = String(form.watch('topTitle') || '')
  const slogan = String(form.watch('slogan') || '')
  const recommendedQuestions = form.watch('recommendedQuestions') || []
  const recommendedAgents = form.watch('recommendedAgents') || []
  const menuTopIconValue = form.watch('menuTopIcon')
  const avatarValue = form.watch('avatar')

  return (
    <div className='flex flex-1 flex-col gap-4 overflow-hidden'>
      <Form {...form}>
        <div className='flex flex-1 flex-col gap-4 overflow-auto'>
          <div className='grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(560px,1fr)_360px]'>
            <div className='space-y-6'>
              <SectionTitle className=''>
                {t('page.clientConfig.appHome.pageTitle')}
              </SectionTitle>

              <FormField
                control={form.control}
                name='topTitle'
                render={({ field }) => (
                  <FormItem>
                    <FormRequiredLabel>
                      {t('page.clientConfig.appHome.topTitle')}
                    </FormRequiredLabel>
                    <FormControl>
                      <div className='relative'>
                        <Input
                          {...field}
                          maxLength={TITLE_MAX_LENGTH}
                          placeholder={t(
                            'page.clientConfig.appHome.topTitlePlaceholder'
                          )}
                          className='pr-14'
                        />
                        {/* <span className='text-muted-foreground pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs'>
                          {topTitle.length}/{TITLE_MAX_LENGTH}
                        </span> */}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className='flex justify-between gap-8'>
                {/* <FormField
                  control={form.control}
                  name='menuTopIcon'
                  render={() => (
                    <FormItem>
                      <FormRequiredLabel>
                        {t('page.clientConfig.appHome.menuTopIcon')}
                      </FormRequiredLabel>
                      <FormControl>
                        <UploadImage
                          filekey='file'
                          value={menuTopIconPreview}
                          accept={['png', 'jpg', 'jpeg', 'svg']}
                          onSuccess={handleMenuTopIconUpload}
                          className='h-[84px] w-[280px]'
                        />
                      </FormControl>
                      {!menuTopIconValue ? (
                        <div className='text-text-regular text-xs'>
                          {t('page.system.teamSpace.logoSuffixTips')}
                        </div>
                      ) : null}
                      {!menuTopIconValue ? (
                        <div className='text-text-regular text-xs'>
                          {t('page.clientConfig.uploadIconSuggess')}
                        </div>
                      ) : null}
                      <FormMessage />
                    </FormItem>
                  )}
                /> */}

                <FormField
                  control={form.control}
                  name='avatar'
                  render={() => (
                    <FormItem>
                      <FormRequiredLabel>
                        {t('page.clientConfig.appHome.avatar')}
                      </FormRequiredLabel>
                      <FormControl>
                        <UploadImage
                          filekey='file'
                          value={avatarPreview}
                          accept={['png', 'jpg', 'jpeg', 'svg']}
                          onSuccess={handleAvatarUpload}
                          className='h-[100px] w-[100px]'
                        />
                      </FormControl>
                      {!avatarValue ? (
                        <div className='text-text-regular text-xs'>
                          {t('page.system.teamSpace.logoSuffixTips')}
                        </div>
                      ) : null}
                      {!avatarValue ? (
                        <div className='text-text-regular text-xs'>
                          {t('page.clientConfig.uploadIconSuggess1')}
                        </div>
                      ) : null}
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name='slogan'
                  render={({ field }) => (
                    <FormItem className='flex-1'>
                      <FormRequiredLabel>
                        {t('page.clientConfig.appHome.slogan')}
                      </FormRequiredLabel>
                      <FormControl>
                        <div className='relative'>
                          <Textarea
                            {...field}
                            maxLength={SLOGAN_MAX_LENGTH}
                            rows={4}
                            placeholder={t(
                              'page.clientConfig.appHome.sloganPlaceholder'
                            )}
                            className='resize-none pr-16'
                          />
                          {/* <span className='text-muted-foreground pointer-events-none absolute right-3 bottom-3 text-xs'>
                          {slogan.length}/{SLOGAN_MAX_LENGTH}
                        </span> */}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name='recommendedAgents'
                render={() => (
                  <FormItem>
                    <div>
                      <div className='flex items-center justify-between gap-3'>
                        <div>
                          <FormRequiredLabel>
                            {t('page.clientConfig.appHome.recommendedAgents')}
                          </FormRequiredLabel>
                        </div>
                        {recommendedAgents.length !== 4 && (
                          <Button
                            type='button'
                            variant='outline'
                            onClick={() => setAgentSelectOpen(true)}
                          >
                            <Plus className='h-4 w-4' />
                            {t('page.clientConfig.addAgent')}
                          </Button>
                        )}
                      </div>
                      <div className='text-muted-foreground text-xs leading-5'>
                        {t('page.clientConfig.appHome.recommendedAgentsHint', {
                          count: MAX_PORTAL_AGENT_COUNT,
                        })}
                      </div>
                    </div>
                    <FormField
                      control={form.control}
                      name='recommendedAgentsSwitch'
                      render={({ field }) => (
                        <FormItem>
                          <div className='bg-muted/20 flex items-start gap-3 rounded-sm border p-3'>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                            <div className='space-y-1 text-sm'>
                              <div className='font-medium'>
                                {t(
                                  'page.clientConfig.appHome.recommendedAgentsSwitch'
                                )}
                              </div>
                              <div className='text-muted-foreground text-xs leading-5'>
                                {t(
                                  'page.clientConfig.appHome.recommendedAgentsSwitchHint'
                                )}
                              </div>
                            </div>
                          </div>
                        </FormItem>
                      )}
                    />
                    {recommendedAgents.length === 0 ? (
                      <div className='text-muted-foreground rounded-sm border border-dashed p-6 text-center text-sm'>
                        {t('page.clientConfig.appHome.noRecommendedAgents')}
                      </div>
                    ) : (
                      <div className='flex items-center gap-4'>
                        {recommendedAgents.map((agent) => (
                          <div
                            key={getPortalAgentKey(agent)}
                            className='group bg-background dark:border-b2 relative flex w-[100px]  h-[118px] flex-col items-center gap-3 overflow-hidden rounded-sm border border-[#E1ECF8] bg-[linear-gradient(180deg,#EFF4FA_0%,#FFF_100%)] px-3 py-2 dark:bg-[linear-gradient(0deg,#222_0%,#222_25%,#333_100%)]'
                          >
                            <PortalAgentLogo
                              logo={agent.logo}
                              name={agent.name}
                            />
                            <div className='w-full'>
                              <div className='line-clamp-2 text-center text-sm font-medium'>
                                {agent.name}
                              </div>
                              {/* <div className='text-muted-foreground mt-1 text-xs'>
                                {agent.flowType === 3
                                  ? t('page.clientConfig.agentType.assistant')
                                  : t('page.clientConfig.agentType.workflow')}
                              </div> */}
                            </div>
                            <button
                              type='button'
                              className='text-muted-foreground hover:text-foreground absolute top-[4px] right-[4px] opacity-0 transition-opacity group-hover:opacity-100'
                              onClick={() =>
                                form.setValue(
                                  'recommendedAgents',
                                  recommendedAgents.filter(
                                    (item) =>
                                      getPortalAgentKey(item) !==
                                      getPortalAgentKey(agent)
                                  ),
                                  { shouldDirty: true, shouldValidate: true }
                                )
                              }
                            >
                              <X className='h-4 w-4' />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='recommendedQuestions'
                render={({ field }) => (
                  <FormItem>
                    <div className='flex items-center justify-between gap-3'>
                      <div>
                        <FormRequiredLabel>
                          {t('page.clientConfig.appHome.recommendedQuestions')}
                        </FormRequiredLabel>
                      </div>
                    </div>
                    <FormField
                      control={form.control}
                      name='recommendedQuestionsSwitch'
                      render={({ field: switchField }) => (
                        <FormItem>
                          <div className='bg-muted/20 flex items-start gap-3 rounded-sm border p-3'>
                            <Switch
                              checked={switchField.value}
                              onCheckedChange={switchField.onChange}
                            />
                            <div className='space-y-1 text-sm'>
                              <div className='font-medium'>
                                {t(
                                  'page.clientConfig.appHome.recommendedQuestionsSwitch'
                                )}
                              </div>
                              <div className='text-muted-foreground text-xs leading-5'>
                                {t(
                                  'page.clientConfig.appHome.recommendedQuestionsSwitchHint'
                                )}
                              </div>
                            </div>
                          </div>
                        </FormItem>
                      )}
                    />
                    <FormControl>
                      <div className='space-y-3'>
                        {Array.from({ length: RECOMMENDED_QUESTION_COUNT }).map(
                          (_, index) => (
                            <Input
                              className='max-w-[200px]'
                              key={index}
                              value={field.value?.[index] || ''}
                              placeholder={t(
                                'page.clientConfig.appHome.recommendedQuestionPlaceholder',
                                { index: index + 1 }
                              )}
                              onChange={(event) => {
                                const next = [
                                  ...(field.value || recommendedQuestions),
                                ]
                                next[index] = event.target.value
                                field.onChange(next)
                              }}
                            />
                          )
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='inputPlaceholder'
                render={({ field }) => (
                  <FormItem>
                    <FormRequiredLabel>
                      {t('page.clientConfig.appHome.inputPlaceholder')}
                    </FormRequiredLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder={t(
                          'page.clientConfig.appHome.inputPlaceholderPlaceholder'
                        )}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className='space-y-6'>
              <SectionTitle>{t('page.clientConfig.preview')}</SectionTitle>
              <div className='group relative overflow-hidden rounded-sm'>
                <Loading loading={loading} />
                {!loading ? (
                  <iframe
                    ref={iframeRef}
                    src={previewUrl}
                    className='h-[820px] w-[440px] origin-top-left scale-[0.8] border transition-colors'
                    onLoad={() => {
                      setTimeout(() => {
                        handleUpdatePreview()
                        setPreviewLoading(false)
                      }, 1000)
                    }}
                  />
                ) : null}
                <button
                  type='button'
                  className='absolute inset-3 z-10 cursor-zoom-in bg-transparent'
                  onClick={() => {
                    setPreviewDialogOpen(true)
                    setPreviewLoading(true)
                  }}
                  aria-label='open-preview-dialog'
                />
              </div>
            </div>
          </div>
        </div>
      </Form>

      <div className='flex justify-center gap-4'>
        <Button variant='outline' onClick={handleReloadPreview}>
          {t('common.updatePreview')}
        </Button>
        <Button
          onClick={form.handleSubmit(handleSubmit)}
          disabled={saving || loading}
        >
          {saving || loading ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : null}
          {t('common.save')}
        </Button>
      </div>

      <PortalAgentSelect
        open={agentSelectOpen}
        onOpenChange={setAgentSelectOpen}
        value={recommendedAgents}
        maxCount={MAX_PORTAL_AGENT_COUNT}
        onChange={(items) => {
          form.setValue('recommendedAgents', items, {
            shouldDirty: true,
            shouldValidate: true,
          })
        }}
      />

      <DialogComp
        open={previewDialogOpen}
        setOpen={setPreviewDialogOpen}
        title={t('page.clientConfig.preview')}
        footer={false}
        className='h-[90vh] w-[420px] max-w-[92vw]'
        boxClassName='relative h-full overflow-auto p-2'
      >
        <iframe
          ref={previewDialogIframeRef}
          src={previewUrl}
          className='h-full max-h-[800px] min-h-[600px] w-full rounded-sm'
          onLoad={() => {
            setTimeout(() => {
              handleUpdatePreview()
              setPreviewLoading(false)
            }, 1000)
          }}
        />
        <Loading loading={previewLoading} />
      </DialogComp>
    </div>
  )
}
