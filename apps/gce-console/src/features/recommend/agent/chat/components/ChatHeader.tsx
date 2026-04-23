import type { ReactNode } from 'react'

type ChatHeaderProps = {
  title: string
  logo?: ReactNode
  extra?: ReactNode
}

export default function ChatHeader({ title, logo, extra }: ChatHeaderProps) {
  return (
    <div className="flex items-center justify-between border-b border-black/5 bg-white/90 px-4 py-3 backdrop-blur dark:border-white/10 dark:bg-black/40">
      <div className="flex items-center gap-3">
        {logo}
        <div className="text-sm font-medium text-[#1F2532] dark:text-white">{title}</div>
      </div>
      {extra}
    </div>
  )
}
