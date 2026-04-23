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
} from '@gce/ui'
import { Loader2 } from 'lucide-react'

import DialogComp from '@/components/common/dialog'
import UploadImage from '@/components/upload/upload-image'
import { useToast } from '@/hooks/use-toast'
import { getImageUrlById } from '@/lib/utils'
import {
  configGetAiPortalPcOtherGet,
  configUpdateAiPortalPcOtherPost,
  fileUploadPost,
  type FileUploadPostBody,
} from '@/servers'
import type { PcOtherFormValues } from '../types'
import SectionTitle from '@gce/ui/custom/section-title'
import Loading from '@/components/common/loading'
import appConfig from '@/config/app'
import { getAtaiAppDomain, getClientAppDomain, getClientH5AppDomain } from '@/lib/base-ur'
import { prepareSsoBridgeToken } from '@gce/sso-utils/sso-bridge'

type PcOtherInitialData = PcOtherFormValues & {
  pcLoginLogoPreview: string
  iconField: 'loginTopIcon' | 'menuTopIcon'
}
const DEFAULT_PC_OTHER_INITIAL: PcOtherInitialData = {
  pcLoginLogo: '',
  pcLoginLogoPreview: '',
  iconField: 'loginTopIcon',
}

export function PcOtherConfig() {
  const { t, i18n } = useTranslation()
  const { message } = useToast()
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [initialData, setInitialData] = useState<PcOtherInitialData>(DEFAULT_PC_OTHER_INITIAL)
  const [pcLoginLogoPreview, setPcLoginLogoPreview] = useState(initialData.pcLoginLogoPreview)
  const [previewUrl] = useState(
    getClientAppDomain() + '/sign-in-preview'
  )
  const [previewLoading, setPreviewLoading] = useState(false)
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
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const previewViewportRef = useRef<HTMLDivElement>(null)
  const previewDialogIframeRef = useRef<HTMLIFrameElement>(null)
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false)

  const formSchema = useMemo(
    () =>
      z.object({
        pcLoginLogo: z.string().min(1, t('page.clientConfig.validation.pcLoginLogoRequired')),
      }),
    [t]
  )

  const form = useForm<PcOtherFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      pcLoginLogo: initialData.pcLoginLogo,
    },
  })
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
    const { data: pcOtherData, error: pcOtherError } = await configGetAiPortalPcOtherGet()
    if (!pcOtherError && pcOtherData) {
      const pcOtherRaw = pcOtherData as Record<string, unknown>
      const loginTopIcon = String(
        pcOtherRaw.loginTopIcon ??
        pcOtherRaw.login_top_icon ??
        ''
      )
      const menuTopIcon = String(
        pcOtherRaw.menuTopIcon ??
        pcOtherRaw.menu_top_icon ??
        ''
      )
      const iconField = loginTopIcon ? 'loginTopIcon' : menuTopIcon ? 'menuTopIcon' : 'loginTopIcon'
      const iconId = loginTopIcon || menuTopIcon || ''
      const iconPreview = iconId ? await getImageUrlById(iconId) : ''
      setInitialData({
        pcLoginLogo: iconId,
        pcLoginLogoPreview: iconPreview || '',
        iconField,
      })
    } else {
      setInitialData(DEFAULT_PC_OTHER_INITIAL)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    loadConfig()
  }, [loadConfig])

  const postPreviewMessage = useCallback((targetWindow?: Window | null) => {
    const fileId = form.getValues('pcLoginLogo')
    // console.log('fileId',fileId,targetWindow,previewTargetOrigin)
    if (!fileId || !targetWindow || !previewTargetOrigin) return
    setTimeout(() => {
      // console.log('发送消息',fileId)
      targetWindow.postMessage({
        type: 'onLoginLogo',
        action: 'updatePreview',
        fileId,
      },
        previewTargetOrigin)
    }, 100);
  }, [form, previewTargetOrigin])
  const handleUpdatePreview = useCallback(() => {
    postPreviewMessage(iframeRef.current?.contentWindow)
    postPreviewMessage(previewDialogIframeRef.current?.contentWindow)
  }, [postPreviewMessage])
  const handleSubmit = useCallback(
    async (values: PcOtherFormValues) => {
      setSaving(true)
      const payload = {
        [initialData.iconField]: values.pcLoginLogo || undefined,
      }
      const { error } = await configUpdateAiPortalPcOtherPost(payload)
      if (!error) {
        message({ description: t('page.clientConfig.message.pcOtherSaved'), variant: 'success' })
        setInitialData((prev) => ({
          ...prev,
          pcLoginLogo: values.pcLoginLogo,
          pcLoginLogoPreview,
        }))
        handleUpdatePreview()
      }
      setSaving(false)
    },
    [handleUpdatePreview, initialData.iconField, message, pcLoginLogoPreview, t]
  )


  useEffect(() => {
    form.reset({
      pcLoginLogo: initialData.pcLoginLogo,
    })
    setPcLoginLogoPreview(initialData.pcLoginLogoPreview)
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
  const pcLoginLogoIconValue = form.watch('pcLoginLogo')

  const handlePcLoginLogoUpload = useCallback(
    async (_url: string, _fileName: string, files: File[] = []) => {
      const file = files[0]
      if (!file) {
        form.setValue('pcLoginLogo', '', { shouldValidate: true })
        // setPcLoginLogoPreview(initialData.pcLoginLogoPreview)
        return
      }

      const fileId = await uploadFile(file)
      if (!fileId) return
      form.setValue('pcLoginLogo', fileId, { shouldValidate: true })
      setPcLoginLogoPreview(URL.createObjectURL(file))
    },
    [form, initialData.pcLoginLogoPreview, uploadFile]
  )
  const onLoad = () => {
    setTimeout(() => {
      handleUpdatePreview()
      setPreviewLoading(false)
    }, 1000);
  }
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
  return (
    <div className='flex-1 flex flex-col overflow-hidden gap-4'>
      <Form {...form}>
        <div className='flex-1 flex flex-col gap-4 overflow-hidden'>

          <div className='grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(420px,1fr)_minmax(420px,1fr)]'>
            <div>
              <SectionTitle >{t('page.clientConfig.pcOther.pageTitle')}</SectionTitle>
              <FormField
                control={form.control}
                name='pcLoginLogo'
                render={() => (
                  <FormItem className='space-y-2'>
                    <FormRequiredLabel>{t('page.clientConfig.pcOther.loginTopIcon')}</FormRequiredLabel>
                    <FormControl>
                      <UploadImage
                        filekey='file'
                        value={pcLoginLogoPreview}
                        accept={['png', 'jpg', 'jpeg', 'svg']}
                        onSuccess={handlePcLoginLogoUpload}
                        className='h-[80px] w-[280px] '
                      />
                    </FormControl>
                    {!pcLoginLogoIconValue ? (
                      <div className='text-xs text-text-regular'>{t('page.system.teamSpace.logoSuffixTips')}</div>
                    ) : null}
                    {!pcLoginLogoIconValue ? (
                      <div className='text-xs text-text-regular'>{t('page.clientConfig.uploadIconSuggess')}</div>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div>
              <SectionTitle>{t('page.clientConfig.preview')}</SectionTitle>
              <div className='relative h-[272px] w-[464px]  overflow-hidden  group'>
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
        <Button variant={'outline'} onClick={() => { handleReloadPreview() }}>
          {t('common.updatePreview')}
        </Button>
        <Button onClick={form.handleSubmit(handleSubmit)} disabled={saving || loading}>
          {saving || loading ? <Loader2 className='h-4 w-4 animate-spin' /> : null}
          {t('common.save')}
        </Button>
      </div>
      <DialogComp
        open={previewDialogOpen}
        setOpen={setPreviewDialogOpen}
        title={t('page.clientConfig.preview')}
        footer={false}
        className='h-[90vh] w-[92vw] max-w-[1400px]'
        boxClassName='h-full p-2 overflow-auto relative'
      >
        <iframe
          ref={previewDialogIframeRef}
          src={previewUrl}
          className='h-[700px] w-full'
          onLoad={() => onLoad()}
        />
        <Loading loading={previewLoading}></Loading>
      </DialogComp>
    </div>
  )
}
