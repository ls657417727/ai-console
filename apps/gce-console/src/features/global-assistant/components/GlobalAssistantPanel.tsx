import type { CSSProperties, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import aiLogo from '@/assets/imgs/ai-logo.png'
import { cn } from '@/lib/utils'
import { AlignLeftIcon, CaretLeftIcon } from '@phosphor-icons/react'

/**
 * 助手面板壳层组件。
 * 负责 Portal、容器样式和头部，不承载具体消息/输入逻辑。
 */
type GlobalAssistantPanelProps = {
  panelMounted: boolean
  panelVisible: boolean
  panelStyle: CSSProperties
  assistantName: string
  assistantSubtitle?: string
  showAiLogo?: boolean
  onBack?: () => void
  onClose: () => void
  children: ReactNode
}

export const GlobalAssistantPanel = ({
  panelMounted,
  panelVisible,
  panelStyle,
  assistantName,
  assistantSubtitle = '全局对话助手',
  showAiLogo = true,
  onBack,
  onClose,
  children,
}: GlobalAssistantPanelProps) => {
  if (!panelMounted || typeof document === 'undefined') return null

  return createPortal(
    <div className='pointer-events-none fixed inset-0 z-[1200]'>
      <section
        className={cn(
          'global-assistant-panel absolute flex flex-col overflow-hidden',
          'rounded-[10px] border border-white/50 bg-white/90 shadow-[0_15px_35px_0_#0000000d,0_5px_15px_0_#0000000d] backdrop-blur-xl',
          panelVisible ? 'pointer-events-auto is-open' : 'pointer-events-none'
        )}
        style={panelStyle}
        role='dialog'
        aria-label='全局 AI 助手'
      >
        <header className='flex items-center justify-between border-b border-slate-100 bg-white/85 px-4 py-3'>
          <div className='flex items-center gap-3'>
            {onBack && (
              <button
                type='button'
                className='rounded-sm px-2 py-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-800'
                onClick={onBack}
                aria-label='返回 AI 助手'
              >
                <CaretLeftIcon size={16} weight='bold'></CaretLeftIcon>
              </button>
            )}
            {showAiLogo && (
              <span className='flex h-10 w-10 items-center justify-center rounded-[50%] bg-[linear-gradient(to_right,#147FF415_0%,#2DC6EA10_50%)] shadow-inner'>
                <img src={aiLogo} alt='' className='h-8 w-8 rounded-xl object-cover' />
              </span>
            )}
            <div>
              <p className='text-[15px] font-semibold text-slate-800'>{assistantName}</p>
              <p className='text-xs text-slate-500'>{assistantSubtitle}</p>
            </div>
          </div>
          <button
            type='button'
            className='rounded-full p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700'
            onClick={onClose}
            aria-label='关闭 AI 助手'
          >
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>,
    document.body
  )
}
