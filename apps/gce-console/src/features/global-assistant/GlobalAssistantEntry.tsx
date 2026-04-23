import {
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import appConfig from '@/config/app'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import { getApiBasePath } from '@/lib/base-ur'
import { copyText } from '@/lib/utils'
import { type SysMenuTreeVO } from '@/servers'
import {
  AI_ASSISTANT_ID,
  DEFAULT_ASSISTANT_TITLE,
  GUIDE_ASSISTANT_ID,
  GUIDE_ASSISTANT_TITLE,
  INPUT_MAX_ROWS,
  QUICK_ACTIONS,
  RUN_LOG_CATEGORIES,
  SCROLL_TO_BOTTOM_THRESHOLD,
  type QuickAction,
} from './constants'
import { useGlobalAssistantChat } from './useGlobalAssistantChat'
import { GlobalAssistantLauncher } from './components/GlobalAssistantLauncher'
import { GlobalAssistantPanel } from './components/GlobalAssistantPanel'
import { GlobalAssistantMessageList } from './components/GlobalAssistantMessageList'
import { GlobalAssistantComposer } from './components/GlobalAssistantComposer'
import { useAssistantLauncherState } from './hooks/useAssistantLauncherState'
import { useAssistantPreset } from './hooks/useAssistantPreset'
import './global-assistant-markdown.css'

type AssistantView = 'ai' | 'guide'

/**
 * 全局助手容器：
 * - 编排 launcher/panel/chat/preset 四类状态；
 * - 负责跨模块协作（滚动恢复、历史分页、输入高度同步）；
 * - 支持 AI 助手与使用指南助手覆盖切换。
 */
export default function GlobalAssistantEntry() {
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })
  const { activeSpace, activeMenuTree, userInfo } = useAuth()
  const { message } = useToast()

  const aiMessageContainerRef = useRef<HTMLDivElement | null>(null)
  const guideMessageContainerRef = useRef<HTMLDivElement | null>(null)
  const aiInputTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const guideInputTextareaRef = useRef<HTMLTextAreaElement | null>(null)
  const copyResetTimerRef = useRef<number | null>(null)

  const aiSavedScrollTopRef = useRef(0)
  const guideSavedScrollTopRef = useRef(0)
  const aiShouldRestoreScrollRef = useRef(false)
  const guideShouldRestoreScrollRef = useRef(false)

  const aiHistoryBootstrapRef = useRef(false)
  const aiHistoryLoadLockRef = useRef(false)
  const aiHistoryScrollSnapshotRef = useRef<{
    scrollTop: number
    scrollHeight: number
  } | null>(null)
  const messageRef = useRef(message)

  const [activeAssistantView, setActiveAssistantView] = useState<AssistantView>('ai')
  const [aiInputValue, setAiInputValue] = useState('')
  const [guideInputValue, setGuideInputValue] = useState('')
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null)
  const [copyNoticeVisible, setCopyNoticeVisible] = useState(false)
  const [showScrollToBottomBtn, setShowScrollToBottomBtn] = useState(false)

  const isGuideView = activeAssistantView === 'guide'

  const handleBeforeClosePanel = useCallback(() => {
    const container =
      activeAssistantView === 'guide'
        ? guideMessageContainerRef.current
        : aiMessageContainerRef.current
    if (container) {
      if (activeAssistantView === 'guide') {
        guideSavedScrollTopRef.current = container.scrollTop
      } else {
        aiSavedScrollTopRef.current = container.scrollTop
        aiShouldRestoreScrollRef.current = true
      }
    }

    if (typeof window !== 'undefined' && copyResetTimerRef.current !== null) {
      window.clearTimeout(copyResetTimerRef.current)
      copyResetTimerRef.current = null
    }
    setCopiedMessageId(null)
    setCopyNoticeVisible(false)
    setShowScrollToBottomBtn(false)
    // setActiveAssistantView('ai')
  }, [activeAssistantView])

  const {
    launcherRef,
    open,
    panelMounted,
    panelVisible,
    launcherPos,
    dockSide,
    isDragging,
    launcherCursor,
    panelStyle,
    launcherSize,
    setHovering,
    closePanel,
    handleLauncherPointerDown,
    handleLauncherPointerMove,
    handleLauncherPointerUp,
    handleLauncherPointerCancel,
    handleLauncherClick,
  } = useAssistantLauncherState({
    onBeforeClose: handleBeforeClosePanel,
  })

  const {
    assistantInfo: aiAssistantInfo,
    assistantName: aiAssistantName,
    presetLoading: aiPresetLoading,
    presetQuestions: aiPresetQuestions,
    refreshPresetQuestions: refreshAiPresetQuestions,
  } = useAssistantPreset({
    activeSpaceId: activeSpace?.id,
    assistantId: AI_ASSISTANT_ID,
    defaultAssistantTitle: DEFAULT_ASSISTANT_TITLE,
    pathname,
    activeMenuTree: (activeMenuTree || []) as SysMenuTreeVO[],
    notify: message,
  })

  const {
    assistantInfo: guideAssistantInfo,
    assistantName: guideAssistantName,
    presetLoading: guidePresetLoading,
    presetQuestions: guidePresetQuestions,
    refreshPresetQuestions: refreshGuidePresetQuestions,
  } = useAssistantPreset({
    activeSpaceId: activeSpace?.id,
    assistantId: GUIDE_ASSISTANT_ID,
    defaultAssistantTitle: GUIDE_ASSISTANT_TITLE,
    questionSource: 'assistantInfo',
    pathname,
    activeMenuTree: (activeMenuTree || []) as SysMenuTreeVO[],
    notify: message,
  })

  const aiWsUrl = useMemo(() => {
    if (!activeSpace?.id || !userInfo?.id) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/assistant/chat/${AI_ASSISTANT_ID}?user_id=${userInfo.id}`
  }, [activeSpace?.id, userInfo?.id])

  const guideWsUrl = useMemo(() => {
    if (!activeSpace?.id || !userInfo?.id) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/assistant/chat/${GUIDE_ASSISTANT_ID}?user_id=${userInfo.id}`
  }, [activeSpace?.id, userInfo?.id])

  const {
    messages: aiMessages,
    sessionMode: aiSessionMode,
    historyLoading: aiHistoryLoading,
    historyLoadingMore: aiHistoryLoadingMore,
    historyHasMore: aiHistoryHasMore,
    historyTimeLabel: aiHistoryTimeLabel,
    inputLock: aiInputLock,
    hasVisibleNonHiddenTextInCurrentRun: aiHasVisibleNonHiddenTextInCurrentRun,
    stop: aiStop,
    placeholder: aiPlaceholder,
    sendMessage: sendAiMessage,
    stopRun: stopAiRun,
    resetSession: resetAiSession,
    bootstrapLatestConversation: bootstrapAiLatestConversation,
    loadMoreHistory: loadAiMoreHistory,
  } = useGlobalAssistantChat({
    wsUrl: aiWsUrl,
    assistantId: AI_ASSISTANT_ID,
    assistantName: aiAssistantName,
    assistantDescription: aiAssistantInfo?.description || '',
    enableHistory: true,
    includeChatId: true,
  })

  const {
    messages: guideMessages,
    sessionMode: guideSessionMode,
    historyLoading: guideHistoryLoading,
    historyLoadingMore: guideHistoryLoadingMore,
    historyHasMore: guideHistoryHasMore,
    historyTimeLabel: guideHistoryTimeLabel,
    inputLock: guideInputLock,
    hasVisibleNonHiddenTextInCurrentRun: guideHasVisibleNonHiddenTextInCurrentRun,
    stop: guideStop,
    placeholder: guidePlaceholder,
    sendMessage: sendGuideMessage,
    stopRun: stopGuideRun,
    resetSession: resetGuideSession,
  } = useGlobalAssistantChat({
    wsUrl: guideWsUrl,
    assistantId: GUIDE_ASSISTANT_ID,
    assistantName: guideAssistantName,
    assistantDescription: guideAssistantInfo?.description || '',
    enableHistory: false,
    includeChatId: false,
  })

  const messages = isGuideView ? guideMessages : aiMessages
  const sessionMode = isGuideView ? guideSessionMode : aiSessionMode
  const historyLoading = isGuideView ? guideHistoryLoading : aiHistoryLoading
  const historyLoadingMore = isGuideView
    ? guideHistoryLoadingMore
    : aiHistoryLoadingMore
  const historyHasMore = isGuideView ? guideHistoryHasMore : aiHistoryHasMore
  const historyTimeLabel = isGuideView ? guideHistoryTimeLabel : aiHistoryTimeLabel
  const inputLock = isGuideView ? guideInputLock : aiInputLock
  const hasVisibleNonHiddenTextInCurrentRun = isGuideView
    ? guideHasVisibleNonHiddenTextInCurrentRun
    : aiHasVisibleNonHiddenTextInCurrentRun
  const stop = isGuideView ? guideStop : aiStop
  const placeholder = isGuideView ? guidePlaceholder : aiPlaceholder
  const sendMessage = isGuideView ? sendGuideMessage : sendAiMessage
  const stopRun = isGuideView ? stopGuideRun : stopAiRun
  const refreshPresetQuestions = isGuideView
    ? refreshGuidePresetQuestions
    : refreshAiPresetQuestions
  const presetLoading = isGuideView ? guidePresetLoading : aiPresetLoading
  const presetQuestions = isGuideView ? guidePresetQuestions : aiPresetQuestions
  const assistantName = isGuideView ? guideAssistantName : aiAssistantName
  const guideWord = isGuideView ? (guideAssistantInfo?.guideWord || '').trim() : ''
  const inputValue = isGuideView ? guideInputValue : aiInputValue
  const inputTextareaRef = isGuideView ? guideInputTextareaRef : aiInputTextareaRef
  const messageContainerRef = isGuideView
    ? guideMessageContainerRef
    : aiMessageContainerRef

  useEffect(() => {
    messageRef.current = message
  }, [message])

  useEffect(() => {
    return () => {
      if (typeof window === 'undefined') return
      if (copyResetTimerRef.current !== null) {
        window.clearTimeout(copyResetTimerRef.current)
        copyResetTimerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    if (!activeSpace?.id) return
    aiHistoryBootstrapRef.current = false
    aiHistoryLoadLockRef.current = false
    aiHistoryScrollSnapshotRef.current = null
    aiShouldRestoreScrollRef.current = false
    guideShouldRestoreScrollRef.current = false
    resetAiSession()
    resetGuideSession()
    setAiInputValue('')
    setGuideInputValue('')
    setCopiedMessageId(null)
    setCopyNoticeVisible(false)
    setShowScrollToBottomBtn(false)
    setActiveAssistantView('ai')
  }, [activeSpace?.id, resetAiSession, resetGuideSession])

  useEffect(() => {
    if (!activeSpace?.id) return
    if (aiHistoryBootstrapRef.current) return
    aiHistoryBootstrapRef.current = true
    void bootstrapAiLatestConversation()
  }, [activeSpace?.id, bootstrapAiLatestConversation])

  const syncScrollToBottomButtonVisibility = useCallback(() => {
    const container = isGuideView
      ? guideMessageContainerRef.current
      : aiMessageContainerRef.current
    if (!container) {
      setShowScrollToBottomBtn(false)
      return
    }
    const distanceToBottom =
      container.scrollHeight - container.clientHeight - container.scrollTop
    setShowScrollToBottomBtn(distanceToBottom > SCROLL_TO_BOTTOM_THRESHOLD)
  }, [isGuideView])

  useEffect(() => {
    const container = isGuideView
      ? guideMessageContainerRef.current
      : aiMessageContainerRef.current
    const shouldRestoreRef = isGuideView
      ? guideShouldRestoreScrollRef
      : aiShouldRestoreScrollRef
    if (!container) return
    if (open && shouldRestoreRef.current) return
    if (historyLoadingMore) return
    container.scrollTop = container.scrollHeight
    setShowScrollToBottomBtn(false)
  }, [historyLoadingMore, messages, inputLock.locked, stop.show, open, panelMounted, isGuideView])

  useEffect(() => {
    if (!open || !panelMounted) return
    const shouldRestoreRef = isGuideView
      ? guideShouldRestoreScrollRef
      : aiShouldRestoreScrollRef
    if (!shouldRestoreRef.current) return
    const targetScrollTop = isGuideView
      ? guideSavedScrollTopRef.current
      : aiSavedScrollTopRef.current
    window.requestAnimationFrame(() => {
      const container = isGuideView
        ? guideMessageContainerRef.current
        : aiMessageContainerRef.current
      if (!container) return
      container.scrollTop = Math.max(0, targetScrollTop)
      shouldRestoreRef.current = false
      syncScrollToBottomButtonVisibility()
    })
  }, [open, panelMounted, isGuideView, syncScrollToBottomButtonVisibility])

  const syncInputHeight = useCallback(() => {
    const textarea = isGuideView
      ? guideInputTextareaRef.current
      : aiInputTextareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    const style = window.getComputedStyle(textarea)
    const parsedLineHeight = Number.parseFloat(style.lineHeight)
    const parsedFontSize = Number.parseFloat(style.fontSize)
    const lineHeight = Number.isFinite(parsedLineHeight)
      ? parsedLineHeight
      : Number.isFinite(parsedFontSize)
        ? parsedFontSize * 1.5
        : 24
    const maxHeight = lineHeight * INPUT_MAX_ROWS
    const nextHeight = Math.min(textarea.scrollHeight, maxHeight)
    textarea.style.height = `${Math.max(nextHeight, lineHeight)}px`
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
  }, [isGuideView])

  useEffect(() => {
    syncInputHeight()
  }, [inputValue, open, syncInputHeight])

  const displayQuestions = useMemo(() => presetQuestions.slice(0, 6), [presetQuestions])
  const hasConversationStarted = messages.length > 0
  const hasUserMessage = useMemo(
    () => messages.some((item) => item.role === 'user' && Boolean((item.text || '').trim())),
    [messages]
  )
  const hasCompletedAssistantReply = useMemo(
    () => messages.some((item) => item.role === 'assistant' && item.end === true),
    [messages]
  )
  const showStartNewSessionBtn =
    !inputLock.locked &&
    ((sessionMode === 'history' && hasConversationStarted) ||
      (hasUserMessage && hasCompletedAssistantReply))
  const showFreshGuide = !historyLoading && sessionMode === 'fresh'
  const showAllHistoryLoaded = useMemo(
    () =>
      sessionMode === 'history' &&
      hasConversationStarted &&
      !historyLoading &&
      !historyLoadingMore &&
      !historyHasMore,
    [sessionMode, hasConversationStarted, historyLoading, historyLoadingMore, historyHasMore]
  )
  const latestUserQuestion = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const item = messages[index]
      if (item.role === 'user') {
        const text = item.text.trim()
        if (text) return text
      }
    }
    return ''
  }, [messages])
  const showThinkingStatus =
    inputLock.locked &&
    !inputLock.reason &&
    !hasVisibleNonHiddenTextInCurrentRun

  const handleCopyMessage = useCallback(async (itemId: string, text: string) => {
    const targetText = text.trim()
    if (!targetText) return

    const copied = await copyText(targetText)
    if (!copied) {
      messageRef.current({
        variant: 'warning',
        description: '复制失败，请重试',
      })
      return
    }

    setCopiedMessageId(itemId)
    setCopyNoticeVisible(true)

    if (typeof window === 'undefined') return
    if (copyResetTimerRef.current !== null) {
      window.clearTimeout(copyResetTimerRef.current)
    }
    copyResetTimerRef.current = window.setTimeout(() => {
      setCopiedMessageId((current) => (current === itemId ? null : current))
      setCopyNoticeVisible(false)
      copyResetTimerRef.current = null
    }, 2000)
  }, [])

  const handleSend = useCallback(async () => {
    const content = inputValue.trim()
    if (!content || inputLock.locked) return
    if (isGuideView) {
      setGuideInputValue('')
    } else {
      setAiInputValue('')
    }
    await sendMessage(content)
  }, [inputValue, isGuideView, sendMessage])

  const handleOpenGuideAssistant = useCallback(() => {
    const aiContainer = aiMessageContainerRef.current
    if (aiContainer) {
      aiSavedScrollTopRef.current = aiContainer.scrollTop
    }
    aiShouldRestoreScrollRef.current = true
    aiHistoryLoadLockRef.current = false
    aiHistoryScrollSnapshotRef.current = null
    guideShouldRestoreScrollRef.current = false

    setCopiedMessageId(null)
    setCopyNoticeVisible(false)
    setShowScrollToBottomBtn(false)
    setActiveAssistantView('guide')
    resetGuideSession()
    setGuideInputValue('')
  }, [resetGuideSession])

  const handleBackToAi = useCallback(() => {
    const guideContainer = guideMessageContainerRef.current
    if (guideContainer) {
      guideSavedScrollTopRef.current = guideContainer.scrollTop
    }
    aiShouldRestoreScrollRef.current = true
    setCopiedMessageId(null)
    setCopyNoticeVisible(false)
    setShowScrollToBottomBtn(false)
    setActiveAssistantView('ai')
  }, [])

  const handleQuestionClick = useCallback(
    async (question: string, action?: QuickAction['action']) => {
      if (action === 'openQuickCreateAssistant') {
        closePanel()
        await navigate({
          to: '/space/build',
          search: { actionType: 'create', createMethod: 'quick' },
        })
        return
      }
      if (action === 'openGuideAssistant') {
        handleOpenGuideAssistant()
        return
      }
      await sendMessage(question)
    },
    [closePanel, handleOpenGuideAssistant, navigate, sendMessage]
  )

  const handleRegenerate = useCallback(async () => {
    if (inputLock.locked) return
    if (hasConversationStarted) {
      if (!latestUserQuestion) return
      await sendMessage(latestUserQuestion)
      return
    }
    await refreshPresetQuestions(false)
  }, [
    hasConversationStarted,
    inputLock.locked,
    latestUserQuestion,
    refreshPresetQuestions,
    sendMessage,
  ])

  const handleInputEnter = useCallback(
    async (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault()
        await handleSend()
      }
    },
    [handleSend]
  )

  const handleStartNewSession = useCallback(() => {
    if (isGuideView) {
      guideShouldRestoreScrollRef.current = false
      resetGuideSession()
      setGuideInputValue('')
    } else {
      aiHistoryLoadLockRef.current = false
      aiHistoryScrollSnapshotRef.current = null
      aiShouldRestoreScrollRef.current = false
      resetAiSession()
      setAiInputValue('')
    }
    setShowScrollToBottomBtn(false)
  }, [isGuideView, resetAiSession, resetGuideSession])

  const handleScrollToBottom = useCallback(() => {
    const container = isGuideView
      ? guideMessageContainerRef.current
      : aiMessageContainerRef.current
    if (!container) return
    container.scrollTo({ top: container.scrollHeight })
    setShowScrollToBottomBtn(false)
  }, [isGuideView])

  const handleLoadMoreHistory = useCallback(async () => {
    if (isGuideView) return
    if (aiHistoryLoadLockRef.current) return
    const container = aiMessageContainerRef.current
    if (!container) return

    // 分页加载前先记录滚动快照，加载后恢复视口相对位置，避免“跳屏”。
    aiHistoryLoadLockRef.current = true
    aiHistoryScrollSnapshotRef.current = {
      scrollTop: container.scrollTop,
      scrollHeight: container.scrollHeight,
    }

    const loaded = await loadAiMoreHistory()
    if (!loaded) {
      aiHistoryLoadLockRef.current = false
      aiHistoryScrollSnapshotRef.current = null
      return
    }

    window.requestAnimationFrame(() => {
      const node = aiMessageContainerRef.current
      const snapshot = aiHistoryScrollSnapshotRef.current
      aiHistoryLoadLockRef.current = false
      aiHistoryScrollSnapshotRef.current = null
      if (!node || !snapshot) return
      const delta = node.scrollHeight - snapshot.scrollHeight
      node.scrollTop = snapshot.scrollTop + Math.max(0, delta)
      syncScrollToBottomButtonVisibility()
    })
  }, [isGuideView, loadAiMoreHistory, syncScrollToBottomButtonVisibility])

  const handleMessageContainerScroll = useCallback(() => {
    const container = isGuideView
      ? guideMessageContainerRef.current
      : aiMessageContainerRef.current
    if (!container) return
    syncScrollToBottomButtonVisibility()

    if (isGuideView) return
    if (aiHistoryLoadLockRef.current) return
    if (!aiHistoryHasMore || aiHistoryLoading || aiHistoryLoadingMore) return
    if (aiSessionMode !== 'history') return
    if (container.scrollTop > 56) return
    void handleLoadMoreHistory()
  }, [
    isGuideView,
    aiHistoryHasMore,
    aiHistoryLoading,
    aiHistoryLoadingMore,
    aiSessionMode,
    handleLoadMoreHistory,
    syncScrollToBottomButtonVisibility,
  ])

  const sendDisabled = inputLock.locked || !inputValue.trim()
  const regenerateDisabled =
    inputLock.locked || (hasConversationStarted ? !latestUserQuestion : presetLoading)

  return (
    <>
      <GlobalAssistantLauncher
        launcherRef={launcherRef}
        launcherSize={launcherSize}
        launcherPos={launcherPos}
        launcherCursor={launcherCursor}
        dockSide={dockSide}
        isDragging={isDragging}
        onHoveringChange={setHovering}
        onPointerDown={handleLauncherPointerDown}
        onPointerMove={handleLauncherPointerMove}
        onPointerUp={handleLauncherPointerUp}
        onPointerCancel={handleLauncherPointerCancel}
        onClick={handleLauncherClick}
      />

      <GlobalAssistantPanel
        panelMounted={panelMounted}
        panelVisible={panelVisible}
        panelStyle={panelStyle}
        assistantName={assistantName}
        assistantSubtitle={isGuideView ? '每一个疑问，都有智慧回应' : '全局对话助手'}
        showAiLogo={!isGuideView}
        onBack={isGuideView ? handleBackToAi : undefined}
        onClose={closePanel}
      >
        <div className='flex min-h-0 flex-1 flex-col overflow-hidden bg-[linear-gradient(180deg,#f8fbff_0%,#f6f7fb_40%,#f4f6fa_100%)]'>
          <GlobalAssistantMessageList
            messageContainerRef={messageContainerRef}
            messages={messages}
            historyLoading={historyLoading}
            historyLoadingMore={historyLoadingMore}
            showAllHistoryLoaded={showAllHistoryLoaded}
            historyTimeLabel={historyTimeLabel}
            showFreshGuide={showFreshGuide}
            showQuickActions={!isGuideView}
            presetLoading={presetLoading}
            displayQuestions={displayQuestions}
            guideWord={guideWord}
            quickActions={QUICK_ACTIONS}
            runLogCategories={RUN_LOG_CATEGORIES}
            copiedMessageId={copiedMessageId}
            showThinkingStatus={showThinkingStatus}
            onScroll={handleMessageContainerScroll}
            onCopyMessage={(itemId, text) => {
              void handleCopyMessage(itemId, text)
            }}
            onQuestionClick={(question, action) => {
              void handleQuestionClick(question, action)
            }}
          />

          <GlobalAssistantComposer
            inputTextareaRef={inputTextareaRef}
            inputValue={inputValue}
            // inputLocked={inputLock.locked}
            placeholder={placeholder}
            copyNoticeVisible={copyNoticeVisible}
            showScrollToBottomBtn={showScrollToBottomBtn}
            showStartNewSessionBtn={showStartNewSessionBtn}
            regenerateDisabled={regenerateDisabled}
            sendDisabled={sendDisabled}
            stop={stop}
            hasConversationStarted={hasConversationStarted}
            presetLoading={presetLoading}
            onInputChange={(value) => {
              if (isGuideView) {
                setGuideInputValue(value)
              } else {
                setAiInputValue(value)
              }
            }}
            onInputEnter={(event) => {
              void handleInputEnter(event)
            }}
            onScrollToBottom={handleScrollToBottom}
            onStartNewSession={handleStartNewSession}
            onRegenerate={() => {
              void handleRegenerate()
            }}
            onStopRun={stopRun}
            onSend={() => {
              void handleSend()
            }}
          />
        </div>
      </GlobalAssistantPanel>
    </>
  )
}
