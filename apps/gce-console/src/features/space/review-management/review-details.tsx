import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, CheckCircle, AlertCircle } from 'lucide-react'
import { Button, Spinner, Form, FormItem, FormControl, FormLabel, FormMessage, FormField, Textarea } from '@gce/ui'
import DialogComp from '@/components/common/dialog'
import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import versionIcon from '@/assets/imgs/version.png'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import { useFilePreview } from '@/hooks/use-file-preview'
import appConfig from '@/config/app'
import { useTranslation } from 'react-i18next'

const FLOW_TYPE_KEY_MAP: Record<number, string> = {
  2: 'buildPage.flowType.workflow',
  3: 'buildPage.flowType.assistant',
}
import { cn } from '@/lib/utils'
import {
  agentSquareAssistantDetailGet,
  agentSquareFlowDetailGet,
  releaseByResourceTypeVersionDetailByResourceIdGet,
  releaseManageBatchReviewPost,
  type AssistantInfo,
  type VersionVO,
  type VersionReleaseDetailWithAccessCtrl,
  VersionReleaseReviewBatchParamReviewResult,
} from '@/servers'
import ChatContainer from '@/features/recommend/agent/chat/ChatContainer'
import { AppNumType, AppNumToType } from '@/features/space/build/flow/app'
import { getApiBasePath } from '@/lib/base-ur'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'



const RESOURCE_TYPE_TO_FLOW_TYPE: Record<string, number> = {
  work_flow: 2,
  assistant: 3,
  skill: 1, // Assuming skill is 1
  tool: 4,  // Assuming tool is 4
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

// Review Dialog Schema - Optional reason initially, validated manually based on action
const reviewSchema = z.object({
  reason: z.string().optional(),
})

export default function ReviewDetails() {
  const { t } = useTranslation(['space', 'flow'])
  const navigate = useNavigate()
  const { id } = useParams({ strict: false })
  const search = useSearch({ strict: false }) as {
    resourceId?: number;
    resourceType?: string;
    aiSuggestion?: string;
    aiSuggestionDetail?: string;
    reviewStatus?: number;
    reviewSuggestion?: string;
    platformTags?: string;
  }
  const releaseId = Number(id)
  const resourceId = Number(search.resourceId)
  const resourceTypeString = search.resourceType || ''
  const aiSuggestion = search.aiSuggestion || '-'
  const aiSuggestionDetail = search.aiSuggestionDetail || ''
  const reviewStatus = Number(search.reviewStatus ?? 0)
  const reviewSuggestion = search.reviewSuggestion || ''
  const platformTags = search.platformTags || ''

  const flowType = RESOURCE_TYPE_TO_FLOW_TYPE[resourceTypeString] || 0
  const isAssistant = flowType === 3
  const isFlow = flowType === 2

  const { userInfo, activeSpace } = useAuth()
  const { toast, message } = useToast()
  const toastRef = useRef(toast)

  const [detailInfo, setDetailInfo] = useState<VersionReleaseDetailWithAccessCtrl | null>(null)
  const [assistantInfo, setAssistantInfo] = useState<AssistantInfo | null>(null)
  const [flowInfo, setFlowInfo] = useState<VersionVO | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Review Dialog State
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [reviewAction, setReviewAction] = useState<'pass' | 'reject' | null>(null)

  const { previewUrl: logoUrl, load: loadLogoPreview, clear: clearLogoPreview } = useFilePreview({
    onLoadError: (err) => {
      console.error('Failed to load agent logo', err)
    },
  })

  useEffect(() => {
    if (Number.isNaN(releaseId) || Number.isNaN(resourceId) || !resourceTypeString) {
      setError(t('missingRequiredParams'))
      setLoading(false)
    }
  }, [releaseId, resourceId, resourceTypeString, t])

  useEffect(() => {
    toastRef.current = toast
  }, [toast])

  useEffect(() => {
    if (Number.isNaN(releaseId) || Number.isNaN(resourceId)) return
    if (!isFlow && !isAssistant) {
      setError(t('reviewDetail.unsupportedResourceType'))
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const run = async () => {
      // 1. Get Release Metadata
      const releaseRes = await releaseByResourceTypeVersionDetailByResourceIdGet(
        resourceTypeString as any,
        resourceId
      )

      if (releaseRes.error) {
        toastRef.current.error(t('reviewDetail.fetchReleaseDetailFailed'))
        setError(t('reviewDetail.releaseDetailFetchFailed'))
        setLoading(false)
        return
      }

      setDetailInfo(releaseRes.data ?? null)

      // 2. Get Content (Assistant/Flow Detail)
      // Note: Using agentSquare APIs as a fallback to get content structure.
      // Ideally should use a version-specific API if available.
      if (isAssistant) {
        const infoRes = await agentSquareAssistantDetailGet({ assistant_id: resourceId })
        if (infoRes.error) {
          // If square API fails (e.g. not published), we might need another way.
          // For now, log and show error.
          console.error('Failed to fetch assistant detail', infoRes.error)
          // Don't block if we have release info, but content will be missing.
        } else {
          setAssistantInfo(infoRes.data ?? null)
          setFlowInfo(null)
        }
      } else if (isFlow) {
        const infoRes = await agentSquareFlowDetailGet({ flow_id: resourceId })
        if (infoRes.error) {
          console.error('Failed to fetch flow detail', infoRes.error)
        } else {
          setFlowInfo(infoRes.data ?? null)
          setAssistantInfo(null)
        }
      }
      setLoading(false)
    }

    void run()
  }, [releaseId, resourceId, resourceTypeString, isAssistant, isFlow, t])

  const appName = detailInfo?.versionName || assistantInfo?.name || flowInfo?.name || '-'
  const appDescription = detailInfo?.description || assistantInfo?.description || flowInfo?.description || ''
  const guideWord = detailInfo?.description || assistantInfo?.guideWord || flowInfo?.guideWord || '' // Fallback
  // guideWord is usually in assistantInfo, but detailInfo has description.
  // Actually guideWord is specific.

  const guideQuestions = useMemo(
    () => (assistantInfo?.guideQuestion || []).filter((item) => item && item.trim().length > 0),
    [assistantInfo?.guideQuestion]
  )

  const flowTypeLabel = t('flow:buildPage.flowType.' + (FLOW_TYPE_KEY_MAP[flowType]?.split('.').pop() || 'unknown'))

  const tagNames = useMemo(() => {
    // Release detail doesn't give tags directly, maybe in assistantInfo
    const tags = Array.isArray(assistantInfo?.tags)
      ? assistantInfo?.tags.map(buildTagName).filter(Boolean)
      : []
    const unknownTypeLabel = t('flow:buildPage.flowType.unknown')
    if (flowTypeLabel && flowTypeLabel !== unknownTypeLabel) tags.push(flowTypeLabel)
    return Array.from(new Set(tags))
  }, [assistantInfo?.tags, flowTypeLabel, t])

  // 对齐 view-page.tsx 的取值逻辑
  const creator =
    (assistantInfo as { creatorName?: string; creatorId?: string } | null)?.creatorName
    || assistantInfo?.creatorId
    || (flowInfo as { creatorName?: string; creatorId?: string } | null)?.creatorName
    || flowInfo?.creatorId
    || '-'
  const updatedTime = assistantInfo?.updatedTime || flowInfo?.updatedTime || '-'
  const version = detailInfo?.versionName || '-'

  // Logo handling
  // detailInfo doesn't have logo. assistantInfo/flowInfo has it.
  useEffect(() => {
    const logoSource = assistantInfo?.logo || flowInfo?.logo || ''
    if (!logoSource) {
      clearLogoPreview()
      return
    }
    void loadLogoPreview(String(logoSource))
  }, [assistantInfo?.logo, clearLogoPreview, flowInfo?.logo, loadLogoPreview])

  const assistantWsUrl = useMemo(() => {
    if (!isAssistant || !resourceId || !userInfo?.id) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/assistant/chat/${resourceId}?user_id=${userInfo.id}`
  }, [resourceId, isAssistant, userInfo?.id])

  const flowWsUrl = useMemo(() => {
    if (!isFlow || !resourceId || !userInfo?.id) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/workflow/chat/${resourceId}?user_id=${userInfo.id}`
  }, [resourceId, isFlow, userInfo?.id])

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
    navigate({ to: '/space/review-management' })
  }

  const form = useForm<{ reason?: string }>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { reason: '' },
  })

  const handleOpenReviewDialog = (action: 'pass' | 'reject') => {
    setReviewAction(action)
    setReviewDialogOpen(true)
    form.reset()
  }

  const handleReviewSubmit = async (values: { reason?: string }) => {
    if (!releaseId || !reviewAction) return

    // Manual validation for reject action
    if (reviewAction === 'reject' && !values.reason?.trim()) {
      form.setError('reason', { message: t('reviewDetail.pleaseInputRejectReason') })
      return
    }

    const reviewResult = reviewAction === 'pass'
      ? VersionReleaseReviewBatchParamReviewResult.NUMBER_2
      : VersionReleaseReviewBatchParamReviewResult.NUMBER_4

    const { error } = await releaseManageBatchReviewPost({
      releaseReviewIds: [releaseId],
      reviewResult,
      reviewSuggestion: values.reason,
      spaceId: activeSpace?.id != null ? String(activeSpace.id) : undefined,
    })

    if (error) {
      toast.error(t('reviewDetail.operationFailed'))
      return
    }
    toast.success(reviewAction === 'pass' ? t('reviewDetail.reviewApproved') : t('reviewDetail.reviewRejected'))
    setReviewDialogOpen(false)
    handleBack()
  }

  const logoDisplay = logoUrl

  // Determine if AI suggestion is "Pass"
  const isAiPass = useMemo(() => {
    return /通过/.test(aiSuggestion) && !/不/.test(aiSuggestion)
  }, [aiSuggestion])

  return (
    <div className="w-full h-full min-h-0 overflow-hidden flex flex-col" data-layout="fixed">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-6">
          <Button variant="ghost" size="icon" onClick={handleBack} className="text-[#28303F] dark:text-[#E5E7EB]">
            <ChevronLeft className="size-5" />
          </Button>
          <div className="flex items-center gap-3">
            <img
              src={logoDisplay}
              alt=""
              className="w-10 h-10 rounded-[10px] border border-white shadow-[0_2px_12px_rgba(27,77,187,0.16)] object-cover"
            />
            <span className="text-[20px] font-medium text-[#22262B] dark:text-[#E5E7EB]">{appName}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {reviewStatus === 0 && (
            <>
              <Button variant="destructive" onClick={() => handleOpenReviewDialog('reject')}>
                {t('reviewManagement.dialog.reject')}
              </Button>
              <Button variant="default" onClick={() => handleOpenReviewDialog('pass')}>
                {t('reviewManagement.dialog.approve')}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-6 p-6 flex-1 min-h-0 overflow-hidden">
        <div className="flex items-stretch gap-6 flex-1 min-h-0 overflow-hidden">
          {/* Main Chat/Preview Area */}
          <div className="flex flex-col gap-6 flex-1 min-h-0">
            <div className="flex-1 min-h-0">
              <div className="h-full rounded-sm bg-transparent border border-transparent relative overflow-hidden">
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
                      flowId={resourceId}
                      assistantInfo={assistantInfo}
                      flowInfo={flowInfo}
                      flowChatData={flowChatData}
                      assistantWsUrl={assistantWsUrl}
                      flowWsUrl={flowWsUrl}
                      guideQuestions={guideQuestions}
                      guideWord={assistantInfo?.guideWord || ''}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                      {t('reviewDetail.previewDataLoadFailed')}
                    </div>
                  )
                )}
                {!loading && !error && isFlow && (
                  flowChatData && flowWsUrl ? (
                    <ChatContainer
                      flowType={flowType}
                      flowId={resourceId}
                      assistantInfo={assistantInfo}
                      flowInfo={flowInfo}
                      flowChatData={flowChatData}
                      assistantWsUrl={assistantWsUrl}
                      flowWsUrl={flowWsUrl}
                      guideQuestions={guideQuestions}
                      guideWord={flowInfo?.guideWord || ''}
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                      {t('reviewDetail.previewDataLoadFailed')}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>

          {/* Sidebar Info */}
          <div className="w-[370px] min-h-0 pb-4">
            <div className="bg-white dark:bg-transparent rounded-sm shadow-[0_2px_12px_rgba(0,0,0,0.06)] dark:shadow-none border border-transparent flex flex-col h-full">
              <div className="flex flex-col gap-2 p-4">
                <h2 className="text-[18px] font-medium text-[#22262B] dark:text-white">{t('reviewDetail.releaseInfo')}</h2>
                <p className="text-[14px] leading-6 text-[#5F6873] dark:text-white/70">
                  {appDescription || t('common.noDesc')}
                </p>
                <p className="text-[12px] text-[#5F6873] dark:text-white/60">{t('reviewDetail.creator')}{creator}</p>
                <p className="text-[12px] text-[#5F6873] dark:text-white/60">{t('common.updateTime')}{t('reviewManagement.colon')}{updatedTime}</p>
                <div className="flex items-center gap-1 text-[12px] text-[#5F6873] dark:text-white/60">
                  <img src={versionIcon} alt="" className="w-4 h-4" />
                  <span>{t('reviewDetail.releaseVersion')}{version}</span>
                </div>

                <div className="flex items-center flex-wrap gap-2 mt-2">
                  {tagNames.length ? (
                    tagNames.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-[3px] rounded bg-[#F5F6FB] dark:bg-black text-[#22262B] dark:text-white text-[12px]"
                      >
                        {tag}
                      </span>
                    ))
                  ) : (
                    <span className="px-2 py-[3px] rounded bg-[#F5F6FB] dark:bg-black text-[#22262B] dark:text-white text-[12px]">
                      {flowTypeLabel}
                    </span>
                  )}
                </div>
                {platformTags && (
                  <div className="flex flex-col gap-1 mt-1">
                    <span className="text-[12px] text-[#5F6873] dark:text-white/60">{t('reviewDetail.publishPlatform')}</span>
                    <div className="flex flex-wrap gap-2">
                      {platformTags.split(',').filter(Boolean).map((tag, index) => (
                        <span
                          key={index}
                          className="px-2 py-[3px] rounded bg-[#F5F6FB] dark:bg-black text-[#22262B] dark:text-white text-[12px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/*
              <div className="p-4 flex flex-col gap-3">
                <h2 className="text-[18px] font-medium text-[#22262B] dark:text-white">{t('reviewDetail.aiPreReviewResult')}</h2>
                <div className={cn(' dark:bg-black rounded-sm p-4', {
                  'bg-orange-100/50 border border-orange-100': !isAiPass,
                  'bg-green-100/50 border border-green-100': isAiPass,
                })}>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      {isAiPass ? (
                        <CheckCircle className="size-8 text-green-500 fill-green-100" />
                      ) : (
                        <AlertCircle className="size-8 text-orange-500 fill-orange-100" />
                      )}
                      <div className='flex flex-col'>
                        <div className='text-base font-bold leading-4'>
                          {t('reviewDetail.aiPreReviewSuggestion')}
                        </div>
                        <div className="text-sm font-medium leading-4">
                          {aiSuggestion}
                        </div>
                      </div>
                    </div>
                  </div>
                  {aiSuggestionDetail && (
                    <div className="flex flex-col gap-1 mt-4">
                      <span className="text-[14px] font-medium text-[#22262B] dark:text-[#E5E7EB]">{t('reviewDetail.detailDescription')}</span>
                      <p className="text-[14px] leading-6 text-[#5F6873] dark:text-white/70">
                        {aiSuggestionDetail}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              */}

              {reviewStatus !== 0 && (
                <div className="p-4 flex flex-col gap-3">
                  <h2 className="text-[18px] font-medium text-[#22262B] dark:text-white">{t('reviewDetail.manualReviewResult')}</h2>
                  <div className={cn(' dark:bg-black rounded-sm p-4', {
                    'bg-orange-100/50 border border-orange-100': reviewStatus !== 2,
                    'bg-green-100/50 border border-green-100': reviewStatus === 2,
                  })}>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        {reviewStatus === 2 ? (
                          <CheckCircle className="size-8 text-green-500 fill-green-100" />
                        ) : (
                          <AlertCircle className="size-8 text-orange-500 fill-orange-100" />
                        )}
                        <div className='flex flex-col'>
                          <div className='text-base font-bold leading-4'>
                            {reviewStatus === 2 ? t('reviewDetail.approvalApproved') : t('reviewDetail.approvalRejected')}
                          </div>
                        </div>
                      </div>
                    </div>
                    {reviewSuggestion && (
                      <div className="flex flex-col gap-1 mt-4">
                        <span className="text-[14px] font-medium text-[#22262B] dark:text-[#E5E7EB]">{t('reviewDetail.reviewOpinion')}</span>
                        <p className="text-[14px] leading-6 text-[#5F6873] dark:text-white/70">
                          {reviewSuggestion}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Review Dialog */}
      <DialogComp
        open={reviewDialogOpen}
        setOpen={setReviewDialogOpen}
        title={t('reviewDetail.reviewOpinionTitle')}
        className="!w-[350px]"
        footer={false}
      >
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleReviewSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  {/* <FormLabel>审核意见</FormLabel> */}
                  <FormControl>
                    <Textarea
                      placeholder={reviewAction === 'reject' ? t('reviewDetail.pleaseInputRejectReason') : t('reviewDetail.pleaseInputReviewOpinionOptional')}
                      {...field}
                      value={field.value || ''}
                      className="resize-none h-32"
                    />
                  </FormControl>
                  <FormMessage />
                  <div className="text-right text-xs text-muted-foreground">
                    {field.value?.length || 0}/100
                  </div>
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReviewDialogOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" variant={reviewAction === 'pass' ? 'default' : 'destructive'}>
                {reviewAction === 'pass' ? t('reviewManagement.dialog.approve') : t('reviewManagement.dialog.reject')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogComp>
    </div>
  )
}
