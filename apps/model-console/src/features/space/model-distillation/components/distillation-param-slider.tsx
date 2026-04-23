import { useEffect, useState } from 'react'
import { Input, Slider } from '@gce/ui'
import { useTranslation } from 'react-i18next'

type Props = {
  value: number
  min: number
  max: number
  step?: number
  inputStep?: number
  leftLabel?: string
  rightLabel?: string
  disabled?: boolean
  inputPlaceholder?: string
  onChange: (value: number) => void
}

export default function DistillationParamSlider({
  value,
  min,
  max,
  step = 1,
  inputStep,
  leftLabel,
  rightLabel,
  disabled = false,
  inputPlaceholder='',
  onChange,
}: Props) {
  const safeValue = Number.isFinite(value) ? value : min
  const clampedSafeValue = Math.min(Math.max(safeValue, min), max)

  const safeStep = step > 0 ? step : 1
  const sliderStepCount = Math.max(1, Math.round((max - min) / safeStep))
  const sliderValue = Math.min(
    sliderStepCount,
    Math.max(0, Math.round((clampedSafeValue - min) / safeStep))
  )

  const stepText = String(safeStep).toLowerCase()
  const stepDecimalLength = stepText.includes('e-')
    ? Number(stepText.split('e-')[1] || 0)
    : stepText.includes('.')
      ? stepText.split('.')[1]?.length || 0
      : 0
  const roundFactor = 10 ** Math.min(stepDecimalLength, 12)
  const [inputValue, setInputValue] = useState(String(safeValue))
  const [isInputFocused, setIsInputFocused] = useState(false)
  const { t } = useTranslation()
  useEffect(() => {
    if (!isInputFocused) {
      setInputValue(String(clampedSafeValue))
    }
  }, [clampedSafeValue, isInputFocused])

  const handleValueChange = (nextValue: number) => {
    if (!Number.isFinite(nextValue)) {
      return
    }

    if (nextValue < min) {
      onChange(min)
      return
    }

    if (nextValue > max) {
      onChange(max)
      return
    }

    onChange(nextValue)
  }

  const commitInputValue = () => {
    const rawValue = inputValue.trim()

    // 允许先清空再输入，失焦后为空则回退到当前值
    if (!rawValue) {
      setInputValue(String(safeValue))
      return
    }

    const parsedValue = Number(rawValue)
    if (!Number.isFinite(parsedValue)) {
      setInputValue(String(safeValue))
      return
    }

    const clampedValue = Math.min(Math.max(parsedValue, min), max)
    handleValueChange(clampedValue)
    setInputValue(String(clampedValue))
  }

  return (
    <div className='flex items-center gap-4'>
      <div className='min-w-0 flex-1'>
        {(leftLabel || rightLabel) && (
          <div className='text-text-regular mb-2 flex items-center justify-between text-xs'>
            <span>{leftLabel || ''}</span>
            <span>{rightLabel || ''}</span>
          </div>
        )}

        <Slider
          disabled={disabled}
          min={0}
          max={sliderStepCount}
          step={1}
          value={[sliderValue]}
          onValueChange={(values) => {
            const nextOffset = values[0] ?? 0
            const nextRawValue = min + nextOffset * safeStep
            const nextValue =
              roundFactor > 0
                ? Math.round(nextRawValue * roundFactor) / roundFactor
                : nextRawValue
            handleValueChange(nextValue)
          }}
        ></Slider>
      </div>

      <Input
        disabled={disabled}
        type='text'
        inputMode='decimal'
        className='w-[88px] text-center pr-1'
        boxClassName='w-[auto]'
        step={inputStep ?? step}
        value={inputValue}
        onFocus={() => {
          setIsInputFocused(true)
        }}
        onChange={(event) => {
          const nextValue = event.target.value
          if (!nextValue) {
            setInputValue('')
            return
          }

          // 允许输入中的中间态（如 1. / - / 1e-）
          if (/^-?\d*\.?\d*(e-?\d*)?$/i.test(nextValue)) {
            setInputValue(nextValue)
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            commitInputValue()
          }
        }}
        onBlur={() => {
          setIsInputFocused(false)
          commitInputValue()
        }}
        placeholder={ inputPlaceholder || t('common.pleaseInput')}
      />
    </div>
  )
}
