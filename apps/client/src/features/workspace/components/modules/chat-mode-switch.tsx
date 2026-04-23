import { Tooltip, TooltipContent, TooltipTrigger } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import SvgIcon from '@/components/common/svg-icon'
import { cn } from '@/lib/utils'
import type { WorkspaceChatMode } from '../../types'

type ChatModeSwitchProps = {
  chatMode: WorkspaceChatMode
  isMultiModelDisabled: boolean
  setChatMode: (mode: WorkspaceChatMode) => void
}

const CHAT_MODE_OPTIONS: {
  value: WorkspaceChatMode
  labelKey: string
}[] = [
  { value: 'daily', labelKey: 'page.workspace.chatMode.daily' },
  { value: 'complex', labelKey: 'page.workspace.chatMode.complex' },
  { value: 'multi', labelKey: 'page.workspace.chatMode.multi' },
]

// ChatModeSwitch: 负责渲染 Chat Mode Switch 相关界面与交互。
export default function ChatModeSwitch({
  chatMode,
  isMultiModelDisabled,
  setChatMode,
}: ChatModeSwitchProps) {
  const { t } = useTranslation()

  return (
    <div className='inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl bg-layout p-1 sm:flex-nowrap sm:gap-2 sm:rounded-full'>
      {CHAT_MODE_OPTIONS.map((mode) => {
        const isActive = chatMode === mode.value
        const isDisabled =
          mode.value === 'complex' ||
          (mode.value === 'multi' && isMultiModelDisabled)

        const modeButton = (
          <button
            key={mode.value}
            type='button'
            className={cn(
              'inline-flex h-8 min-w-[88px] flex-1 items-center justify-center gap-1 rounded-xl px-3 text-xs whitespace-nowrap transition sm:h-9 sm:min-w-0 sm:flex-none sm:gap-1.5 sm:rounded-full sm:px-4 sm:text-sm',
              isActive &&
                'rounded-[16px_16px_16px_10px] bg-gradient-to-r from-[#3b82f6] to-[#8b5cf6] text-white shadow-sm sm:rounded-[20px_20px_20px_10px]',
              !isActive && 'text-muted-foreground hover:text-foreground',
              isDisabled &&
                'cursor-not-allowed text-muted-foreground/50 hover:text-muted-foreground/50'
            )}
            onClick={() => {
              if (isDisabled) return
              setChatMode(mode.value)
            }}
            disabled={isDisabled}
          >
            <SvgIcon name='customer' className='size-3.5 shrink-0 sm:size-4' />
            {t(mode.labelKey)}
          </button>
        )

        if (!isDisabled) {
          return modeButton
        }

        return (
          <Tooltip key={mode.value}>
            <TooltipTrigger asChild>
              <span className='inline-flex'>{modeButton}</span>
            </TooltipTrigger>
            <TooltipContent side='top'>{t('page.workspace.chatMode.comingSoon')}</TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}
