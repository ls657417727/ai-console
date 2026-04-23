import { Button, Dialog, DialogContent, DialogFooter } from '@gce/ui'
import { useTranslation } from 'react-i18next'

interface DatabaseOpenSettingsConfirmDialogProps {
  open: boolean
  mode: 'enable' | 'disable'
  view?: { id: string; name: string } | null
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export default function DatabaseOpenSettingsConfirmDialog({
  open,
  mode,
  view,
  onOpenChange,
  onConfirm,
}: DatabaseOpenSettingsConfirmDialogProps) {
  const { t } = useTranslation('space')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        close={false}
        className='w-[360px] gap-0 rounded-[12px] border-[#EAECF0] p-0 sm:max-w-[360px] dark:border-b1 dark:bg-background'
      >
        <div className='px-8 pt-9 pb-12 text-center text-[16px] leading-[28px] text-[#344054] dark:text-text-primary'>
          {mode === 'enable'
            ? t('databaseOpenSettings.enableConfirm', {
                name: view?.name || '',
              })
            : t('databaseOpenSettings.disableConfirm', {
                name: view?.name || '',
              })}
        </div>
        <DialogFooter className='border-t border-[#EAECF0] px-6 py-4 sm:flex-row sm:justify-end sm:space-x-3 dark:border-b1'>
          <Button
            variant='outline'
            className='h-10 rounded-[8px] border-[#D0D5DD] px-5 text-[16px] text-[#344054]'
            onClick={() => onOpenChange(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button
            className='h-10 rounded-[8px] bg-[#2F6BFF] px-5 text-[16px] hover:bg-[#1D4ED8]'
            onClick={onConfirm}
          >
            {t('common.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
