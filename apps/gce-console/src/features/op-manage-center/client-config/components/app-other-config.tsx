import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import appConfig from '@/config/app'
import {
  configPortalWorkbenchGet,
  configPortalWorkbenchUpdatePost,
} from '@/servers'
import { prepareSsoBridgeToken } from '@gce/sso-utils/sso-bridge'
import {
  Button,
  Form,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import { Loader2, Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  getAtaiAppDomain,
  getClientAppDomain,
  getClientH5AppDomain,
} from '@/lib/base-ur'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import Loading from '@/components/common/loading'
import type { AppOtherFormValues } from '../types'
import {
  PortalAgentLogo,
  PortalAgentSelect,
  getPortalAgentKey,
} from './portal-agent-select'

const DEFAULT_APP_OTHER_INITIAL: AppOtherFormValues = {
  agentList: [],
}
const MOBILE_WORKSPACE_PREVIEW_MESSAGE_TYPE = 'onPortalMobileWorkspaceConfig'
const MOBILE_WORKSPACE_PREVIEW_MESSAGE_ACTION = 'updatePreview'

export function AppOtherConfig() {
  const { t, i18n } = useTranslation()
  const { message } = useToast()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [initialData, setInitialData] = useState<AppOtherFormValues>(
    DEFAULT_APP_OTHER_INITIAL
  )
  const [agentSelectOpen, setAgentSelectOpen] = useState(false)
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewUrl] = useState(getClientH5AppDomain() + '/app/workspace')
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
        agentList: z.array(
          z.object({
            id: z.number(),
            name: z.string(),
            logo: z.string().optional(),
            flowType: z.number(),
          })
        ),
      }),
    [t]
  )

  const form = useForm<AppOtherFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      agentList: initialData.agentList,
    },
  })

  const loadConfig = useCallback(async () => {
    setLoading(true)
    const { data, error } = await configPortalWorkbenchGet()

    if (!error && data) {
      setInitialData({
        agentList: Array.isArray(data.agentList)
          ? data.agentList
            .map((item) => ({
              id: Number(item.id),
              name: item.name || `#${item.id}`,
              logo: item.logo || '',
              flowType: Number(item.flowType),
            }))
            .filter((item) => item.id > 0 && [2, 3].includes(item.flowType))
          : [],
      })
    } else {
      setInitialData(DEFAULT_APP_OTHER_INITIAL)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const postPreviewMessage = useCallback(
    (targetWindow?: Window | null) => {
      if (!targetWindow || !previewTargetOrigin) return

      const values = form.getValues()
      const agentList = (values.agentList || []).map((item) => ({
        id: item.id,
        flowType: item.flowType,
      }))
      const agentInfoList = (values.agentList || []).map((item) => ({
        id: item.id,
        flowType: item.flowType,
        name: item.name || '',
        logo: item.logo || '',
      }))

      targetWindow.postMessage(
        {
          type: MOBILE_WORKSPACE_PREVIEW_MESSAGE_TYPE,
          action: MOBILE_WORKSPACE_PREVIEW_MESSAGE_ACTION,
          data: {
            agentList,
            agentInfoList,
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
    async (values: AppOtherFormValues) => {
      setSaving(true)
      const payload = {
        agentList: values.agentList.map((item) => ({
          id: item.id,
          flowType: item.flowType,
        })),
      }

      const { error } = await configPortalWorkbenchUpdatePost(payload)
      if (!error) {
        message({
          description: t('page.clientConfig.message.appOtherSaved'),
          variant: 'success',
        })
        setInitialData({
          agentList: values.agentList,
        })
        handleReloadPreview()
      }
      setSaving(false)
    },
    [handleReloadPreview, message, t]
  )

  useEffect(() => {
    form.reset({
      agentList: initialData.agentList,
    })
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

  const agentList = form.watch('agentList') || []

  return (
    <div className='flex flex-1 flex-col gap-4 overflow-hidden'>
      <Form {...form}>
        <div className='flex flex-1 flex-col gap-4 overflow-auto'>
          <div className='grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(560px,1fr)_360px]'>
            <div className='space-y-6'>
              <SectionTitle className=''>
                {t('page.clientConfig.appOther.pageTitle')}
              </SectionTitle>

              <FormField
                control={form.control}
                name='agentList'
                render={() => (
                  <FormItem>
                    <div>
                      <div className='flex items-center justify-between gap-3'>
                        <div>
                          <FormRequiredLabel>
                            {t('page.clientConfig.appOther.agentList')}
                          </FormRequiredLabel>
                        </div>
                        <Button
                          type='button'
                          variant='outline'
                          onClick={() => setAgentSelectOpen(true)}
                        >
                          <Plus className='h-4 w-4' />
                          {t('page.clientConfig.addAgent')}
                        </Button>
                      </div>
                      {/* <div className='text-muted-foreground text-xs leading-5'>
                        {t('page.clientConfig.appOther.agentListHint', {
                          count: MAX_PORTAL_AGENT_COUNT,
                        })}
                      </div> */}
                    </div>
                    {agentList.length === 0 ? (
                      <div className='text-muted-foreground rounded-sm border border-dashed p-6 text-center text-sm'>
                        {t('page.clientConfig.appOther.noAgents')}
                      </div>
                    ) : (
                      <div className='flex items-center flex-wrap gap-4'>
                        {agentList.map((agent) => (
                          <div
                            key={getPortalAgentKey(agent)}
                            className='w-[100px] h-[118px] relative group bg-background flex flex-col overflow-hidden items-center gap-3 rounded-sm border border-[#E1ECF8] bg-[linear-gradient(180deg,#EFF4FA_0%,#FFF_100%)] dark:border-b2 dark:bg-[linear-gradient(0deg,#222_0%,#222_25%,#333_100%)] px-3 py-2'
                          >
                            <PortalAgentLogo
                              logo={agent.logo}
                              name={agent.name}
                            />
                            <div className='w-full'>
                              <div className='line-clamp-2 text-sm font-medium text-center'>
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
                              className=' absolute top-[4px] right-[4px] text-muted-foreground hover:text-foreground opacity-0 transition-opacity group-hover:opacity-100'
                              onClick={() =>
                                form.setValue(
                                  'agentList',
                                  agentList.filter(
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
        value={agentList}
        onChange={(items) => {
          form.setValue('agentList', items, {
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
