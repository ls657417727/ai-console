import { format } from 'date-fns'
import { Calendar as CalendarIcon } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  Button,
  Calendar
} from '@gce/ui'
import { cn } from '@/lib/utils'

type DatePickerProps = {
  selected: Date | undefined
  onSelect: (date: Date | undefined) => void
  placeholder?: string
  className?: string
  disabled?: boolean | ((date: Date) => boolean)
}

export function DatePicker({
  selected,
  onSelect,
  placeholder = 'Pick a date',
  className,
  disabled,
}: DatePickerProps) {
  // 判断是否为完全禁用（boolean类型）
  const isFullyDisabled = typeof disabled === 'boolean' && disabled

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          data-empty={!selected}
          disabled={isFullyDisabled}
          className={cn(
            'data-[empty=true]:text-muted-foreground justify-start text-start font-normal',
            isFullyDisabled && 'cursor-not-allowed opacity-60',
            className
          )}
        >
          {selected ? (
            format(selected, 'yyyy-MM-dd')
          ) : (
            <span>{placeholder}</span>
          )}
          <CalendarIcon className='ms-auto h-4 w-4 opacity-50' />
        </Button>
      </PopoverTrigger>
      {!isFullyDisabled && (
        <PopoverContent className='w-auto p-0'>
          <Calendar
            className='min-w-[240px]'
            mode='single'
            captionLayout='dropdown'
            selected={selected}
            onSelect={onSelect}
            disabled={disabled}
          />
        </PopoverContent>
      )}
    </Popover>
  )
}
