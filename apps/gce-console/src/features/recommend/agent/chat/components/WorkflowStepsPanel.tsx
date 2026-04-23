import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { StepItem } from '../types'

type WorkflowStepsPanelProps = {
  steps: StepItem[]
}

const statusColor = (status: StepItem['status']) => {
  if (status === 'running') return 'bg-[#1F6CFF]'
  if (status === 'success') return 'bg-[#14B8A6]'
  if (status === 'error') return 'bg-[#F97316]'
  return 'bg-[#CBD5E1]'
}

export default function WorkflowStepsPanel({ steps }: WorkflowStepsPanelProps) {
  const { t } = useTranslation('flow')
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-full flex-col rounded-2xl ">
      <div className="flex items-center justify-between border-b border-black/5 px-4 py-3 dark:border-white/10">
        <div className="text-sm font-medium text-[#1F2532] dark:text-white">{t('chat.stepsTracking')}</div>
        <button
          type="button"
          className="text-xs text-[#6B7280] hover:text-[#1F6CFF] dark:text-white/60 dark:hover:text-white"
          onClick={() => setCollapsed((prev) => !prev)}
        >
          {collapsed ? t('chat.expand') : t('chat.collapse')}
        </button>
      </div>
      {!collapsed && (
        <div className="gce-sidebar-like-scrollbar flex-1 overflow-y-auto px-4 py-3">
          {steps.length === 0 ? (
            <div className="text-xs text-muted-foreground dark:text-white/50">{t('chat.noSteps')}</div>
          ) : (
            <div className="space-y-3">
              {steps.map((step) => (
                <div
                  key={step.id}
                  className="rounded-xl border border-black/5 bg-[#F8FAFF] px-3 py-2 text-xs dark:border-white/10 dark:bg-white/5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${statusColor(step.status)}`} />
                      <span className="font-medium text-[#1E2430] dark:text-white">{step.name}</span>
                    </div>
                    <span className="text-[11px] text-[#8C96A6] dark:text-white/50">{step.time}</span>
                  </div>
                  {step.detail && (
                    <div className="mt-2 rounded-sm bg-white/80 px-2 py-1 text-[11px] text-[#EF4444] dark:bg-black/40">
                      {step.detail}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
