import type { ReactNode } from 'react'
import { Button, ScrollArea } from '@gce/ui'
import { MessageSquarePlus } from 'lucide-react'
import addIcon from '@/assets/imgs/vision-model/new_session.png'
import { cn } from '@/lib/utils'
import type { ChatPlaygroundHistoryItem } from './types'

export function ChatHistoryPanel({
  title,
  createConversationLabel,
  historyItems,
  onCreateConversation,
  renderHistoryItem,
  width,
  className,
}: {
  title: ReactNode
  createConversationLabel: ReactNode
  historyItems: ChatPlaygroundHistoryItem[]
  onCreateConversation?: () => void
  renderHistoryItem?: (item: ChatPlaygroundHistoryItem) => ReactNode
  width?: number | string
  className?: string
}) {
  return (
    <aside
      className={cn(
        'border-b1 bg-background dark:bg-layout flex shrink-0 flex-col border-r px-3 py-4',
        className
      )}
      style={{ width }}
    >
      <div className='text-text-primary mb-4 text-[16px] font-medium'>
        {title}
      </div>
      <Button
        type='button'
        variant='outline'
        onClick={onCreateConversation}
        className='border-b1 bg-background dark:bg-layout text-text-primary mb-4 flex h-11 items-center justify-center gap-2 rounded-[6px] border text-[13px] font-medium transition-colors hover:bg-[#E5EDFA] dark:hover:bg-[#253252]'
      >
        <img src={addIcon} />
        <span>{createConversationLabel}</span>
      </Button>
      <ScrollArea className='min-h-0 flex-1 pr-1'>
        <div className='flex flex-col gap-2'>
          {historyItems.map((item) => (
            <div key={item.id}>
              {renderHistoryItem ? (
                renderHistoryItem(item)
              ) : (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  disabled={item.disabled}
                  onClick={item.onClick}
                  className={cn(
                    'text-text-regular w-full truncate rounded-[6px] px-2 py-[7px] text-left text-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-60',
                    item.active
                      ? 'text-text-primary bg-[#eff3fb] dark:bg-[#253252]'
                      : 'hover:bg-[#f7f9fc] dark:hover:bg-[#202636]'
                  )}
                >
                  {item.label}
                </Button>
              )}
            </div>
          ))}
        </div>
      </ScrollArea>
    </aside>
  )
}
