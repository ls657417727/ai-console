import { Button } from '@gce/ui'
import { cn } from '@/lib/utils'
import AuthButton, { useAuthButton } from '../common/auth-button'
import MoreActionDropdown, {
  type MoreActionItem,
  type Props as MoreActionDropdownProps,
} from './more-action-dropdown'

export type Props = MoreActionDropdownProps & {
  buttonClassName?: string
  dropdownClassName?: string
  wrapperClassName?: string
}

/** 非表格行内场景的操作按钮组，超出 count 的操作收进三点更多。 */
export default function MoreActionButtonGroup({
  renderList = [],
  count = 2,
  disabled,
  className,
  contentClassName,
  buttonClassName,
  dropdownClassName,
  wrapperClassName,
}: Props) {
  const renderButtons = renderList.filter((item) => {
    const { isShow = true, action = 'hidden' } = item || {}

    if (item.code) {
      const { hasPermission } = useAuthButton(item.code)
      if (hasPermission && isShow) return true
      if (action === 'disable') return true
      return false
    }

    return isShow
  })

  const showBtns = renderButtons.slice(0, count).map((item, index) => {
    const btn = (
      <Button
        key={`${item.label}-${index}`}
        variant={item.variant || 'default'}
        disabled={disabled || item.disabled}
        className={cn(buttonClassName, item.className)}
        onClick={(event) => item.onClick?.(event)}
      >
        {item.label}
      </Button>
    )

    if (item.code) {
      return (
        <AuthButton
          key={`${item.label}-${index}`}
          code={item.code}
          action={item.action || 'hidden'}
        >
          {btn}
        </AuthButton>
      )
    }

    return btn
  })

  const moreBtns: MoreActionItem[] = renderButtons.slice(count)

  if (!showBtns.length && !moreBtns.length) return null

  return (
    <div className={cn('flex flex-wrap items-center gap-2', wrapperClassName)}>
      {showBtns}
      <MoreActionDropdown
        renderList={moreBtns}
        disabled={disabled}
        className={cn(dropdownClassName, className)}
        contentClassName={contentClassName}
      />
    </div>
  )
}
