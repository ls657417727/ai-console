import type { StandardMessage } from '../types'
import { ChatChartCard } from '@/components/chat-chart'
import MessageBubble from './MessageBubble'
import MessageChoose from './MessageChoose'
import MessageContent from './MessageContent'
import MessageMeta from './MessageMeta'
import FileList from './FileList'
import MessageThinking from './MessageThinking'

type MessageItemProps = {
  message: StandardMessage
  onTypingComplete?: () => void
}

export default function MessageItem({ message, onTypingComplete }: MessageItemProps) {
  if (message.category === 'separator') {
    return (
      <div className='flex justify-center'>
        <div className="my-3 flex items-center gap-3 w-full max-w-80 text-[12px] text-[#8B95A6] dark:text-white/45">
          <span className="h-0 flex-1 border-t border-dashed border-black/10 dark:border-white/15" />
          <span className="whitespace-nowrap">{message.text}</span>
          <span className="h-0 flex-1 border-t border-dashed border-black/10 dark:border-white/15" />
        </div>
      </div>

    )
  }
  if (message.category === 'thinking') {
    return (
      <div className="flex justify-start">
        <div className="max-w-[78%]">
          <MessageThinking text={message.text} />
        </div>
      </div>
    )
  }
  if (message.category === 'output_with_choose_msg' || message.category === 'output_with_input_msg') {
    return (
      <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
        <div className="max-w-[78%]">
          <MessageChoose
            message={message}
            type={message.category === 'output_with_input_msg' ? 'input' : 'choose'}
          />
        </div>
      </div>
    )
  }
  const hasMeta = message.role !== 'user' && (
    Boolean(message.thought) ||
    Boolean(message.reasoning) ||
    (message.searchResults?.length ?? 0) > 0
  )
  const hasChart = Boolean(message.chart)
  const hasFiles = message.files.length > 0
  const shouldHideMessageBubble = message.role !== 'user' && !message.text && !hasChart && !hasFiles && hasMeta

  return (
    <div className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
      <div className="max-w-[78%]">
        {hasMeta && (
          <MessageMeta
            thought={message.thought}
            reasoning={message.reasoning}
            searchResults={message.searchResults}
            metaOrder={message.metaOrder}
            isEnd={message.isEnd}
          />
        )}
        {!shouldHideMessageBubble && (
          <MessageBubble role={message.role} category={message.category}>
            <MessageContent
              role={message.role}
              text={message.text}
              category={message.category}
              onTypingComplete={onTypingComplete}
            />
            {hasChart && <ChatChartCard chart={message.chart} />}
            {hasFiles && <FileList files={message.files} />}
          </MessageBubble>
        )}
      </div>
    </div>
  )
}
