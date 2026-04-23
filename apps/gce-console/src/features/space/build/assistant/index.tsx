import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { assistantUpdatePost } from '@/servers'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Spinner,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import {
  extractRequestErrorMeta,
  isForbiddenAccessError,
} from '@/lib/request-error-meta'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import ApiMainPage from '@/components/apiComponent'
import { API_TYPE } from '@/components/apiComponent/types'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import AnalysisStatistics from '../flow/AnalysisStatistics'
import { OnlineState } from '../flow/flow'
import { toAssistantDatabasePayload } from './assistant-database'
import { useAssistantStore } from './assistant-store'
import Header from './editAssistant/Header'
import Prompt from './editAssistant/Prompt'
import Setting from './editAssistant/Setting'
import TestChat from './editAssistant/TestChat'

const MAX_TOKEN_LIMIT = 100 * 10000

type NavigationBlocker = {
  state: 'blocked' | 'unblocked'
  proceed: () => void
  reset: () => void
  block: (action: () => void) => void
}

const useNavigationBlocker = (shouldBlock: boolean): NavigationBlocker => {
  const [state, setState] = useState<'blocked' | 'unblocked'>('unblocked')
  const pendingActionRef = useRef<(() => void) | null>(null)

  const block = (action: () => void) => {
    if (!shouldBlock) {
      action()
      return
    }
    pendingActionRef.current = action
    setState('blocked')
  }

  const proceed = () => {
    const action = pendingActionRef.current
    pendingActionRef.current = null
    setState('unblocked')
    action?.()
  }

  const reset = () => {
    pendingActionRef.current = null
    setState('unblocked')
  }

  useEffect(() => {
    if (!shouldBlock && state === 'blocked') {
      reset()
    }
  }, [shouldBlock, state])

  return { state, proceed, reset, block }
}

const useBeforeUnload = (changed: boolean) => {
  useEffect(() => {
    if (!changed) return undefined
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [changed])
}

export default function AssistantPage() {
  const { id } = useParams({
    from: '/_authenticated/space/build/assistant/$id',
  })
  const navigate = useNavigate()
  const search = useSearch({ strict: false })
  const { activeSpace } = useAuth()
  const { toast, message } = useToast()
  const { t } = useTranslation('flow')
  const assistantId = Number(id)

  const {
    assistantState,
    changed,
    loadAssistantState,
    saveAfter,
    changeStatus,
    destroy,
  } = useAssistantStore()

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<unknown | null>(null)
  const [saving, setSaving] = useState(false)
  const requestIdRef = useRef(0)
  const [activeTab, setActiveTab] = useState<'edit' | 'api' | 'analysis'>(
    () => {
      const tab = (search as { tab?: string }).tab
      if (tab === 'platform-publish') return 'api'
      if (tab === 'analysis') return 'analysis'
      return 'edit'
    }
  )

  const loadAssistant = useCallback(
    async (requestId: number) => {
      if (!activeSpace?.id || Number.isNaN(assistantId)) {
        setLoading(false)
        return
      }
      setLoading(true)
      setLoadError(null)
      try {
        await loadAssistantState(assistantId, activeSpace.id)
      } catch (error) {
        if (requestId !== requestIdRef.current) return
        const meta = extractRequestErrorMeta(error)
        if (meta.isCanceled) return
        if (isForbiddenAccessError(error)) {
          navigate({ to: '/space/build', replace: true })
          return
        }
        setLoadError(error)
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false)
        }
      }
    },
    [activeSpace?.id, assistantId, loadAssistantState, navigate]
  )

  useEffect(() => {
    if (!activeSpace?.id || Number.isNaN(assistantId)) {
      setLoading(false)
      return
    }
    const requestId = ++requestIdRef.current
    void loadAssistant(requestId)
    return () => {
      requestIdRef.current += 1
    }
  }, [assistantId, activeSpace?.id, loadAssistant])

  useEffect(() => {
    return () => destroy()
  }, [destroy])

  useBeforeUnload(changed)
  const blocker = useNavigationBlocker(changed)

  const guideQuestions = useMemo(
    () =>
      assistantState.guideQuestion.filter(
        (item) => item && item.trim().length > 0
      ),
    [assistantState.guideQuestion]
  )

  const validateAssistant = () => {
    const errors: string[] = []
    if (!assistantState.modelId) {
      errors.push(t('assistantModelRequired'))
    }
    if (
      assistantState.maxToken === undefined ||
      !Number.isFinite(assistantState.maxToken) ||
      assistantState.maxToken < 0 ||
      assistantState.maxToken > MAX_TOKEN_LIMIT
    ) {
      errors.push(t('assistantMaxTokenInvalid'))
    }
    if (assistantState.guideQuestion.some((item) => item.length > 50)) {
      errors.push(t('assistantGuideQuestionTooLong'))
    }
    if (assistantState.guideWord.length > 1000) {
      errors.push(t('assistantGuideWordTooLong'))
    }

    if (errors.length) {
      message({
        title: t('prompt'),
        variant: 'error',
        description: errors,
      })
      return false
    }
    return true
  }

  const handleSave = async (showToast = true, showLoading = showToast) => {
    if (!activeSpace?.id) return false
    if (!validateAssistant()) return false
    if (showLoading) setSaving(true)

    const modelIdRaw = assistantState.modelId
    const modelId = modelIdRaw !== undefined ? Number(modelIdRaw) : undefined

    const toolList = assistantState.toolList
      .map((tool) => tool.id)
      .filter(
        (toolId): toolId is string | number =>
          toolId !== undefined && toolId !== null && toolId !== ''
      )

    const payload = {
      spaceId: activeSpace.id,
      assistantId: assistantState.id,
      name: assistantState.name || undefined,
      description: assistantState.description || undefined,
      logo: assistantState.logo || undefined,
      prompt: assistantState.prompt || undefined,
      guideWord: assistantState.guideWord || undefined,
      guideQuestion: assistantState.guideQuestion.filter(
        (item) => item.trim().length > 0
      ),
      modelId: Number.isNaN(modelId) ? undefined : modelId,
      temperature: assistantState.temperature,
      maxToken: assistantState.maxToken,
      toolList: toolList as unknown as number[],
      tags: assistantState.tags.map((tag) => tag.id),
      knowledgeList: assistantState.knowledgeList.map((item) =>
        Number(item.id)
      ),
      databaseList: toAssistantDatabasePayload(assistantState.databaseList),
      interactionConfig: { ...assistantState.interactionConfig },
    }

    try {
      const { error } = await assistantUpdatePost(payload)
      if (error) {
        toast.error(t('saveFailed'))
        return false
      }
      saveAfter()
      if (showToast) toast.success(t('saveSuccess'))
      return true
    } finally {
      if (showLoading) setSaving(false)
    }
  }

  const handleBack = () => {
    blocker.block(() => {
      if (window.history.state && window.history.state.idx > 0) {
        window.history.back()
      } else {
        navigate({ to: '/space/build' })
      }
    })
  }

  const handleSaveAndLeave = async () => {
    const ok = await handleSave(true)
    if (ok) blocker.proceed()
  }

  const handleRetryLoad = () => {
    const requestId = ++requestIdRef.current
    void loadAssistant(requestId)
  }

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  if (Number.isNaN(assistantId)) {
    return <div className='p-6'>{t('assistantIdInvalid')}</div>
  }

  if (loading) {
    return (
      <div className='flex h-[60vh] items-center justify-center'>
        <Spinner />
      </div>
    )
  }

  if (loadError) {
    return (
      <div className='flex h-[60vh] flex-col items-center justify-center gap-4'>
        <div className='text-muted-foreground'>{t('detailLoadFailed')}</div>
        <Button variant='outline' onClick={handleRetryLoad}>
          {t('retryLoad')}
        </Button>
      </div>
    )
  }

  const handleTabChange = (tab: 'edit' | 'api' | 'analysis') => {
    setActiveTab(tab)
  }

  return (
    <div className='min-h-full bg-background-main text-foreground'>
      <Header
        onBack={handleBack}
        onSave={() => handleSave(true)}
        onTabChange={handleTabChange}
        saving={saving}
      />
      <div className='relative h-[calc(100vh-70px)]'>
        {/* 编辑页面 */}
        <div
          className={`flex h-full gap-6 bg-background-main p-6 ${activeTab === 'edit' ? '' : 'hidden'}`}
        >
          <div className='border-border/60 flex flex-1 flex-col overflow-hidden rounded-xl border bg-background-main-content shadow-sm'>
            <div className='border-border/40 flex shrink-0 items-center gap-2 border-b px-5 py-4 text-lg font-medium'>
              <div className='from-primary rounded-sm bg-gradient-to-tr to-purple-400 p-0.5'></div>
              <span className='from-primary bg-gradient-to-r to-purple-500 bg-clip-text text-transparent'>
                {t('assistantConfig')}
              </span>
            </div>
            <div className='divide-border/40 flex h-0 flex-1 divide-x'>
              <Prompt />
              <Setting />
            </div>
          </div>
          <div className='border-border/60 relative flex h-full min-h-0 w-[32%] flex-col overflow-hidden rounded-xl border bg-background-main-content shadow-sm'>
            <TestChat
              assistantId={assistantState.id}
              guideQuestion={guideQuestions}
            />
          </div>
        </div>
        {/* API 发布页面 */}
        <div className={`h-full ${activeTab === 'api' ? '' : 'hidden'}`}>
          <ApiMainPage type={API_TYPE.ASSISTANT} />
        </div>
        {/* 分析统计页面 */}
        <div
          className={
            activeTab === 'analysis'
              ? 'h-full'
              : 'pointer-events-none invisible absolute inset-0 h-full w-full'
          }
          aria-hidden={activeTab !== 'analysis'}
        >
          <AnalysisStatistics flowId={assistantState.id} flowType={3} />
        </div>
      </div>

      <Dialog open={blocker.state === 'blocked'}>
        <DialogContent className='sm:max-w-[425px]' close={false}>
          <DialogHeader>
            <DialogTitle>{t('prompt')}</DialogTitle>
            <DialogDescription>
              {assistantState.status === OnlineState.OnLine
                ? t('assistantOnlineEditWarning')
                : t('assistantUnsavedChangesConfirm')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            {assistantState.status !== OnlineState.OnLine && (
              <Button className='h-8' onClick={handleSaveAndLeave}>
                {t('leaveAndSave')}
              </Button>
            )}
            <Button
              className='h-8'
              variant='destructive'
              onClick={blocker.proceed}
            >
              {t('exitWithoutSave')}
            </Button>
            <Button className='h-8' variant='outline' onClick={blocker.reset}>
              {t('cancel')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
