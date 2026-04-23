import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Spinner } from '@gce/ui'
import SvgIcon from '@/components/common/svg-icon'

type SmartQaActionButtonProps = {
  icon: string
  label: string
  active?: boolean
  disabled?: boolean
  loading?: boolean
  onClick?: () => void
}

// SmartQaActionButton: 负责渲染 Smart Qa Action Button 相关界面与交互。
export default function SmartQaActionButton({
  icon: Icon,
  label,
  active = false,
  disabled = false,
  loading = false,
  onClick,
}: SmartQaActionButtonProps) {
  return (
    <button
      type='button'
      className={cn(
        'inline-flex py-2 whitespace-nowrap cursor-pointer items-center gap-1 rounded-[58px] bg-[rgba(182,188,199,0.20)] dark:bg-muted px-3 text-sm transition hover:bg-layout dark:hover:bg-layout',
        active && '',
        disabled && 'cursor-not-allowed opacity-60 hover:bg-background/80'
      )}
      disabled={disabled}
      onClick={onClick}
    >
      {/* {!disabled?   <Icon className='size-4' />:<Spinner></Spinner>} */}
      {loading ? <Spinner></Spinner>: <SvgIcon name={Icon} className={cn('size-4',active && 'text-warning')}></SvgIcon>}
      {label}
    </button>
  )
}
