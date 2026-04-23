import { cn } from '@/lib/utils'
import { MicrophoneIcon, SpinnerGapIcon } from '@phosphor-icons/react'

type VoiceInputButtonProps = {
  recording: boolean
  voiceProcessing: boolean
  disabled: boolean
  onClick: () => void
  className?: string
  iconSize?: number
}

export function VoiceInputButton({
  recording,
  voiceProcessing,
  disabled,
  onClick,
  className,
  iconSize = 20,
}: VoiceInputButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'relative flex items-center justify-center rounded-sm transition-all duration-300 disabled:cursor-not-allowed',
        'dark:text-white/70 hover:text-[#1F6CFF] dark:hover:text-white',
        recording ? 'text-[#1F6CFF] dark:text-[#8FB0FF] drop-shadow-[0_0_8px_rgba(31,108,255,0.35)]' : '',
        className
      )}
      disabled={disabled}
      onClick={onClick}
      aria-label={recording ? '停止语音输入' : '语音输入'}
      title={recording ? '停止语音输入' : '语音输入'}
    >
      {voiceProcessing ? (
        <SpinnerGapIcon size={iconSize} weight="duotone" className="animate-spin" />
      ) : (
        <>
          {recording ? (
            <span className="relative block h-5 w-5 flex items-center justify-center">
              <span className="absolute inset-0 rounded-full bg-[#1F6CFF]/25 animate-ping" />
              <span className="absolute inset-[2px] rounded-full bg-[#1F6CFF]/15 animate-pulse" />
              <MicrophoneIcon className="relative z-10 text-[#1F6CFF] dark:text-[#8FB0FF]" size={iconSize} />
              <span className="absolute -right-[9px] -bottom-[8px] flex items-end gap-[1px] rounded-sm border border-[#1F6CFF]/25 bg-white/90 px-[2px] py-[1px] shadow-sm dark:border-[#8FB0FF]/40 dark:bg-[#10131D]/90">
                <span className="h-[3px] w-[2px] rounded-full bg-[#1F6CFF] animate-[pulse_800ms_ease-in-out_infinite]" />
                <span className="h-[5px] w-[2px] rounded-full bg-[#1F6CFF] animate-[pulse_800ms_ease-in-out_infinite] [animation-delay:120ms]" />
                <span className="h-[4px] w-[2px] rounded-full bg-[#1F6CFF] animate-[pulse_800ms_ease-in-out_infinite] [animation-delay:240ms]" />
              </span>
            </span>
          ) : (
            <MicrophoneIcon size={iconSize} weight="duotone" />
          )}
        </>
      )}
    </button>
  )
}
