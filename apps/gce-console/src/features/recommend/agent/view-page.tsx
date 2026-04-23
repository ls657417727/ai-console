import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft } from 'lucide-react'
import { Button, Spinner, Tooltip, TooltipContent, TooltipTrigger } from '@gce/ui'
import { useNavigate, useParams } from '@tanstack/react-router'
import versionIcon from '@/assets/imgs/version.png'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import { useFilePreview } from '@/hooks/use-file-preview'
import appConfig from '@/config/app'
import {
  agentSquareAssistantDetailGet,
  agentSquareCollectPost,
  agentSquareCopyPost,
  agentSquareDetailGet,
  agentSquareFlowDetailGet,
  type AgentSquareDetailResponse,
  type AssistantInfo,
  type VersionVO,
} from '@/servers'
import ChatContainer from './chat/ChatContainer'
import { AppNumType, AppNumToType } from '@/features/space/build/flow/app'
import { getApiBasePath } from '@/lib/base-ur'
import { ArrowCircleLeftIcon, ArrowCircleRightIcon, CopyIcon, StarIcon, MouseLeftClickIcon } from '@phosphor-icons/react'

const FLOW_TYPE_KEY_MAP: Record<number, string> = {
  2: 'buildPage.flowType.workflow',
  3: 'buildPage.flowType.assistant',
}

const buildTagName = (value: unknown) => {
  if (!value) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    const data = value as { name?: string; tagName?: string }
    return data.name || data.tagName || ''
  }
  return ''
}

export default function RecommendAgentViewPage() {
  const navigate = useNavigate()
  const { id, flowType: flowTypeParam } = useParams({ from: '/_authenticated/recommend/agent/view/$flowType/$id' })
  const flowId = Number(id)
  const flowType = Number(flowTypeParam)
  const isAssistant = flowType === 3
  const isFlow = flowType === 2
  const { t } = useTranslation('flow')
  const { userInfo, activeSpace } = useAuth()
  const { toast, message } = useToast()
  const toastRef = useRef(toast)

  const [detailInfo, setDetailInfo] = useState<AgentSquareDetailResponse | null>(null)
  const [assistantInfo, setAssistantInfo] = useState<AssistantInfo | null>(null)
  const [flowInfo, setFlowInfo] = useState<VersionVO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [appInfoCollapsed, setAppInfoCollapsed] = useState(true)
  const { previewUrl: logoUrl, load: loadLogoPreview, clear: clearLogoPreview } = useFilePreview({
    onLoadError: (err) => {
      console.error('Failed to load agent logo', err)
    },
  })

  useEffect(() => {
    if (Number.isNaN(flowId)) {
      setError(t('buildPage.missingAgentId'))
      setLoading(false)
    }
  }, [flowId, t])

  useEffect(() => {
    toastRef.current = toast
  }, [toast])

  useEffect(() => {
    if (Number.isNaN(flowId)) return
    if (!isFlow && !isAssistant) {
      setError(t('agentSquare.unsupportedType'))
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const run = async () => {
      const detailPromise = agentSquareDetailGet({ flow_id: flowId, flow_type: flowType })
      if (isAssistant) {
        const [detailRes, infoRes] = await Promise.all([
          detailPromise,
          agentSquareAssistantDetailGet({ assistant_id: flowId }),
        ])

        if (detailRes.error) {
          toastRef.current.error(t('agentSquare.loadDataFailed'))
        } else {
          setDetailInfo(detailRes.data ?? null)
        }

        if (infoRes.error) {
          toastRef.current.error(t('agentSquare.loadInfoFailed'))
          setError(t('agentSquare.appInfoLoadFailed'))
          setAssistantInfo(null)
          setFlowInfo(null)
        } else {
          setAssistantInfo(infoRes.data ?? null)
          setFlowInfo(null)
        }
      } else {
        const [detailRes, infoRes] = await Promise.all([
          detailPromise,
          agentSquareFlowDetailGet({ flow_id: flowId }),
        ])

        if (detailRes.error) {
          toastRef.current.error(t('agentSquare.loadDataFailed'))
        } else {
          setDetailInfo(detailRes.data ?? null)
        }

        if (infoRes.error) {
          toastRef.current.error(t('agentSquare.loadInfoFailed'))
          setError(t('agentSquare.appInfoLoadFailed'))
          setAssistantInfo(null)
          setFlowInfo(null)
        } else {
          setFlowInfo(infoRes.data ?? null)
          setAssistantInfo(null)
        }
      }
      setLoading(false)
    }

    void run()
  }, [flowId, flowType, isAssistant, isFlow, t])

  const appName = assistantInfo?.name || flowInfo?.name || '-'
  const appDescription = assistantInfo?.description || flowInfo?.description || ''
  const guideWord = assistantInfo?.guideWord || flowInfo?.guideWord || ''
  const guideQuestions = useMemo(
    () => (assistantInfo?.guideQuestion || []).filter((item) => item && item.trim().length > 0),
    [assistantInfo?.guideQuestion]
  )

  const flowTypeLabel = t(FLOW_TYPE_KEY_MAP[flowType] || 'buildPage.flowType.unknown')

  const tagNames = useMemo(() => {
    const tags: string[] = []
    if (Array.isArray(assistantInfo?.tags)) {
      tags.push(...assistantInfo.tags.map(buildTagName).filter(Boolean))
    }
    const flowTags = (flowInfo as { tags?: unknown[]; tagNames?: string[] } | null)?.tags
      || (flowInfo as { tags?: unknown[]; tagNames?: string[] } | null)?.tagNames
      || (flowInfo?.data as { tags?: unknown[]; tagNames?: string[] } | undefined)?.tags
      || (flowInfo?.data as { tags?: unknown[]; tagNames?: string[] } | undefined)?.tagNames
    if (Array.isArray(flowTags)) {
      tags.push(...flowTags.map(buildTagName).filter(Boolean))
    }
    return Array.from(new Set(tags))
  }, [assistantInfo?.tags, flowInfo, flowTypeLabel])

  const creator =
    (assistantInfo as { creatorName?: string; creatorId?: string } | null)?.creatorName
    || assistantInfo?.creatorId
    || (flowInfo as { creatorName?: string; creatorId?: string } | null)?.creatorName
    || flowInfo?.creatorId
    || '-'
  const updatedTime = assistantInfo?.updatedTime || flowInfo?.updatedTime || '-'
  const version = flowInfo?.currentVersionName
    || (flowInfo as { currentVersion?: string } | null)?.currentVersion
    || (flowInfo as { version?: string } | null)?.version
    || (flowInfo?.data as { version?: string } | undefined)?.version
    || (assistantInfo as { version?: string } | null)?.version
    || '-'

  useEffect(() => {
    const logoSource = assistantInfo?.logo || flowInfo?.logo || ''
    if (!logoSource) {
      clearLogoPreview()
      return
    }
    void loadLogoPreview(String(logoSource))
  }, [assistantInfo?.logo, clearLogoPreview, flowInfo?.logo, loadLogoPreview])

  const stats = {
    interaction: detailInfo?.interactionCount ?? 0,
    copy: detailInfo?.copyCount ?? 0,
    collect: detailInfo?.collectCount ?? 0,
  }
  const isCollected = Boolean(detailInfo?.isCollected)

  const assistantWsUrl = useMemo(() => {
    if (!isAssistant || !flowId || !userInfo?.id) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/assistant/chat/${flowId}?user_id=${userInfo.id}`
  }, [flowId, isAssistant, userInfo?.id])

  const flowWsUrl = useMemo(() => {
    if (!isFlow || !flowId || !userInfo?.id) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/workflow/chat/${flowId}?user_id=${userInfo.id}`
  }, [flowId, isFlow, userInfo?.id])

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

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      window.history.back()
      return
    }
    navigate({ to: '/recommend/agent' })
  }

  const handleCollect = async () => {
    if (!flowId) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    const { error } = await agentSquareCollectPost({ flowId, flowType })
    if (error) return
    const nextCollected = !isCollected
    setDetailInfo((prev) => {
      const prevCount = prev?.collectCount ?? 0
      return {
        interactionCount: prev?.interactionCount,
        copyCount: prev?.copyCount,
        collectCount: Math.max(0, prevCount + (nextCollected ? 1 : -1)),
        isCollected: nextCollected,
      }
    })
    toast.success(nextCollected ? t('buildPage.collectSuccess') : t('buildPage.uncollectSuccess'))
  }

  const handleCopy = async () => {
    if (!flowId) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    if (!activeSpace?.id) {
      toast.error(t('buildPage.selectSpaceFirst'))
      return
    }
    const { error } = await agentSquareCopyPost({
      flowId,
      flowType,
      spaceId: activeSpace.id as number,
    })
    if (error) return
    setDetailInfo((prev) =>
      prev
        ? {
          ...prev,
          copyCount: (prev.copyCount ?? 0) + 1,
        }
        : prev
    )
    message({
      title: t('buildPage.copySuccessTitle'),
      variant: 'success',
      description: t('buildPage.copySuccessDesc'),
    })
    navigate({ to: '/space/build' })
  }

  return (
    <div className="w-full h-full min-h-0 overflow-hidden flex flex-col relative px-3 py-2" data-layout="fixed">
      <Button variant="ghost" size="icon" onClick={handleBack} className="text-[#28303F] dark:text-[#E5E7EB] absolute left-3 top-2 z-2">
        <ChevronLeft className="size-5" />
      </Button>
      <div className="flex flex-col gap-6 flex-1 min-h-0 overflow-hidden">
        <div className="flex items-stretch gap-6 flex-1 min-h-0 overflow-hidden">
          <div className="flex flex-col gap-6 flex-1 min-h-0">
            <div className="flex-1 min-h-0">
              <div className="h-full bg-transparent border border-transparent relative overflow-hidden">
                {loading && (
                  <div className="flex items-center justify-center h-full">
                    <Spinner />
                  </div>
                )}
                {!loading && error && (
                  <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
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
                      logoUrl={logoUrl}
                      flowChatData={flowChatData}
                      assistantWsUrl={assistantWsUrl}
                      flowWsUrl={flowWsUrl}
                      guideQuestions={guideQuestions}
                      guideWord={guideWord}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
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
                      logoUrl={logoUrl}
                      flowChatData={flowChatData}
                      assistantWsUrl={assistantWsUrl}
                      flowWsUrl={flowWsUrl}
                      guideQuestions={guideQuestions}
                      guideWord={guideWord}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                      {t('agentSquare.missingFlowData')}
                    </div>
                  )
                )}
                {!loading && !error && !isAssistant && !isFlow && (
                  <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                    {t('agentSquare.unsupportedType')}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className={`relative min-h-0 pb-4 shrink-0 overflow-hidden transition-[width] duration-300 ease-in-out ${appInfoCollapsed ? 'w-9' : 'w-[370px]'}`}>
            <button
              type="button"
              onClick={() => setAppInfoCollapsed((prev) => !prev)}
              aria-label={appInfoCollapsed ? t('agentSquare.expand') : t('agentSquare.collapse')}
              title={appInfoCollapsed ? t('agentSquare.expand') : t('agentSquare.collapse')}
              className="absolute left-[4px] top-1/2 z-20 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-l-md bg-white text-primary transition-colors hover:bg-white dark:border-white/10 dark:bg-[#17181D]/95 dark:text-white/80 dark:hover:bg-[#1D1F27]"
            >
              {appInfoCollapsed ? <ArrowCircleLeftIcon size={22} weight="duotone" /> : <ArrowCircleRightIcon size={22} weight="duotone" />}
            </button>

            <div
              className={`h-full w-[370px] pl-9 transition-transform duration-300 ease-in-out ${appInfoCollapsed ? 'translate-x-[334px]' : 'translate-x-0'}`}
            >
              <div className={`bg-white dark:bg-black/40 rounded-sm dark:shadow-none border border-black/4 dark:border-white/10 flex flex-col h-full ${appInfoCollapsed ? 'pointer-events-none' : 'pointer-events-auto'}`}>
                <div className="flex flex-col gap-2 p-4">
                  <h2 className="text-[16px] font-bold text-[#22262B] dark:text-white">
                    {appName}
                  </h2>
                  {appDescription && <p className="text-[13px] leading-6 text-[#5F6873] dark:text-white/70">
                    {appDescription}
                  </p>}
                  <p className="text-[12px] text-[#5F6873] dark:text-white/60">
                    {t('agentSquare.creator', { name: creator })}
                  </p>
                  <p className="text-[12px] text-[#5F6873] dark:text-white/60">
                    {t('agentSquare.updatedTime', { time: updatedTime })}
                  </p>
                  {isFlow && (
                    <div className="flex items-center gap-1 text-[12px] text-[#5F6873] dark:text-white/60">
                      <img src={versionIcon} alt="" className="w-4 h-4" />
                      <span>{t('agentSquare.currentVersion', { version })}</span>
                    </div>
                  )}
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="px-2 py-[3px] rounded bg-[#F5F6FB] dark:bg-white/10 text-[#22262B] dark:text-white text-[12px]">
                      {flowTypeLabel}
                    </span>
                    {tagNames.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-[3px] rounded bg-[#F5F6FB] dark:bg-white/10 text-[#22262B] dark:text-white text-[12px]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-4 flex flex-col gap-3">
                  <h2 className="text-[16px] font-medium text-[#22262B] dark:text-white">
                    {t('agentSquare.appDataTitle')}
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex-1 flex items-end justify-between gap-4 bg-[#F6F8FA] dark:bg-white/5 rounded-sm p-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[13px] font-medium text-[#22262B] dark:text-[#E5E7EB]">
                          {t('agentSquare.interactionCount')}
                        </span>
                        <span className="text-[20px] font-medium text-[#22262B] dark:text-white">{stats.interaction}</span>
                      </div>
                      <MouseLeftClickIcon size={24} weight="duotone" />
                    </div>
                    <div className="flex-1 flex items-end justify-between gap-4 bg-[#F6F8FA] dark:bg-white/5 rounded-sm p-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[13px] font-medium text-[#22262B] dark:text-[#E5E7EB]">
                          {t('agentSquare.copyCount')}
                        </span>
                        <span className="text-[20px] font-medium text-[#22262B] dark:text-white">{stats.copy}</span>
                      </div>
                      <Tooltip delayDuration={200}>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={handleCopy}
                            className="text-[#28303F] dark:text-[#E5E7EB] transition-all duration-200 hover:scale-110 hover:text-[#111827] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 rounded-sm"
                            aria-label={t('copy')}
                          >
                            <CopyIcon size={24} weight="duotone" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>{t('copy')}</TooltipContent>
                      </Tooltip>
                    </div>
                    <div className="flex-1 flex items-end justify-between gap-4 bg-[#F6F8FA] dark:bg-white/5 rounded-sm p-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-[13px] font-medium text-[#22262B] dark:text-[#E5E7EB]">
                          {t('agentSquare.collectCount')}
                        </span>
                        <span className="text-[20px] font-medium text-[#22262B] dark:text-white">{stats.collect}</span>
                      </div>
                      <Tooltip delayDuration={200}>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={handleCollect}
                            className={`transition-all duration-200 hover:scale-110 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${isCollected
                              ? 'text-[#F59E0B] dark:text-[#FBBF24]'
                              : 'text-[#28303F] dark:text-[#E5E7EB] hover:text-[#111827] dark:hover:text-white'
                              }`}
                            aria-label={isCollected ? t('buildPage.cancelCollect') : t('buildPage.collect')}
                          >
                            <StarIcon size={24} weight="duotone" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>{isCollected ? t('buildPage.cancelCollect') : t('buildPage.collect')}</TooltipContent>
                      </Tooltip>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
