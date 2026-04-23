import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@gce/ui'
import { MoreHorizontal } from 'lucide-react'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import AuthButton from '../common/auth-button'

export type MoreActionItem = {
  label: string
  disabled?: boolean
  className?: string
  variant?: ComponentProps<typeof Button>['variant']
  code?: string | string[]
  action?: 'disable' | 'hidden'
  isShow?: boolean
  onClick?: (e: React.MouseEvent<HTMLElement, MouseEvent>) => void
}

export type Props = {
  renderList?: MoreActionItem[]
  count?: number
  disabled?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
  contentClassName?: string
}
/** 按钮更多操作，非表格内部的，和 table-operate-button-group 使用一致 */
export default function MoreActionDropdown({
  renderList = [],
  disabled,
  open,
  onOpenChange,
  className,
  contentClassName,
}: Props) {
  const renderItems = renderList.length
    ? renderList.map((item, index) => {
      const { isShow = true } = item || {}
      const code = item.code || ''
      const menuItem = (
        <DropdownMenuItem
          key={`${String(item.label)}-${index}`}
          disabled={item.disabled}
          className={'cursor-pointer ' + item.className}
          onClick={(event) => {
            event.stopPropagation()
            item.onClick?.(event)
          }}
        >
          {item.label}
        </DropdownMenuItem>
      )

      if (code) {
        return (
          <AuthButton
            key={`${String(item.label)}-${index}`}
            code={code}
            action={item.action || 'hidden'}
          >
            {menuItem}
          </AuthButton>
        )
      }

      return isShow ? menuItem : null
    })
    : null

  const empty = (renderItems || []).filter(Boolean).length === 0

  if (empty) return null

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type='button'
          variant='outline'
          disabled={disabled}
          onClick={(event) => event.stopPropagation()}
          className={cn(
            'size-8 text-text-regular hover:text-primary dark:hover:text-text-primary',
            className
          )}
        >
          <MoreHorizontal className='size-4' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align='end'
        className={cn('min-w-[128px] cursor-pointer', contentClassName)}
        onClick={(event) => event.stopPropagation()}
      >
        {renderItems}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
