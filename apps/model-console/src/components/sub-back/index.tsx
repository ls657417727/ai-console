import type { ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '@gce/ui'
import { ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CaretLeftIcon } from '@phosphor-icons/react'

export type SubBackProps = {
  className?: string
  finalBackPath?: string
  title?: string | ReactNode
  description?: string | ReactNode
  titleClassName?: string
  descriptionClassName?: string
  contentClassName?: string
  extraRender?: ReactNode
  showBack?: boolean
  /**默认true */
  showBottomBorder?: boolean
  backUrl?: string
  onBack?: (...args: any[]) => void
}
/**
 * 二级页面顶部组件UI封装。比如详情页面、新增页面、编辑页面等使用该组件。
 * @param param0
 * @returns
 */
export default function SubBack({
  className,
  title = '',
  description = '',
  titleClassName,
  descriptionClassName,
  contentClassName,
  extraRender,
  showBack = true,
  backUrl,
  onBack,
  showBottomBorder = true,
  finalBackPath = '',
}: SubBackProps) {
  const navigate = useNavigate()

  const handleBack = () => {
    if (backUrl) {
      navigate({
        to: backUrl,
      })
      return
    }

    if (onBack) {
      onBack()
      return
    }

    if (window.history.state && window.history.state.idx > 0) {
      window.history.back()
      return
    }

    navigate({
      to: finalBackPath || '/',
    })
  }

  return (
    <div className={cn('flex items-center justify-between gap-4', showBottomBorder && 'border-b pb-6', className)}>
      <div className='flex min-w-0 flex-1 items-center gap-4'>
        {showBack && (
          <div
            className='mr-[-6px] relative top-[1px] h-8 w-8 flex justify-center items-center shrink-0 bg-transparent! border-transparent text-text-regular cursor-pointer hover:text-primary transition-all'
            onClick={handleBack}
          >
            <CaretLeftIcon size={20}></CaretLeftIcon>
          </div>
        )}

        <div
          className={cn(
            'flex min-w-0 flex-1 flex-col justify-center gap-1',
            contentClassName
          )}
        >
          <div
            className={cn(
              'text-text-primary truncate text-[18px] font-[500] leading-[20px]',
              titleClassName
            )}
          >
            {title}
          </div>
          {description && (
            <div
              className={cn(
                'text-text-regular text-sm font-normal',
                descriptionClassName
              )}
            >
              {description}
            </div>
          )}
        </div>
      </div>

      {extraRender && (
        <div className='flex shrink-0 items-center gap-2'>{extraRender}</div>
      )}
    </div>
  )
}
