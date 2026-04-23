import type { ReactNode } from 'react'

type MessageBubbleProps = {
  role: 'user' | 'assistant' | 'system'
  category?: string
  children: ReactNode
}

export default function MessageBubble({ role, category, children }: MessageBubbleProps) {
  if (role === 'system') {
    return (
      <div className="rounded-[8px] bg-[#f5f7fb]/70 dark:border-white/15 dark:bg-black px-4 py-2.5 text-[13px] text-text-primary dark:text-white/80">
        {children}
      </div>
    )
  }

  const isUser = role === 'user'
  return (
    <div
      className={`rounded-[8px] px-4 py-[10px]  ${isUser
        ? 'bg-[linear-gradient(135deg,#2F7BFF_0%,#1F5FFF_100%)] text-[13px] leading-[1.7] text-white'
        : 'text-[13px] leading-[1.7] text-[#1E2430] dark:text-white'
        }`}
      data-category={category}
    >
      {children}
    </div>
  )
}
