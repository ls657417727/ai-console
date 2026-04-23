import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * 执行记录左侧卡片。
 */
export function ExecutionRecordCard({
  title,
  time,
  selected,
  checked,
  onCardClick,
  onCheckboxClick,
}: {
  title: string
  time: string
  selected: boolean
  checked: boolean
  onCardClick: () => void
  onCheckboxClick: () => void
}) {
  return (
    <div
      role='button'
      tabIndex={0}
      className={cn(
        'flex w-full items-start justify-between rounded-[6px] px-4 py-2 text-left',
        selected
          ? 'border border-[#5252ff] bg-[#edeffc] shadow-[0_2px_12px_rgba(27,77,187,0.16)]'
          : 'border border-transparent bg-[#f5f7fe]'
      )}
      onClick={onCardClick}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        onCardClick()
      }}
    >
      <div className='min-w-0 space-y-2'>
        <div
          className={cn(
            'truncate text-[16px] leading-none font-medium',
            selected ? 'text-[#5252ff]' : 'text-[#22262b]'
          )}
        >
          {title}
        </div>
        <div className='text-[12px] text-[#5f6873]'>{time}</div>
      </div>
      <button
        type='button'
        className='mt-1'
        onClick={(event) => {
          event.stopPropagation()
          onCheckboxClick()
        }}
      >
        <div
          className={cn(
            'mt-1 flex size-5 items-center justify-center rounded-[4px] border',
            checked
              ? 'border-[#165dff] bg-[#165dff] text-white'
              : 'border-[#e1e3ef] bg-white text-transparent'
          )}
        >
          <Check className='size-3'></Check>
        </div>
      </button>
    </div>
  )
}
