import * as React from 'react'
import { Button } from '@gce/ui'
import { ArrowDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useChatScroll } from '../../hooks/use-chat-scroll'
import { ChatHeader } from './chat-header'
import { ChatComposer } from './composer'
import { ChatHistoryPanel } from './history-panel'
import { ChatMessageList } from './message-list'
import { ChatModeSwitcher } from './mode-switcher'
import type {
  ChatPlaygroundProps,
  ChatPlaygroundMode,
  ChatPlaygroundHistoryItem,
  ChatPlaygroundMessageAction,
  ChatPlaygroundMessage,
  ChatPlaygroundComposerAction,
  ChatPlaygroundClassNames,
  ChatPlaygroundLayout,
} from './types'

export type {
  ChatPlaygroundProps,
  ChatPlaygroundMode,
  ChatPlaygroundHistoryItem,
  ChatPlaygroundMessageAction,
  ChatPlaygroundMessage,
  ChatPlaygroundComposerAction,
  ChatPlaygroundClassNames,
  ChatPlaygroundLayout,
}

export function ChatPlayground({
  title,
  modes,
  historyTitle,
  createConversationLabel,
  historyItems,
  onCreateConversation,
  headerLabel,
  modelName,
  modelIcon,
  modelControl,
  onModelClick,
  headerTrailing,
  status,
  messages,
  hasMoreMessages = false,
  loadingMoreMessages = false,
  onLoadMoreMessages,
  floatingAction,
  prompt,
  onPromptChange,
  onPromptKeyDown,
  onSend,
  promptPlaceholder,
  composerHint,
  composerActions = [],
  attachmentLabel,
  onAttachmentClick,
  submitDisabled = false,
  sessionSwitching = false,
  modelSwitching = false,
  paramUpdating = false,
  renderMode,
  renderHistoryItem,
  renderMessage,
  messageRenderers,
  emptyState,
  contentBeforeMessages,
  contentAfterMessages,
  composerLeading,
  composerTrailing,
  composerSendAction,
  composerFooterStart,
  composerFooterEnd,
  className,
  classNames,
  layout,
}: ChatPlaygroundProps) {
  const { t } = useTranslation()
  const resolvedHistoryTitle =
    historyTitle ?? t('page.modelExperience.history.title')
  const resolvedCreateConversationLabel =
    createConversationLabel ?? t('page.modelExperience.history.newConversation')
  const resolvedHeaderLabel =
    headerLabel ?? t('page.modelExperience.header.experienceModel')
  const resolvedPromptPlaceholder =
    promptPlaceholder ??
    t('page.modelExperience.composer.defaultPromptPlaceholder')
  const resolvedAttachmentLabel =
    attachmentLabel ?? t('page.modelExperience.attachment.label')

  const lastMessage = messages.at(-1)
  const streamingKey = React.useMemo(() => {
    return messages
      .filter((message) => message.loading)
      .map(
        (message) =>
          `${message.id}:${typeof message.content === 'string' ? message.content.length : 0}`
      )
      .join('|')
  }, [messages])
  const hasLoadingMessage = React.useMemo(
    () => messages.some((message) => Boolean(message.loading)),
    [messages]
  )

  const { viewportRef, showScrollButton, followBottom } = useChatScroll(
    [messages.length, lastMessage?.id, lastMessage?.loading, streamingKey],
    24,
    { forceFollowBottom: hasLoadingMessage }
  )

  const handleSend = React.useCallback(() => {
    onSend?.()
    requestAnimationFrame(() => followBottom('auto'))
  }, [followBottom, onSend])

  const handleKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      onPromptKeyDown?.(event)
      if (event.defaultPrevented) return
      if (event.key !== 'Enter' || event.shiftKey) return
      event.preventDefault()
      if (submitDisabled || sessionSwitching || modelSwitching) return
      handleSend()
    },
    [
      handleSend,
      modelSwitching,
      onPromptKeyDown,
      sessionSwitching,
      submitDisabled,
    ]
  )

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col gap-4',
        classNames?.root,
        className
      )}
    >
      <div className='text-text-primary text-[14px] font-medium'>{title}</div>
      {modes && modes.length > 0 ? (
        <ChatModeSwitcher modes={modes} renderMode={renderMode} />
      ) : null}
      <div
        className={cn(
          'border-b1 bg-background dark:bg-layout flex min-h-0 flex-1 overflow-hidden rounded-[8px] border',
          classNames?.body
        )}
        style={{ minHeight: layout?.bodyMinHeight }}
      >
        <ChatHistoryPanel
          title={resolvedHistoryTitle}
          createConversationLabel={resolvedCreateConversationLabel}
          historyItems={historyItems}
          onCreateConversation={onCreateConversation}
          renderHistoryItem={renderHistoryItem}
          width={layout?.historyWidth ?? 172}
          className={classNames?.history}
        />
        <section
          className={cn('flex min-w-0 flex-1 flex-col', classNames?.content)}
        >
          <ChatHeader
            headerLabel={resolvedHeaderLabel}
            modelName={modelName}
            modelIcon={modelIcon}
            modelControl={modelControl}
            onModelClick={onModelClick}
            trailing={headerTrailing}
            height={layout?.headerHeight ?? 48}
            className={classNames?.header}
          />
          {status ? <div className='px-3 pt-3'>{status}</div> : null}
          {contentBeforeMessages}
          {messages.length === 0 && emptyState && !sessionSwitching ? (
            <div className='min-h-0 flex-1 px-3 py-4'>{emptyState}</div>
          ) : (
            <ChatMessageList
              messages={messages}
              renderMessage={renderMessage}
              messageRenderers={messageRenderers}
              viewportRef={viewportRef}
              hasMoreMessages={hasMoreMessages}
              loadingMoreMessages={loadingMoreMessages}
              onLoadMore={onLoadMoreMessages}
              gap={layout?.messageGap}
              sessionSwitching={sessionSwitching}
              modelSwitching={modelSwitching}
              className={cn(
                'agent-chat-scroll-area',
                classNames?.messagesViewport,
                classNames?.messagesInner
              )}
            />
          )}
          {contentAfterMessages}
          {floatingAction || showScrollButton ? (
            <div
              className={cn(
                'pointer-events-none relative z-20 -mt-12 mb-4 flex justify-end px-5',
                classNames?.floatingActionContainer
              )}
            >
              <div className='pointer-events-auto flex items-center gap-2'>
                {showScrollButton ? (
                  <Button
                    type='button'
                    variant='outline'
                    size='icon-sm'
                    onClick={() => followBottom('smooth')}
                    className='text-text-regular bg-background dark:bg-layout flex size-8 items-center justify-center rounded-full border-none shadow-[0_4px_16px_rgba(0,0,0,0.10)] transition-colors hover:text-[#165dff] dark:shadow-none'
                  >
                    <ArrowDown className='size-4' />
                  </Button>
                ) : null}
                {floatingAction}
              </div>
            </div>
          ) : null}
          <ChatComposer
            prompt={prompt}
            onPromptChange={onPromptChange}
            onPromptKeyDown={handleKeyDown}
            onSend={handleSend}
            promptPlaceholder={resolvedPromptPlaceholder}
            composerHint={composerHint}
            composerActions={composerActions}
            attachmentLabel={resolvedAttachmentLabel}
            onAttachmentClick={onAttachmentClick}
            submitDisabled={submitDisabled}
            composerDisabled={sessionSwitching || modelSwitching}
            paramUpdating={paramUpdating}
            composerLeading={composerLeading}
            composerTrailing={composerTrailing}
            composerSendAction={composerSendAction}
            composerFooterStart={composerFooterStart}
            composerFooterEnd={composerFooterEnd}
            minHeight={layout?.composerMinHeight ?? 56}
            classNames={{
              wrapper: classNames?.composerWrapper,
              card: classNames?.composerCard,
              textarea: classNames?.composerTextarea,
              footer: classNames?.composerFooter,
            }}
          />
        </section>
      </div>
    </div>
  )
}
