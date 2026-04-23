import MessageMarkDown from '@/features/space/build/flow/FlowChat/MessageMarkDown'
import { TypingAnimation } from '@gce/ui'

type MessageContentProps = {
  role: 'user' | 'assistant' | 'system'
  text: string
  category?: string
  onTypingComplete?: () => void
}

export default function MessageContent({
  role,
  text,
  category,
  onTypingComplete,
}: MessageContentProps) {
  if (!text) return null
  const shouldUseTypingAnimation =
    role === 'system' && (category === 'guide' || category === 'guide_word')

  if (shouldUseTypingAnimation) {
    return (
      <TypingAnimation
        as="div"
        typeSpeed={30}
        startOnView={false}
        showCursor
        blinkCursor
        onTypingComplete={onTypingComplete}
        className="whitespace-pre-wrap leading-[1.7] tracking-normal"
      >
        {'👋 ' + text}
      </TypingAnimation>
    )
  }

  if (role === 'user' || role === 'system') {
    return <div className="whitespace-pre-wrap">{text}</div>
  }
  return (
    <div className="prose prose-sm max-w-none text-inherit text-[13px] leading-[1.7] prose-p:my-2 prose-li:my-1 prose-strong:text-inherit prose-headings:mb-2 prose-headings:mt-4 prose-a:text-[#1F6CFF] dark:prose-invert dark:prose-a:text-[#93C5FD] dark:prose-strong:text-white [&_.bs-mkdown]:!text-[13px] [&_.bs-mkdown]:!leading-[1.7] dark:[&_.bs-mkdown]:text-white">
      <MessageMarkDown message={text} />
    </div>
  )
}
