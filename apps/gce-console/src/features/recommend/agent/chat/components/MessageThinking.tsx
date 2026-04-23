import MessageBubble from './MessageBubble'
import './message-thinking.css'

type MessageThinkingProps = {
  text: string
}

export default function MessageThinking({ text }: MessageThinkingProps) {
  const thinkingText = text.trim() || '思考中'

  return (
    <MessageBubble role="system" category="thinking">
      <div className="recommend-agent-thinking text-[#434553] dark:text-white/80" aria-live="polite">
        <span className="recommend-agent-thinking-wave" data-wave-text={thinkingText}>
          {thinkingText}
        </span>
        <span className="recommend-agent-thinking-dots" aria-hidden="true">
          <span className="recommend-agent-thinking-dot">.</span>
          <span className="recommend-agent-thinking-dot">.</span>
          <span className="recommend-agent-thinking-dot">.</span>
        </span>
      </div>
    </MessageBubble>
  )
}
