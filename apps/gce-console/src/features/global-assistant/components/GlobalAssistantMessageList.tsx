import type { RefObject } from 'react'
import { Bot, Check, Copy, RefreshCw, Sparkles } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@gce/ui'
import { ChatChartCard } from '@/components/chat-chart'
import MessageMarkDown from '@/features/space/build/flow/FlowChat/MessageMarkDown'
import { cn } from '@/lib/utils'
import type { GlobalAssistantMessage } from '../chat-runtime/types'
import type { QuickAction } from '../constants'
import { AtomIcon } from '@phosphor-icons/react'

/**
 * 对话消息区：
 * - 负责历史提示、引导区、消息渲染与复制按钮；
 * - 不处理网络状态，只消费容器传入的展示数据与事件。
 */
type GlobalAssistantMessageListProps = {
  messageContainerRef: RefObject<HTMLDivElement | null>
  messages: GlobalAssistantMessage[]
  historyLoading: boolean
  historyLoadingMore: boolean
  showAllHistoryLoaded: boolean
  historyTimeLabel: string
  showFreshGuide: boolean
  showQuickActions: boolean
  presetLoading: boolean
  displayQuestions: string[]
  guideWord?: string
  quickActions: QuickAction[]
  runLogCategories: Set<string>
  copiedMessageId: string | null
  showThinkingStatus: boolean
  onScroll: () => void
  onCopyMessage: (itemId: string, text: string) => void
  onQuestionClick: (question: string, action?: QuickAction['action']) => void
}

export const GlobalAssistantMessageList = ({
  messageContainerRef,
  messages,
  historyLoading,
  historyLoadingMore,
  showAllHistoryLoaded,
  historyTimeLabel,
  showFreshGuide,
  showQuickActions,
  presetLoading,
  displayQuestions,
  guideWord,
  quickActions,
  runLogCategories,
  copiedMessageId,
  showThinkingStatus,
  onScroll,
  onCopyMessage,
  onQuestionClick,
}: GlobalAssistantMessageListProps) => {
  const hasConversationStarted = messages.length > 0

  return (
    <div
      ref={messageContainerRef}
      className='global-assistant-history-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4'
      onScroll={onScroll}
    >
      {historyLoading && !hasConversationStarted && (
        <div className='self-center rounded-full border border-slate-200 bg-white/85 px-3 py-1 text-xs text-slate-500'>
          正在恢复最近会话...
        </div>
      )}

      {historyLoadingMore && (
        <div className='self-center space-y-1 text-center'>
          <div className='rounded-full px-3 pt-1 pb-3 text-xs text-[#737a87]'>
            正在加载更早消息...
          </div>
        </div>
      )}

      {showAllHistoryLoaded && (
        <div className='self-center space-y-1 text-center'>
          <div className='rounded-full px-3 pt-1 pb-3 text-xs text-[#737a87]'>
            已加载全部历史记录
          </div>
          {historyTimeLabel && (
            <div className='text-[11px] text-slate-400'>会话时间：{historyTimeLabel}</div>
          )}
        </div>
      )}

      {showFreshGuide && (
        <div className='space-y-3'>
          {showQuickActions && (
            <div className='rounded-[8px] border border-[#dbe7ff] bg-[linear-gradient(180deg,#D4E3F6_0%,#DEDEEF_100%)] p-3'>
              <div className='mb-2 flex items-center gap-2 text-[13px] font-semibold text-slate-700'>
                <Sparkles size={14} className='text-[#4f7cff]' />
                你可以试试
              </div>
              <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                {quickActions.map((item, index) => (
                  <button
                    key={item.title}
                    type='button'
                    className={cn(
                      'flex items-center gap-2 rounded-[8px] border border-white/75 bg-white/80 px-2 py-2 text-left transition',
                      'hover:-translate-y-[1px] hover:border-[#d4e1ff] hover:shadow-[0_10px_24px_rgba(59,130,246,0.14)]',
                      index === 0 && quickActions.length > 2 && 'sm:col-span-2'
                    )}
                    onClick={() => {
                      onQuestionClick(item.prompt, item.action)
                    }}
                  >
                    <img src={item.img} alt='' className='h-10 w-10' />
                    <p className='text-[13px] font-medium text-slate-800'>{item.title}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className='space-y-2 mb-8'>
            {guideWord && (
              <div className='rounded-[8px] border border-slate-200 bg-white px-3 py-1.5 text-[13px] leading-5 text-slate-700'>
                <p className='m-0 whitespace-pre-wrap break-words'>
                  <AtomIcon
                    size={16}
                    weight='duotone'
                    className='mr-1.5 inline-block align-[-0.22em] text-primary'
                  />
                  <span>{guideWord}</span>
                </p>
              </div>
            )}
            <div className='mb-2 flex items-center justify-between text-[13px] font-semibold text-slate-700'>
              <span>您是否想问</span>
              {presetLoading && (
                <span className='inline-flex items-center gap-1 text-[11px] font-normal text-slate-500'>
                  <RefreshCw size={12} className='animate-spin' />
                  更新中...
                </span>
              )}
            </div>
            <div className='min-h-[64px]'>
              {displayQuestions.length > 0 ? (
                <div className='flex flex-wrap gap-2'>
                  {displayQuestions.map((question) => (
                    <button
                      key={question}
                      type='button'
                      className={cn(
                        'rounded-[8px] border border-slate-200 bg-white px-3 py-1.5 text-left text-xs text-slate-700 transition',
                        presetLoading
                          ? 'cursor-not-allowed opacity-60'
                          : 'hover:border-[#c7d9ff] hover:bg-[#f8fbff]'
                      )}
                      disabled={presetLoading}
                      onClick={() => {
                        onQuestionClick(question)
                      }}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              ) : presetLoading ? (
                <div className='grid grid-cols-1 gap-2 sm:grid-cols-2'>
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={`preset-skeleton-${index}`}
                      className='h-7 animate-pulse rounded-[8px] bg-slate-200/70'
                    />
                  ))}
                </div>
              ) : (
                <div className='text-xs text-slate-500'>当前页面暂无可推荐问题</div>
              )}
            </div>
          </div>
        </div>
      )}

      {messages.map((item) => {
        const isUser = item.role === 'user'
        const isRunLog = runLogCategories.has(item.category)
        const showCopyAction =
          (item.role === 'user' || item.role === 'assistant') && Boolean(item.text.trim())
        const isCopied = copiedMessageId === item.id

        if (item.role === 'system' && !isRunLog) {
          return (
            <div
              key={item.id}
              className='self-start rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs text-slate-600'
            >
              {item.text}
            </div>
          )
        }

        return (
          <div
            key={item.id}
            className={cn(
              'group flex min-w-0 max-w-[86%] flex-col',
              isUser ? 'self-end items-end' : 'self-start items-start'
            )}
          >
            <div
              className={cn(
                'rounded-md px-4 py-2 text-[13px] leading-[1.7]',
                isUser
                  ? 'bg-[linear-gradient(135deg,#377dff_0%,#2b63f5_100%)] text-white'
                  : 'w-full min-w-0 bg-transparent px-2 pb-0 text-[#222]'
              )}
            >
              {isRunLog && (
                <div className='mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-500'>
                  <Bot size={12} />
                  <span>{item.category.toUpperCase()}</span>
                </div>
              )}
              {isUser ? (
                <div className='whitespace-pre-wrap break-words'>{item.text}</div>
              ) : (
                <div className='space-y-3'>
                  {item.text && (
                    <div className='global-assistant-markdown prose prose-sm w-full min-w-0 max-w-none text-inherit prose-p:my-2 prose-li:my-1 prose-strong:text-inherit'>
                      <MessageMarkDown message={item.text} />
                    </div>
                  )}
                  {item.chart && <ChatChartCard chart={item.chart} />}
                </div>
              )}
            </div>

            {showCopyAction && (
              <div
                className={cn(
                  'mt-1 flex w-full items-center justify-end',
                  !isUser ? 'mb-3 pr-4' : '',
                  'pointer-events-none opacity-0 transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100'
                )}
              >
                <TooltipProvider delayDuration={120}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type='button'
                        className='inline-flex h-6 w-6 items-center justify-center text-slate-400 transition-colors hover:text-slate-600'
                        onClick={() => {
                          onCopyMessage(item.id, item.text)
                        }}
                        aria-label={isCopied ? '已复制' : '复制'}
                      >
                        {isCopied ? <Check size={15} /> : <Copy size={15} />}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side='top' align='center' className='z-[1305]'>
                      {isCopied ? '已复制' : '复制'}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}
          </div>
        )
      })}

      {showThinkingStatus && (
        <div className='self-start max-w-[86%] rounded-md px-4 py-3 text-[13px] leading-[1.7] text-[#222]'>
          <div className='global-assistant-thinking' aria-live='polite'>
            <span className='global-assistant-thinking-wave' data-wave-text='思考中'>
              思考中
            </span>
            <span className='global-assistant-thinking-dots' aria-hidden='true'>
              <span className='global-assistant-thinking-dot'>.</span>
              <span className='global-assistant-thinking-dot'>.</span>
              <span className='global-assistant-thinking-dot'>.</span>
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
