import { cn } from '@/lib/utils'

type FilterOption = {
  value: string | number
  label: string
}

type Props = {
  title: string
  options: FilterOption[]
  selectedValues: (string | number)[]
  onToggle: (value: unknown) => void
  onRemove: (e: React.MouseEvent, value: unknown) => void
}

export default function ModelFilter({
  title,
  options,
  selectedValues,
  onToggle,
  onRemove,
}: Props) {
  return (
    <div className='flex flex-col gap-2'>
      <div className='flex h-8 items-center'>
        <span className='mr-2 text-sm font-medium'>{title}</span>
        {selectedValues.length > 0 && (
          <span className='bg-primary/10 text-primary inline-block h-6 w-6 cursor-pointer rounded-full text-center text-sm leading-6'>
            {selectedValues.length}
          </span>
        )}
      </div>
      <div className='flex flex-wrap gap-2'>
        {options.map((option, key) => {
          const isSelected = selectedValues.includes(option.value)
          return (
            <div
              key={key}
              className={cn(
                'relative flex cursor-pointer items-center rounded-sm px-2 py-1 text-xs transition-all',
                'hover:shadow-[0_2px_8px_rgba(49,109,242,0.15)]',
                isSelected
                  ? 'border-primary bg-primary/10 border'
                  : 'border-border border bg-[#F3F5F7] dark:bg-[#454546]'
              )}
              onClick={() => onToggle(option.value)}
            >
              <span
                className={cn(
                  'text-sm font-medium',
                  isSelected ? 'text-primary' : 'text-muted-foreground'
                )}
              >
                {option.label}
              </span>
              {isSelected && (
                <button
                  className='text-primary hover:bg-primary hover:text-primary-foreground ml-1 flex h-4 w-4 items-center justify-center rounded-full transition-colors'
                  onClick={(e) => onRemove(e, option.value)}
                >
                  <svg
                    width='10'
                    height='10'
                    viewBox='0 0 10 10'
                    fill='currentColor'
                  >
                    <path
                      d='M1.5 1.5L8.5 8.5M1.5 8.5L8.5 1.5'
                      stroke='currentColor'
                      strokeWidth='1.5'
                      strokeLinecap='round'
                    />
                  </svg>
                </button>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
