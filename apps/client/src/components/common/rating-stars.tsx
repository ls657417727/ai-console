import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import SvgIcon from '@/components/common/svg-icon'
import { i18n } from '@/i18n'
import { cn } from '@/lib/utils'

type RatingStarsProps = {
  value?: number
  onChange?: (value: number) => void
  disabled?: boolean
  max?: number
  labels?: string[]
  className?: string
  starClassName?: string
  labelClassName?: string
}
const ICON = ({ className = '' }) => {
  return <div className={className}>
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
      <path d="M9.36816 0.557222C9.73497 -0.186024 10.7948 -0.186026 11.1616 0.55722L13.5589 5.41469C13.7046 5.70983 13.9862 5.9144 14.3119 5.96173L19.6724 6.74066C20.4926 6.85985 20.8201 7.86782 20.2266 8.44636L16.3477 12.2274C16.112 12.4571 16.0045 12.7881 16.0601 13.1125L16.9758 18.4514C17.1159 19.2683 16.2585 19.8912 15.5248 19.5056L10.7302 16.9849C10.4389 16.8317 10.0909 16.8317 9.79955 16.9849L5.00494 19.5056C4.27132 19.8912 3.41388 19.2683 3.55399 18.4514L4.46968 13.1125C4.52532 12.7881 4.41777 12.4571 4.18209 12.2274L0.303165 8.44636C-0.290352 7.86782 0.0371574 6.85985 0.857378 6.74066L6.21791 5.96173C6.54362 5.9144 6.82519 5.70983 6.97085 5.41469L9.36816 0.557222Z" fill="currentColor" />
    </svg>
  </div>
}
export default function RatingStars({
  value = 0,
  onChange,
  disabled = false,
  max = 5,
  labels,
  className,
  starClassName,
  labelClassName,
}: RatingStarsProps) {
  useTranslation()
  const [hoverValue, setHoverValue] = useState<number | null>(null)
  const activeValue = hoverValue ?? value
  const resolvedLabels = labels ?? [
    i18n.t('components.ratingStars.veryBad'), //非常差
    i18n.t('components.ratingStars.bad'),//较差
    i18n.t('components.ratingStars.normal'),//一般般
    i18n.t('components.ratingStars.satisfied'),//满意
    i18n.t('components.ratingStars.verySatisfied'),//非常满意
  ]
  const currentLabel =
    activeValue > 0 ? (resolvedLabels[activeValue - 1] ?? '') : ''

  return (
    <div
      className={cn('flex items-center gap-4', className)}
      onMouseLeave={() => setHoverValue(null)}
    >
      <div className='flex items-center gap-3'>
        {Array.from({ length: max }, (_, index) => {
          const nextValue = index + 1
          const isActive = nextValue <= activeValue
          return (
            <button
              key={nextValue}
              type='button'
              disabled={disabled}
              aria-label={`rate-${nextValue}`}
              className={cn(
                'inline-flex items-center justify-center transition-transform',
                disabled
                  ? 'cursor-not-allowed opacity-60'
                  : 'cursor-pointer hover:scale-105',
                starClassName
              )}
              onMouseEnter={() => {
                if (disabled) return
                setHoverValue(nextValue)
              }}
              onClick={() => {
                if (disabled) return
                onChange?.(nextValue)
              }}
            >
              <ICON
                // name={isActive ? 'collected' : 'collect'}
                className={cn(isActive ? 'text-[#ffde65]' : 'text-[#E5EDFA]')}
              />
            </button>
          )
        })}
      </div>

      <span
        className={cn(
          'min-w-[72px] text-sm text-text-primary',
          labelClassName
        )}
      >
        {currentLabel}
      </span>
    </div>
  )
}
