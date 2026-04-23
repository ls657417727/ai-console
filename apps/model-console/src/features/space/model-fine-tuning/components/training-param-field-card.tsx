import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { FineTuningTaskDetailParamFieldConfig } from '../type'

/** 计算滑块展示进度，保证输出在 0~100 之间。 */
function getSliderProgress(valueText: string, minLabel?: string, maxLabel?: string) {
  const currentValue = Number(valueText)
  const minValue = Number(minLabel)
  const maxValue = Number(maxLabel)
  if (
    Number.isNaN(currentValue) ||
    Number.isNaN(minValue) ||
    Number.isNaN(maxValue) ||
    maxValue <= minValue
  ) {
    return 0
  }
  const progress = ((currentValue - minValue) / (maxValue - minValue)) * 100
  return Math.min(100, Math.max(0, progress))
}

/**
 * 训练参数展示项，按控件类型渲染只读视图。
 */
export function TrainingParamFieldCard({
  config,
  valueText,
}: {
  config: FineTuningTaskDetailParamFieldConfig
  valueText: string
}) {
  const { t } = useTranslation()
  const label = t(config.label)

  if (config.control === 'slider') {
    const progress = getSliderProgress(valueText, config.minLabel, config.maxLabel)
    return (
      <div className='space-y-2 px-[5px]'>
        <div className='text-text-primary text-[14px]'>
          {config.required ? <span className='text-error'>*</span> : null}
          <span className='underline decoration-dotted underline-offset-2'>
            {label}
          </span>
        </div>
        <div className='flex items-center gap-2'>
          <div className='min-w-0 flex-1 space-y-[2px]'>
            <div className='flex items-center justify-between'>
              <span className='text-text-primary text-[14px] leading-[1.4]'>
                {valueText}
              </span>
              <span className='text-text-regular text-[12px] leading-[1.4]'>
                {config.maxLabel || '-'}
              </span>
            </div>
            <div className='relative h-[14px] w-full overflow-visible'>
              <div className='bg-border absolute top-1/2 h-[4px] w-full -translate-y-1/2 rounded-full'></div>
              <div
                className='bg-primary absolute top-1/2 h-[4px] -translate-y-1/2 rounded-full'
                style={{ width: `${progress}%`, maxWidth: '100%' }}
              >
                <span
                  className='bg-background border-primary absolute top-1/2 size-[10px] -translate-y-1/2 rounded-full border'
                  style={{ right: '-5px' }}
                ></span>
              </div>
            </div>
          </div>
          <div className='bg-area text-text-primary border-border flex h-8 w-20 items-center justify-center rounded-[4px] border px-2 text-[14px] leading-[1.4]'>
            {valueText}
          </div>
        </div>
      </div>
    )
  }

  if (config.control === 'select') {
    return (
      <div className='space-y-2'>
        <div className='text-text-primary text-[14px]'>
          {config.required ? <span className='text-error'>*</span> : null}
          <span className='underline decoration-dotted underline-offset-2'>
            {label}
          </span>
        </div>
        <div className='bg-area text-text-primary border-border flex h-8 items-center justify-between rounded-[4px] border px-2 text-[14px]'>
          <span className='truncate'>{valueText}</span>
          <ChevronDown className='text-text-regular size-4 shrink-0'></ChevronDown>
        </div>
      </div>
    )
  }

  return (
    <div className='space-y-2'>
      <div className='text-text-primary text-[14px]'>
        {config.required ? <span className='text-error'>*</span> : null}
        <span className='underline decoration-dotted underline-offset-2'>
          {label}
        </span>
      </div>
      <div className='bg-area text-text-primary border-border flex h-8 items-center rounded-[4px] border px-2 text-[14px]'>
        {valueText}
      </div>
    </div>
  )
}
