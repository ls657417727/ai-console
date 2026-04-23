import type { ReactNode } from 'react'

type ChatLayoutProps = {
  children: ReactNode
  steps?: ReactNode
}

export default function ChatLayout({ children, steps }: ChatLayoutProps) {
  const hasSteps = Boolean(steps)
  return (
    <div className="h-full w-full min-h-0 overflow-hidden">
      <div
        className={
          hasSteps
            ? 'grid h-full min-h-0 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-[minmax(0,1fr)_320px]'
            : 'grid h-full min-h-0 grid-cols-1 gap-4 overflow-hidden'
        }
      >
        <div className="h-full min-h-0 overflow-hidden">{children}</div>
        {hasSteps && (
          <div className="hidden h-full min-h-0 overflow-hidden lg:block">
            {steps}
          </div>
        )}
      </div>
    </div>
  )
}
