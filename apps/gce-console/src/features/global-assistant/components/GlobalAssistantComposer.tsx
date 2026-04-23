import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react'
import { StopCircleIcon } from '@phosphor-icons/react'
import { ArrowDown, Check, Plus, RefreshCw } from 'lucide-react'
import sendIcon from '@/assets/imgs/send-icon.png'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@gce/ui'
import { cn } from '@/lib/utils'

/**
 * 输入区组件：
 * - 负责输入框、发送/停止、回底部、新会话、重新生成按钮渲染；
 * - 不关心请求逻辑，仅透传事件给容器层。
 */
type GlobalAssistantComposerProps = {
  inputTextareaRef: RefObject<HTMLTextAreaElement | null>
  inputValue: string
  inputLocked?: boolean
  placeholder: string
  copyNoticeVisible: boolean
  showScrollToBottomBtn: boolean
  showStartNewSessionBtn: boolean
  regenerateDisabled: boolean
  sendDisabled: boolean
  stop: {
    show: boolean
    disable: boolean
  }
  hasConversationStarted: boolean
  presetLoading: boolean
  onInputChange: (value: string) => void
  onInputEnter: (event: ReactKeyboardEvent<HTMLTextAreaElement>) => void
  onScrollToBottom: () => void
  onStartNewSession: () => void
  onRegenerate: () => void
  onStopRun: () => void
  onSend: () => void
}

export const GlobalAssistantComposer = ({
  inputTextareaRef,
  inputValue,
  inputLocked = false,
  placeholder,
  copyNoticeVisible,
  showScrollToBottomBtn,
  showStartNewSessionBtn,
  regenerateDisabled,
  sendDisabled,
  stop,
  hasConversationStarted,
  presetLoading,
  onInputChange,
  onInputEnter,
  onScrollToBottom,
  onStartNewSession,
  onRegenerate,
  onStopRun,
  onSend,
}: GlobalAssistantComposerProps) => {
  return (
    <div className='relative shrink-0 border-t border-slate-100 px-4 py-3'>
      <div
        className={cn(
          'pointer-events-none absolute left-1/2 -top-11 z-20 -translate-x-1/2 transition-all duration-200',
          copyNoticeVisible ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
        )}
      >
        <div className='inline-flex items-center gap-2 rounded-full border border-[#edf0f5] bg-white px-5 py-2 text-[12px] text-[#111827] shadow-[0_6px_20px_rgba(15,23,42,0.12)]'>
          <Check size={14} />
          <span>已复制</span>
        </div>
      </div>

      {showScrollToBottomBtn && (
        <div className='pointer-events-none absolute right-4 -top-22 z-10'>
          <TooltipProvider delayDuration={180}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  className='pointer-events-auto flex h-7 w-7 items-center justify-center rounded-[50%] border border-[#dce6ff] bg-white text-slate-800 shadow-[0_2px_4px_rgba(0,0,0,0.06)] transition-all duration-150 hover:-translate-y-[1px] hover:border-[#c7d7ff] hover:bg-[#f6f9ff] hover:text-[#4f72f6]'
                  onClick={onScrollToBottom}
                  aria-label='回到底部'
                >
                  <ArrowDown size={14} />
                </button>
              </TooltipTrigger>
              <TooltipContent side='top' align='center' className='z-[1305]'>
                回到底部
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      {showStartNewSessionBtn && (
        <div className='pointer-events-none absolute right-4 -top-9 z-10'>
          <TooltipProvider delayDuration={180}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type='button'
                  className='pointer-events-auto flex h-7 w-7 items-center justify-center rounded-[10px] border border-[#dce6ff] bg-white text-[#6a8bff] shadow-[0_2px_4px_rgba(79,114,246,0.06)] transition-all duration-150 hover:-translate-y-[1px] hover:border-[#c7d7ff] hover:bg-[#f6f9ff] hover:text-[#4f72f6]'
                  onClick={onStartNewSession}
                  aria-label='新开会话'
                >
                  <Plus size={14} />
                </button>
              </TooltipTrigger>
              <TooltipContent side='top' align='center' className='z-[1305]'>
                新开会话
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}

      <div className='rounded-[12px] border border-[#dfe3ec] bg-white px-3 py-2.5 transition-colors'>
        <textarea
          ref={inputTextareaRef}
          rows={2}
          value={inputValue}
          disabled={inputLocked}
          placeholder={placeholder}
          onChange={(event) => onInputChange(event.target.value)}
          onKeyDown={onInputEnter}
          className='max-h-[144px] w-full resize-none border-none bg-transparent px-0 text-[12px] leading-6 text-slate-700 outline-none placeholder:text-[12px] placeholder:text-slate-400 disabled:cursor-not-allowed disabled:text-slate-400'
        />
        <div className='flex items-center justify-between gap-3'>
          <div className='flex items-center gap-3 text-slate-700'>
            <button
              type='button'
              disabled={regenerateDisabled}
              className='flex items-center gap-1 text-xs transition-colors duration-150 hover:text-[#4f7cff] disabled:pointer-events-none disabled:opacity-50'
              onClick={onRegenerate}
            >
              <RefreshCw
                size={16}
                className={cn(!hasConversationStarted && presetLoading && 'animate-spin')}
              />
              <span>重新生成</span>
            </button>
          </div>

          <div className='relative h-7 w-7'>
            <button
              type='button'
              disabled={stop.disable}
              aria-hidden={!stop.show}
              tabIndex={stop.show ? 0 : -1}
              className={cn(
                'absolute inset-0 flex h-7 w-7 items-center justify-center rounded-full text-[#222] transition-opacity duration-200 hover:bg-black/5 disabled:cursor-not-allowed',
                stop.show ? 'z-10 opacity-100 disabled:opacity-60' : 'pointer-events-none z-0 opacity-0'
              )}
              onClick={onStopRun}
            >
              <StopCircleIcon size={20} weight='bold' />
            </button>
            <button
              type='button'
              title='Enter 发送'
              disabled={sendDisabled}
              aria-hidden={stop.show}
              tabIndex={stop.show ? -1 : 0}
              className={cn(
                'absolute inset-0 flex h-7 w-7 items-center justify-center rounded-full text-white transition-opacity duration-200 hover:shadow-lg disabled:cursor-not-allowed ',
                stop.show ? 'pointer-events-none z-0 opacity-0' : 'z-10 opacity-100 disabled:opacity-60'
              )}
              onClick={onSend}
            >
              <img src={sendIcon} className='h-7 w-7' alt='发送' />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
