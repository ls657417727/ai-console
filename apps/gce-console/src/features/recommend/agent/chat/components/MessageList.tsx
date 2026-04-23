import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollArea } from '@gce/ui'
import type { StandardMessage } from '../types'
import GuideQuestions from './GuideQuestions'
import MessageItem from './MessageItem'

type MessageListProps = {
  messages: StandardMessage[]
  header?: ReactNode
  emptyState?: ReactNode
  guideQuestions?: string[]
  guideDisabled?: boolean
  guideVisible?: boolean
  onGuideSelect?: (question: string) => void
}

export default function MessageList({
  messages,
  header,
  emptyState,
  guideQuestions = [],
  guideDisabled = false,
  guideVisible = true,
  onGuideSelect,
}: MessageListProps) {
  const { t } = useTranslation('flow')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [completedGuideTypingId, setCompletedGuideTypingId] = useState<string | null>(null)
  const shouldShowGuideQuestions = guideVisible && guideQuestions.length > 0 && typeof onGuideSelect === 'function'
  const lastGuideMessageIndex = messages.reduce((lastIndex, message, index) => (
    ['guide', 'guide_word'].includes(message.category) ? index : lastIndex
  ), -1)
  const lastGuideMessage = lastGuideMessageIndex >= 0 ? messages[lastGuideMessageIndex] : null
  const waitingGuideTypingMessageId = (
    lastGuideMessage
    && lastGuideMessage.role === 'system'
    && ['guide', 'guide_word'].includes(lastGuideMessage.category)
    && lastGuideMessage.text
  )
    ? lastGuideMessage.id
    : null
  const canShowGuideQuestions = (
    shouldShowGuideQuestions
    && (
      !waitingGuideTypingMessageId
      || completedGuideTypingId === waitingGuideTypingMessageId
    )
  )
  const handleGuideSelect = (question: string) => {
    onGuideSelect?.(question)
  }

  useEffect(() => {
    if (!waitingGuideTypingMessageId) {
      setCompletedGuideTypingId(null)
      return
    }
    setCompletedGuideTypingId((prev) => (
      prev === waitingGuideTypingMessageId ? prev : null
    ))
  }, [waitingGuideTypingMessageId])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const viewport = container.querySelector<HTMLElement>('[data-radix-scroll-area-viewport]')
    const target = viewport ?? container
    target.scrollTop = target.scrollHeight
  }, [messages])

  return (
    <ScrollArea
      ref={containerRef}
      type="always"
      className="gce-sidebar-scroll-area agent-chat-scroll-area flex flex-1 min-h-0"
    >
      <div className="flex min-h-full flex-col gap-4 px-6 pb-5">
        {header}
        {messages.length === 0 ? (
          emptyState ?? (
            <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground dark:text-white/60">
              {t('chat.noConversation')}
            </div>
          )
        ) : (
          messages.map((msg, index) => (
            <Fragment key={msg.id}>
              <MessageItem
                message={msg}
                onTypingComplete={
                  waitingGuideTypingMessageId && msg.id === waitingGuideTypingMessageId
                    ? () => setCompletedGuideTypingId(msg.id)
                    : undefined
                }
              />
              {canShowGuideQuestions && lastGuideMessageIndex === index && (
                <GuideQuestions
                  questions={guideQuestions}
                  disabled={guideDisabled}
                  onSelect={handleGuideSelect}
                />
              )}
            </Fragment>
          ))
        )}
        {canShowGuideQuestions && lastGuideMessageIndex === -1 && (
          <GuideQuestions
            questions={guideQuestions}
            disabled={guideDisabled}
            onSelect={handleGuideSelect}
          />
        )}
      </div>
    </ScrollArea>
  )
}
