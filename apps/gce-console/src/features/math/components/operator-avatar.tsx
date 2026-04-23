import { Avatar, AvatarFallback } from '@gce/ui'
import { List, UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS } from '../log/enums'

interface OperatorAvatarProps {
  name?: string
  text?: string
  className?: string
  variant?: 'text' | 'warning'
  warningStyle?: WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS
}

function getAvatarText(name?: string, text?: string): string {
  if (typeof text === 'string' && text.trim()) {
    return text.trim().slice(0, 1)
  }

  const normalizedName = name?.trim() || ''
  return normalizedName.slice(0, 1) || '-'
}

/**
 * 问数模块通用操作人员头像。
 * 文字头像与预警图标头像统一基于全局 Avatar 组件封装。
 */
export function OperatorAvatar({
  name,
  text,
  className,
  variant = 'text',
  warningStyle = WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS.ROUND,
}: OperatorAvatarProps) {
  if (variant === 'warning') {
    if (warningStyle === WARNING_RECORD_OPERATOR_AVATAR_STYLE_ENUMS.INLINE) {
      return (
        <span className={cn('flex items-center text-[#7A3FF2]', className)}>
          <UserRound className='h-4 w-4' />
          <List className='ml-0.5 h-4 w-4' />
        </span>
      )
    }

    return (
      <Avatar className={cn('size-8 bg-[#F2EAFE] text-[#7A3FF2]', className)}>
        <AvatarFallback className='bg-[#F2EAFE] text-[#7A3FF2]'>
          <UserRound className='h-4 w-4' />
        </AvatarFallback>
      </Avatar>
    )
  }

  return (
    <Avatar className={cn('size-8 bg-[#E5EDFA] text-[#165DFF]', className)}>
      <AvatarFallback className='bg-[#E5EDFA] text-[14px] font-medium text-[#165DFF]'>
        {getAvatarText(name, text)}
      </AvatarFallback>
    </Avatar>
  )
}
