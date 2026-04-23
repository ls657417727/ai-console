import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  assistantGenerateQuestionGet,
  assistantInfoGet,
  type AssistantInfo,
  type SysMenuTreeVO,
} from '@/servers'
import { DEFAULT_ASSISTANT_TITLE } from '../constants'
import { buildPageInfo, getBreadcrumbByPath } from '../pageinfo'
import {
  extractPresetQuestionResult,
  normalizeQuestionList,
} from '../preset-question'

/**
 * 助手信息与预置问题状态：
 * - 拉取 assistantInfo（用于名称/描述/guideQuestion）；
 * - 根据当前路由生成推荐问题；
 * - 通过请求序号避免并发请求回写旧数据。
 */
type ToastNotifier = ReturnType<
  typeof import('@/hooks/use-toast').useToast
>['message']

type UseAssistantPresetParams = {
  activeSpaceId?: number
  assistantId: number
  defaultAssistantTitle?: string
  questionSource?: 'generate' | 'assistantInfo'
  pathname: string
  activeMenuTree: SysMenuTreeVO[]
  notify: ToastNotifier
}

export const useAssistantPreset = ({
  activeSpaceId,
  assistantId,
  defaultAssistantTitle = DEFAULT_ASSISTANT_TITLE,
  questionSource = 'generate',
  pathname,
  activeMenuTree,
  notify,
}: UseAssistantPresetParams) => {
  const messageRef = useRef(notify)
  const activeMenuTreeRef = useRef((activeMenuTree || []) as SysMenuTreeVO[])
  const assistantErrorToastRef = useRef(false)
  const questionRequestSeqRef = useRef(0)

  const [assistantInfo, setAssistantInfo] = useState<AssistantInfo | null>(null)
  const [presetLoading, setPresetLoading] = useState(false)
  const [presetQuestions, setPresetQuestions] = useState<string[]>([])

  const assistantName = useMemo(() => {
    const name = assistantInfo?.name?.trim()
    return name || defaultAssistantTitle
  }, [assistantInfo?.name, defaultAssistantTitle])

  const fallbackQuestions = useMemo(
    () => normalizeQuestionList(assistantInfo?.guideQuestion),
    [assistantInfo?.guideQuestion]
  )
  const fallbackQuestionsRef = useRef<string[]>(fallbackQuestions)

  useEffect(() => {
    messageRef.current = notify
  }, [notify])

  useEffect(() => {
    activeMenuTreeRef.current = (activeMenuTree || []) as SysMenuTreeVO[]
  }, [activeMenuTree])

  useEffect(() => {
    fallbackQuestionsRef.current = fallbackQuestions
  }, [fallbackQuestions])

  const loadPresetQuestions = useCallback(
    async (targetPath: string, silent = true) => {
      if (!activeSpaceId) return
      if (questionSource === 'assistantInfo') {
        setPresetQuestions(fallbackQuestionsRef.current)
        setPresetLoading(false)
        return
      }
      // 通过递增序号确保只接收“最后一次请求”结果，避免并发回写旧数据。
      const currentSeq = questionRequestSeqRef.current + 1
      questionRequestSeqRef.current = currentSeq
      setPresetLoading(true)

      const title = document.title || defaultAssistantTitle
      const breadcrumb = getBreadcrumbByPath(
        activeMenuTreeRef.current,
        targetPath
      )
      const pageinfo = buildPageInfo({
        pathname: targetPath,
        title,
        breadcrumb,
      })

      const { data, error } = await assistantGenerateQuestionGet({
        pageinfo,
        space_id: activeSpaceId,
      })

      // 当前请求已过期，直接丢弃结果，交给新请求接管 loading 状态。
      if (currentSeq !== questionRequestSeqRef.current) return

      const result = error
        ? extractPresetQuestionResult([], fallbackQuestionsRef.current)
        : extractPresetQuestionResult(data, fallbackQuestionsRef.current)

      setPresetQuestions(result.questions)
      setPresetLoading(false)

      if (!silent && error) {
        messageRef.current({
          variant: 'warning',
          description:
            result.questions.length > 0
              ? '预置问题生成失败，已使用默认问题'
              : '预置问题生成失败，请稍后重试',
        })
      }
    },
    [activeSpaceId, defaultAssistantTitle, questionSource]
  )

  useEffect(() => {
    if (!activeSpaceId) {
      setPresetLoading(false)
      return
    }
    let cancelled = false
    if (questionSource === 'assistantInfo') {
      setPresetLoading(true)
    }

    void (async () => {
      const { data, error } = await assistantInfoGet({
        assistant_id: assistantId,
        space_id: activeSpaceId,
      })
      if (cancelled) return

      if (error || !data) {
        setAssistantInfo(null)
        if (questionSource === 'assistantInfo') {
          setPresetLoading(false)
        }
        if (!assistantErrorToastRef.current) {
          messageRef.current({
            variant: 'warning',
            description: '助手信息加载失败，已切换为默认配置',
          })
          assistantErrorToastRef.current = true
        }
        return
      }

      assistantErrorToastRef.current = false
      setAssistantInfo(data)
      if (questionSource === 'assistantInfo') {
        setPresetLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [activeSpaceId, assistantId, questionSource])

  useEffect(() => {
    if (questionSource !== 'assistantInfo') return
    setPresetQuestions(fallbackQuestions)
    setPresetLoading(false)
  }, [fallbackQuestions, questionSource])

  useEffect(() => {
    if (!activeSpaceId) return
    if (questionSource === 'assistantInfo') {
      setPresetQuestions(fallbackQuestionsRef.current)
      setPresetLoading(false)
      return
    }
    const timer = window.setTimeout(() => {
      void loadPresetQuestions(pathname, true)
    }, 260)
    return () => window.clearTimeout(timer)
  }, [activeSpaceId, loadPresetQuestions, pathname, questionSource])

  const refreshPresetQuestions = useCallback(
    async (silent = false) => {
      await loadPresetQuestions(pathname, silent)
    },
    [loadPresetQuestions, pathname]
  )

  return {
    assistantInfo,
    assistantName,
    presetLoading,
    presetQuestions,
    refreshPresetQuestions,
  }
}
