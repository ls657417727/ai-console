import { cn } from '@/lib/utils'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@gce/ui/components/alert-dialog'
import { Button } from '@gce/ui/components/button'
import { Spinner } from '@gce/ui/components/spinner'
import { t } from 'i18next'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  disabled?: boolean
  desc: React.JSX.Element | string
  cancelBtnText?: React.ReactNode
  confirmText?: React.ReactNode
  secondaryActionText?: React.ReactNode
  destructive?: boolean
  secondaryActionDestructive?: boolean
  handleConfirm: () => void
  handleSecondaryAction?: () => void
  isLoading?: boolean
  secondaryActionLoading?: boolean
  className?: string
  children?: React.ReactNode
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  const {
    title,
    desc,
    children,
    className,
    confirmText,
    cancelBtnText,
    secondaryActionText,
    destructive,
    secondaryActionDestructive,
    isLoading,
    secondaryActionLoading,
    disabled = false,
    handleConfirm,
    handleSecondaryAction,
    ...actions
  } = props
  return (
    <AlertDialog {...actions}>
      <AlertDialogContent className={cn("sm:max-w-sm", className && className)}>
        <AlertDialogHeader className='text-start'>
          <AlertDialogTitle>
            <div className='flex items-center'>
              {/* <AlertCircleIcon size="20" className="mr-2 text-error" /> */}
              <p>{title}</p>
            </div>
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{desc}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading || secondaryActionLoading}>
            {cancelBtnText ?? t('common.cancel')}
          </AlertDialogCancel>
          {secondaryActionText ? (
            <Button
              variant={secondaryActionDestructive ? 'destructive' : 'outline'}
              onClick={handleSecondaryAction}
              disabled={disabled || isLoading || secondaryActionLoading}
            >
              {secondaryActionLoading && <Spinner />}
              {secondaryActionText}
            </Button>
          ) : null}
          <Button
            variant={destructive ? 'destructive' : 'default'}
            onClick={handleConfirm}
            disabled={disabled || isLoading || secondaryActionLoading}
          >
            {isLoading && <Spinner />}
            {confirmText ?? t('common.confirm')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
