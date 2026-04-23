import { Button } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import type { DatabaseOpenSettingsViewItem } from '../types'

interface DatabaseOpenSettingsListItemProps {
  view: DatabaseOpenSettingsViewItem
  onOpenDetailSettings: (view: DatabaseOpenSettingsViewItem) => void
  onToggleOpenQuery: (view: DatabaseOpenSettingsViewItem) => void
}

export default function DatabaseOpenSettingsListItem({
  view,
  onOpenDetailSettings,
  onToggleOpenQuery,
}: DatabaseOpenSettingsListItemProps) {
  const { t } = useTranslation('space')

  return (
    <div className='flex flex-col gap-4 rounded-[16px] border border-[#D9E2F2] bg-white px-5 py-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] xl:flex-row xl:items-center xl:justify-between'>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-center gap-3'>
          <div className='truncate text-[18px] font-semibold text-[#1D2939]'>
            {view.name}
          </div>
          <span className='inline-flex items-center rounded-[8px] bg-[#FFF4D9] px-3 py-1 text-[14px] font-medium text-[#F59E0B]'>
            {t('databaseOpenSettings.viewTag')}
          </span>
        </div>
        <div className='mt-2 text-[15px] text-[#667085]'>
          {view.description}
        </div>
      </div>

      <div className='flex shrink-0 flex-wrap items-center gap-4'>
        <Button
          className='h-11 min-w-[132px] rounded-[8px] bg-[#2F6BFF] px-5 text-[16px] hover:bg-[#1D4ED8]'
          onClick={() => onOpenDetailSettings(view)}
        >
          {t('databaseOpenSettings.detailSettings')}
        </Button>
        {view.openQuery ? (
          <Button
            variant='outline'
            className='h-11 min-w-[132px] rounded-[8px] border-[#D0D5DD] bg-[#F9FAFB] px-5 text-[16px] text-[#344054] hover:bg-[#F2F4F7]'
            onClick={() => onToggleOpenQuery(view)}
          >
            {t('databaseAnnotation.disableQuery')}
          </Button>
        ) : (
          <Button
            className='h-11 min-w-[132px] rounded-[8px] bg-[#2F6BFF] px-5 text-[16px] hover:bg-[#1D4ED8]'
            onClick={() => onToggleOpenQuery(view)}
          >
            {t('databaseAnnotation.enableQuery')}
          </Button>
        )}
      </div>
    </div>
  )
}
