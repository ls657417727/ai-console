import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Bot } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import logoImg from '@/assets/imgs/logo.png'
import recommendPng from '@/assets/imgs/recommend.png'
import { cn, getImageUrlById } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import Loading from '@/components/common/loading'
import ScrollToBottomButton from '@/components/common/scroll-to-bottom-button'
import ChatInputPanel, {
  type OperateItemType,
} from '@/components/conversation/chat-input-panel'
import MessageRow from '@/components/conversation/message-row'
import SmartQaHeader from '@/components/conversation/smart-qa-header'
import type {
  WorkspaceAssistantModel,
  WorkspaceAttachmentDraft,
  WorkspaceChatMode,
  WorkspaceConversation,
  WorkspaceMessage,
} from '../types'
import ChatModeSwitch from './modules/chat-mode-switch'
import AiDataPanel from './modules/ai-data-panel'
import WorkspaceBgTopPng from '@/assets/imgs/workspace_bg-top.png'
type WorkspaceChatViewProps = {
  models: WorkspaceAssistantModel[]
  chatMode: WorkspaceChatMode
  isMultiModelDisabled: boolean
  messages: WorkspaceMessage[]
  activeConversationId: string | null
  activeConversation: WorkspaceConversation | null
  selectedModelId: number | null
  inputValue: string
  attachmentDrafts: WorkspaceAttachmentDraft[]
  searchEnabled: boolean
  knowledgeEnabled: boolean
  deepThinkingEnabled: boolean
  initialLoading: boolean
  historyLoading: boolean
  historyLoadingMore: boolean
  historyHasMore: boolean
  sending: boolean
  uploadingAttachments: boolean
  canSend: boolean
  setInputValue: (value: string) => void
  setChatMode: (mode: WorkspaceChatMode) => void
  setSelectedModelId: (value: number | null) => void
  setSearchEnabled: (value: boolean) => void
  setKnowledgeEnabled: (value: boolean) => void
  setDeepThinkingEnabled: (value: boolean) => void
  newConversation: () => void
  loadOlderHistory: () => Promise<WorkspaceMessage[]>
  addAttachmentFiles: (files: File[] | FileList) => void
  removeAttachmentDraft: (id: string) => void
  retryAttachmentDraft: (id: string) => void
  clearAttachmentDrafts: () => void
  sendMessage: () => void
  sendMessageWithText: (text: string) => void
  regenerateMessage: (messageId: string) => void
  editUserMessage: (messageId: string) => void
  stopGenerating: () => void
  chatInputInteractionConfig?: Array<OperateItemType | 'voice_input'>
}

// WorkspaceChatView: 负责渲染 Workspace Chat View 相关界面与交互。
export default function WorkspaceChatView(props: WorkspaceChatViewProps) {
  const { t } = useTranslation()
  const { aiPortalConfig } = useAuth()
  const {
    models,
    chatMode,
    isMultiModelDisabled,
    messages,
    activeConversationId,
    activeConversation,
    selectedModelId,
    inputValue,
    attachmentDrafts,
    searchEnabled,
    knowledgeEnabled,
    deepThinkingEnabled,
    initialLoading,
    historyLoading,
    historyLoadingMore,
    historyHasMore,
    sending,
    uploadingAttachments,
    canSend,
    setInputValue,
    setChatMode,
    setSelectedModelId,
    setSearchEnabled,
    setKnowledgeEnabled,
    setDeepThinkingEnabled,
    loadOlderHistory,
    addAttachmentFiles,
    removeAttachmentDraft,
    retryAttachmentDraft,
    clearAttachmentDrafts,
    sendMessage,
    sendMessageWithText,
    regenerateMessage,
    editUserMessage,
    stopGenerating,
    chatInputInteractionConfig,
  } = props
  const [logoUrl, setLogoUrl] = useState('')
  const [showScrollToBottom, setShowScrollToBottom] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const logoLoadRequestIdRef = useRef(0)
  const workspaceContainerRef = useRef<HTMLDivElement | null>(null)
  const messageContainerRef = useRef<HTMLDivElement | null>(null)
  const autoScrollToBottomRef = useRef(true)
  const prevSendingRef = useRef(false)
  const lastScrollTopRef = useRef(0)
  const pendingHistoryScrollRestoreRef = useRef<{
    scrollHeight: number
    scrollTop: number
  } | null>(null)
  const disableCapabilitySwitch = sending
  const isFreshConversationView =
    !activeConversationId && !historyLoading && messages.length === 0
  const recommendedQuestions = useMemo(() => {
    const list: any[] = Array.isArray(aiPortalConfig?.recommendedQuestions)
      ? aiPortalConfig.recommendedQuestions
      : []

    return list
      .filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim())
      .filter((item) => Boolean(item))
      .filter((item, index, array) => array.indexOf(item) === index)
      .slice(0, 3)
  }, [aiPortalConfig?.recommendedQuestions])
  const normalizedInteractionConfig = useMemo<
    OperateItemType[] | undefined
  >(() => {
    if (!chatInputInteractionConfig) return undefined
    return chatInputInteractionConfig
      .map((item) => (item === 'voice_input' ? 'voiceInput' : item))
      .filter(
        (item): item is OperateItemType =>
          item === 'model' ||
          item === 'deepThinking' ||
          item === 'webSearch' ||
          item === 'fileUpload' ||
          item === 'multiTurn' ||
          item === 'voiceInput'
      )
  }, [chatInputInteractionConfig])

  useEffect(() => {
    const iconId = aiPortalConfig?.avatar?.trim()
    if (!iconId) {
      setLogoUrl('')
      return
    }

    const requestId = ++logoLoadRequestIdRef.current
    void getImageUrlById(iconId).then((resolvedUrl) => {
      if (requestId !== logoLoadRequestIdRef.current) return
      setLogoUrl(resolvedUrl || logoImg)
    })
  }, [aiPortalConfig?.avatar])

  // handlePickRecommendedQuestion: 处理 handle Pick Recommended Question 对应的事件流程。
  const handlePickRecommendedQuestion = (question: string) => {
    if (!selectedModelId || sending || historyLoading) {
      setInputValue(question)
      return
    }
    sendMessageWithText(question)
  }

  // isNearBottom: 判断 is Near Bottom 条件是否成立。
  const isNearBottom = (container: HTMLDivElement, threshold = 48) =>
    container.scrollHeight - container.clientHeight - container.scrollTop <=
    threshold

  // resetAutoScroll: 处理 reset Auto Scroll 相关业务逻辑。
  const resetAutoScroll = () => {
    autoScrollToBottomRef.current = true
  }

  // updateScrollToBottomVisibility: 根据当前滚动位置更新“滚到底部”按钮显示状态。
  const updateScrollToBottomVisibility = useCallback(
    (container?: HTMLDivElement | null) => {
      const target = container ?? messageContainerRef.current
      if (!target) {
        setShowScrollToBottom(false)
        return
      }
      setShowScrollToBottom(!isNearBottom(target))
    },
    []
  )

  // scrollToBottom: 将消息列表滚动到底部，可用于自动滚动或用户主动点击按钮。
  const scrollToBottom = useCallback(
    (behavior: ScrollBehavior = 'auto') => {
      const container = messageContainerRef.current
      if (!container) return

      if (typeof container.scrollTo === 'function') {
        container.scrollTo({ top: container.scrollHeight, behavior })
      } else {
        container.scrollTop = container.scrollHeight
      }

      lastScrollTopRef.current = container.scrollTop
      requestAnimationFrame(() => {
        const latestContainer = messageContainerRef.current
        if (!latestContainer) return
        lastScrollTopRef.current = latestContainer.scrollTop
        updateScrollToBottomVisibility(latestContainer)
      })
    },
    [updateScrollToBottomVisibility]
  )

  // handleToggleFullscreen: 切换当前工作台聊天主容器的浏览器全屏状态。
  const handleToggleFullscreen = async () => {
    const container = workspaceContainerRef.current
    if (!container || typeof container.requestFullscreen !== 'function') return

    if (document.fullscreenElement) {
      await document.exitFullscreen()
      return
    }

    await container.requestFullscreen()
  }

  useEffect(() => {
    const container = messageContainerRef.current
    if (!container) return
    requestAnimationFrame(() => {
      const latestContainer = messageContainerRef.current
      if (!latestContainer) return
      if (autoScrollToBottomRef.current) {
        latestContainer.scrollTop = latestContainer.scrollHeight
        lastScrollTopRef.current = latestContainer.scrollTop
      }
      updateScrollToBottomVisibility(latestContainer)
    })
  }, [historyLoading, messages, sending, updateScrollToBottomVisibility])

  useLayoutEffect(() => {
    const container = messageContainerRef.current
    const pending = pendingHistoryScrollRestoreRef.current
    if (!container || !pending || historyLoadingMore) return

    // 历史消息 prepend 到顶部后，按高度差补偿 scrollTop，避免用户视口跳动。
    container.scrollTop =
      pending.scrollTop + (container.scrollHeight - pending.scrollHeight)
    lastScrollTopRef.current = container.scrollTop
    pendingHistoryScrollRestoreRef.current = null
    updateScrollToBottomVisibility(container)
  }, [historyLoadingMore, messages, updateScrollToBottomVisibility])

  useEffect(() => {
    const isSendStarted = sending && !prevSendingRef.current
    prevSendingRef.current = sending
    if (!isSendStarted) return

    const container = messageContainerRef.current
    if (!container) return

    resetAutoScroll()
    scrollToBottom()
  }, [scrollToBottom, sending])

  useEffect(() => {
    resetAutoScroll()
    pendingHistoryScrollRestoreRef.current = null
    const container = messageContainerRef.current
    if (!container) return
    scrollToBottom()
  }, [activeConversationId, scrollToBottom])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        document.fullscreenElement === workspaceContainerRef.current
      )
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  if (initialLoading) {
    return (
      <div className='flex h-full min-h-[560px] w-full items-center justify-center rounded-xl'>
        <div className='text-muted-foreground flex items-center gap-2 text-sm'>
          <Loading
            loading
            className='!backdrop-blur-0 !static !inset-auto !z-auto !bg-transparent'
          />
        </div>
      </div>
    )
  }

  return (
    <div
      ref={workspaceContainerRef}
      className={cn(
        'relative flex h-full z-1 min-h-[560px] overflow-hidden',
        isFullscreen && 'bg-background'
      )}
    >
      {isFreshConversationView &&
        <img className='fixed top-0 z--1 w right-0 w-full h-auto pointer-events-none' src={WorkspaceBgTopPng}></img>
      }
      <section className='relative flex min-h-0 min-w-0 flex-1 flex-col'>
        {!isFreshConversationView ? (
          <div className='shrink-0 px-4 pb-3 pt-6'>
            <SmartQaHeader
              title={activeConversation?.title}
              conversationId={activeConversationId}
              flowId={activeConversation?.flowId ?? null}
              flowLogo={activeConversation?.flowLogo ?? null}
              messages={messages}
              fullscreenConfig={{
                isFullscreen,
                onToggle: handleToggleFullscreen,
              }}
            />
          </div>
        ) : null}

        <div
          ref={messageContainerRef}
          onScroll={(event) => {
            const container = event.currentTarget
            const currentTop = container.scrollTop
            const upwardDelta = lastScrollTopRef.current - currentTop

            if (
              currentTop <= 80 &&
              historyHasMore &&
              !historyLoading &&
              !historyLoadingMore
            ) {
              pendingHistoryScrollRestoreRef.current = {
                scrollHeight: container.scrollHeight,
                scrollTop: currentTop,
              }
              void loadOlderHistory()
            }

            if (isNearBottom(container)) {
              resetAutoScroll()
            } else if (upwardDelta > 8) {
              autoScrollToBottomRef.current = false
            }

            lastScrollTopRef.current = currentTop
            updateScrollToBottomVisibility(container)
          }}
          className={cn(
            'min-h-0 flex-1 overflow-y-auto px-4',
            isFreshConversationView ? 'pb-4' : 'mb-4'
          )}
        >
          <div
            className={cn(
              'relative left-[6px] mx-auto w-full max-w-[900px]',
              historyLoading && 'flex h-full items-center justify-center'
            )}
          >
            {historyLoading ? (
              <div className='text-muted-foreground flex items-center text-sm'>
                <Loading
                  loading
                  className='!backdrop-blur-0 !static !inset-auto !z-auto !mr-2 !bg-transparent'
                />
              </div>
            ) : messages.length ? (
              <>
                {historyLoadingMore ? (
                  <div className='text-muted-foreground mb-3 flex items-center justify-center text-xs'>
                    <Loading
                      loading
                      className='!backdrop-blur-0 !static !inset-auto !z-auto !mr-2 !bg-transparent'
                    />
                  </div>
                ) : null}
                {messages.map((item) => (
                  <MessageRow
                    key={item.id}
                    message={item}
                    onRegenerate={regenerateMessage}
                    onEditUserMessage={editUserMessage}
                    flowLogo={activeConversation?.flowLogo}
                  />
                ))}
              </>
            ) : !isFreshConversationView ? (
              <div className='text-muted-foreground flex min-h-52 flex-col items-center justify-center text-center text-sm'>
                <Bot className='text-primary/60 mb-2 size-8' />
                <p>
                  {activeConversation?.title ||
                    activeConversationId ||
                    t('page.workspace.empty.startNewChat')}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        {/* <ScrollToBottomButton
          visible={showScrollToBottom}
          ariaLabel={t('common.scrollToBottom')}
          onClick={() => {
            resetAutoScroll()
            scrollToBottom('smooth')
          }}
          className='right-4 bottom-28 md:right-8 md:bottom-32'
        /> */}

        <footer
          className={cn(
            'px-4 shadow-none',
            isFreshConversationView
              ? 'absolute inset-0 z-10 flex items-center justify-center'
              : 'shrink-0 pt-3 pb-4 shadow-none backdrop-blur relative'
          )}
        >
          <ScrollToBottomButton
            visible={showScrollToBottom}
            ariaLabel={t('common.scrollToBottom')}
            onClick={() => {
              resetAutoScroll()
              scrollToBottom('smooth')
            }}
            className='top-[-36px] left-1/2'
          />
          <div className='mx-auto flex w-full max-w-[900px] flex-col gap-6'>
            {isFreshConversationView ? (
              <div className='flex flex-col items-center'>
                <img
                  src={logoUrl}
                  alt=''
                  className='mb-6 w-[106px] object-cover'
                />
                <ChatModeSwitch
                  chatMode={chatMode}
                  isMultiModelDisabled={isMultiModelDisabled}
                  setChatMode={setChatMode}
                />
              </div>
            ) : null}

            <ChatInputPanel
              models={models}
              selectedModelId={selectedModelId}
              inputValue={inputValue}
              attachmentDrafts={attachmentDrafts}
              searchEnabled={searchEnabled}
              knowledgeEnabled={knowledgeEnabled}
              deepThinkingEnabled={deepThinkingEnabled}
              sending={sending}
              uploadingAttachments={uploadingAttachments}
              canSend={canSend}
              disableCapabilitySwitch={disableCapabilitySwitch}
              setInputValue={setInputValue}
              setSelectedModelId={setSelectedModelId}
              setSearchEnabled={setSearchEnabled}
              setKnowledgeEnabled={setKnowledgeEnabled}
              setDeepThinkingEnabled={setDeepThinkingEnabled}
              addAttachmentFiles={addAttachmentFiles}
              removeAttachmentDraft={removeAttachmentDraft}
              retryAttachmentDraft={retryAttachmentDraft}
              clearAttachmentDrafts={clearAttachmentDrafts}
              sendMessage={sendMessage}
              stopGenerating={stopGenerating}
              interactionConfig={normalizedInteractionConfig}
            />
            {isFreshConversationView ? (
              <AiDataPanel></AiDataPanel>
            ) : null}
            {recommendedQuestions.length > 0 && isFreshConversationView ? (
              <div className='w-full'>
                <div className='mb-2 text-sm font-[500]'>
                  {t('page.workspace.tryRecommend')}
                </div>
                <div className='flex max-w-[420px] flex-col gap-2'>
                  {recommendedQuestions.map((question, index) => (
                    <button
                      key={`${question}-${index}`}
                      type='button'
                      className='group border-border/70 bg-card hover:border-primary/35 hover:bg-primary/[0.04] inline-flex w-fit max-w-full cursor-pointer items-center gap-2 rounded-lg border p-2 text-left transition'
                      onClick={() => {
                        handlePickRecommendedQuestion(question)
                      }}
                    >
                      <span className='text-muted-foreground inline-flex size-4 shrink-0 items-center justify-center'>
                        <img src={recommendPng} alt='' />
                      </span>
                      <span className='text-foreground/90 group-hover:text-foreground truncate text-sm'>
                        {question}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </footer>
      </section>
    </div>
  )
}
