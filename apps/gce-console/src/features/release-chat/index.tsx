import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Button, Spinner } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import appConfig from '@/config/app'
import { useToast } from '@/hooks/use-toast'
import { useFilePreview } from '@/hooks/use-file-preview'
import { getApiBasePath } from '@/lib/base-ur'
import { isPreviewUrl } from '@/lib/file-preview'
import {
  assistantAppShareInfoByAssistantIdGet,
  filePublicContentGet,
  workflowAppShareDetailGet,
  type AssistantInfo,
  type VersionVO,
} from '@/servers'
import { AppNumType, AppNumToType } from '@/features/space/build/flow/app'
import ChatContainer from '@/features/recommend/agent/chat/ChatContainer'
import { HouseLineIcon } from '@phosphor-icons/react'

const resolveSkillUnsupportedText = (text: string) => (
  text === 'agentSquare.skillPublicChatUnsupported'
    ? 'Skill免登录对话暂不支持'
    : text
)

export default function ReleaseChatPage() {
  const { t } = useTranslation('flow')
  const navigate = useNavigate()
  const { flowType: flowTypeParam, id } = useParams({ strict: false }) as {
    flowType?: string
    id?: string
  }
  const flowType = Number(flowTypeParam)
  const flowId = Number(id)
  const isAssistant = flowType === AppNumType.ASSISTANT
  const isFlow = flowType === AppNumType.FLOW
  const isSkill = flowType === AppNumType.SKILL
  const { toast } = useToast()
  const toastRef = useRef(toast)
  const assistantLogoObjectUrlRef = useRef<string | null>(null)

  const [assistantInfo, setAssistantInfo] = useState<AssistantInfo | null>(null)
  const [flowInfo, setFlowInfo] = useState<VersionVO | null>(null)
  const [assistantLogoUrl, setAssistantLogoUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const {
    previewUrl: flowLogoUrl,
    load: loadFlowLogoPreview,
    clear: clearFlowLogoPreview,
  } = useFilePreview({
    onLoadError: (err) => {
      console.error('Failed to load app-share logo', err)
    },
  })

  const revokeAssistantLogoObjectUrl = useCallback(() => {
    if (assistantLogoObjectUrlRef.current) {
      URL.revokeObjectURL(assistantLogoObjectUrlRef.current)
      assistantLogoObjectUrlRef.current = null
    }
  }, [])

  useEffect(() => {
    toastRef.current = toast
  }, [toast])

  useEffect(() => {
    if (Number.isNaN(flowId)) {
      setError(t('buildPage.missingAgentId'))
      setLoading(false)
      return
    }
    if (!isAssistant && !isFlow && !isSkill) {
      setError(t('agentSquare.unsupportedType'))
      setLoading(false)
      return
    }
    if (isSkill) {
      setError(resolveSkillUnsupportedText(t('agentSquare.skillPublicChatUnsupported')))
      setLoading(false)
      return
    }

    let canceled = false
    setLoading(true)
    setError(null)
    setAssistantInfo(null)
    setFlowInfo(null)

    const run = async () => {
      if (isAssistant) {
        const infoRes = await assistantAppShareInfoByAssistantIdGet(flowId)
        if (canceled) return
        if (infoRes.error) {
          toastRef.current.error(t('agentSquare.loadInfoFailed'))
          setError(t('agentSquare.appInfoLoadFailed'))
        } else {
          setAssistantInfo(infoRes.data ?? null)
        }
      } else {
        const infoRes = await workflowAppShareDetailGet({ flow_id: flowId })
        if (canceled) return
        if (infoRes.error) {
          toastRef.current.error(t('agentSquare.loadInfoFailed'))
          setError(t('agentSquare.appInfoLoadFailed'))
        } else {
          setFlowInfo(infoRes.data ?? null)
        }
      }
      if (!canceled) {
        setLoading(false)
      }
    }

    void run()
    return () => {
      canceled = true
    }
  }, [flowId, isAssistant, isFlow, isSkill, t])

  useEffect(() => {
    if (!isAssistant) {
      revokeAssistantLogoObjectUrl()
      setAssistantLogoUrl('')
      return
    }

    const logoSource = String(assistantInfo?.logo ?? '').trim()
    if (!logoSource) {
      revokeAssistantLogoObjectUrl()
      setAssistantLogoUrl('')
      return
    }

    if (isPreviewUrl(logoSource)) {
      revokeAssistantLogoObjectUrl()
      setAssistantLogoUrl(logoSource)
      return
    }

    let canceled = false
    const run = async () => {
      const { data, error: fetchError } = await filePublicContentGet(
        { id: logoSource },
        { responseType: 'blob' }
      )

      if (canceled) return

      const logoBlob = data as Blob | undefined
      if (fetchError || !logoBlob) {
        revokeAssistantLogoObjectUrl()
        setAssistantLogoUrl('')
        if (fetchError) {
          console.error('Failed to load assistant public logo', fetchError)
        }
        return
      }

      revokeAssistantLogoObjectUrl()
      const objectUrl = URL.createObjectURL(logoBlob)
      assistantLogoObjectUrlRef.current = objectUrl
      setAssistantLogoUrl(objectUrl)
    }

    void run()
    return () => {
      canceled = true
    }
  }, [assistantInfo?.logo, isAssistant, revokeAssistantLogoObjectUrl])

  useEffect(() => {
    if (!isFlow) {
      clearFlowLogoPreview()
      return
    }

    const logoSource = String(flowInfo?.logo ?? '').trim()
    if (!logoSource || !isPreviewUrl(logoSource)) {
      clearFlowLogoPreview()
      return
    }
    void loadFlowLogoPreview(logoSource)
  }, [clearFlowLogoPreview, flowInfo?.logo, isFlow, loadFlowLogoPreview])

  useEffect(
    () => () => {
      revokeAssistantLogoObjectUrl()
    },
    [revokeAssistantLogoObjectUrl]
  )

  const assistantWsUrl = useMemo(() => {
    if (!isAssistant || !flowId) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/assistant/app_share/chat/${flowId}`
  }, [flowId, isAssistant])

  const flowWsUrl = useMemo(() => {
    if (!isFlow || !flowId) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/workflow/app_share/chat/${flowId}`
  }, [flowId, isFlow])

  const flowChatData = useMemo(() => {
    if (!flowInfo) return null
    const flowData = (flowInfo.data || {}) as {
      nodes?: unknown[]
      edges?: unknown[]
      viewport?: unknown
    }
    return {
      id: String(flowInfo.id),
      name: flowInfo.name,
      description: flowInfo.description ?? '',
      nodes: (flowData.nodes ?? []) as any[],
      edges: (flowData.edges ?? []) as any[],
      viewport: flowData.viewport ?? { x: 0, y: 0, zoom: 1 },
      logo: flowInfo.logo,
      flow_type: AppNumToType[flowInfo.flowType as AppNumType] ?? AppNumToType[AppNumType.FLOW],
      data: flowInfo.data,
    } as any
  }, [flowInfo])

  const guideQuestions = useMemo(
    () => (assistantInfo?.guideQuestion || []).filter((item) => item && item.trim().length > 0),
    [assistantInfo?.guideQuestion]
  )

  const handleBack = () => {
    navigate({ to: '/recommend/agent' })
  }

  return (
    <div className='w-full h-full min-h-0 overflow-hidden flex flex-col relative box-border p-4' data-layout='fixed'>
      <Button variant='ghost' size='icon' onClick={handleBack} className='text-[#28303F] dark:text-[#E5E7EB] absolute left-4 top-4 z-2'>
        <HouseLineIcon className='size-5' />
      </Button>

      <div className='flex flex-col gap-6 flex-1 min-h-0 overflow-hidden max-w-230 mx-auto w-full'>
        <div className='flex-1 min-h-0'>
          <div className='h-full bg-transparent border border-transparent relative overflow-hidden'>
            {loading && (
              <div className='flex items-center justify-center h-full'>
                <Spinner />
              </div>
            )}

            {!loading && error && (
              <div className='flex items-center justify-center h-full text-sm text-muted-foreground'>
                {error}
              </div>
            )}

            {!loading && !error && isAssistant && (
              assistantWsUrl ? (
                <ChatContainer
                  flowType={flowType}
                  flowId={flowId}
                  assistantInfo={assistantInfo}
                  flowInfo={flowInfo}
                  logoUrl={assistantLogoUrl}
                  flowChatData={flowChatData}
                  assistantWsUrl={assistantWsUrl}
                  flowWsUrl={flowWsUrl}
                  guideQuestions={guideQuestions}
                  guideWord={assistantInfo?.guideWord || ''}
                  assistantPayloadMode='app_share'
                />
              ) : (
                <div className='flex items-center justify-center h-full text-sm text-muted-foreground'>
                  {t('agentSquare.missingUserInfo')}
                </div>
              )
            )}

            {!loading && !error && isFlow && (
              flowChatData && flowWsUrl ? (
                <ChatContainer
                  flowType={flowType}
                  flowId={flowId}
                  assistantInfo={assistantInfo}
                  flowInfo={flowInfo}
                  logoUrl={flowLogoUrl || ''}
                  flowChatData={flowChatData}
                  assistantWsUrl={assistantWsUrl}
                  flowWsUrl={flowWsUrl}
                  guideQuestions={guideQuestions}
                  guideWord={flowInfo?.guideWord || ''}
                />
              ) : (
                <div className='flex items-center justify-center h-full text-sm text-muted-foreground'>
                  {t('agentSquare.missingFlowData')}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
