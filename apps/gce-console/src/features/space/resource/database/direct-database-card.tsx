import type { ExternalDatabaseListItem } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { Button } from '@gce/ui'
import { Database } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import MoreActionDropdown from '@/components/table/more-action-dropdown'
import { cn } from '@/lib/utils'
import { DB_TYPE_META, type DBTypeId } from './constants'

type DirectDatabaseCardProps = {
  data: ExternalDatabaseListItem
  onEdit?: () => void
  onDelete?: () => void
  onAnnotate?: () => void
  onSetting?: () => void
}

export default function DirectDatabaseCard({
  data,
  onEdit,
  onDelete,
  onAnnotate,
  onSetting,
}: DirectDatabaseCardProps) {
  const { t } = useTranslation('space')
  const [actionOpen, setActionOpen] = useState(false)
  const dbIcon = DB_TYPE_META[data.dbType as DBTypeId]?.icon

  return (
    <div
      className={cn(
        'group relative box-border flex min-h-[170px] w-full cursor-pointer flex-col justify-between overflow-hidden rounded-[8px] border border-[#e1e3ef] bg-white p-[16px] transition-all duration-300 hover:border-[#9091FF] hover:bg-[linear-gradient(180deg,#EBF0FF_0%,#FFF_100%)] hover:shadow-[0_2px_12px_0_rgba(27,77,187,0.16)] dark:border-b1 dark:bg-background dark:hover:bg-[linear-gradient(180deg,var(--layout)_0%,var(--background)_100%)]',
        actionOpen &&
        'border-[#9091FF] bg-[linear-gradient(180deg,#EBF0FF_0%,#FFF_100%)] shadow-[0_2px_12px_0_rgba(27,77,187,0.16)] dark:bg-[linear-gradient(180deg,var(--layout)_0%,var(--background)_100%)]'
      )}
    >
      <div className='flex flex-col gap-[16px]'>
        {/* Top Info */}
        <div className='flex w-full items-start justify-between'>
          <div className='flex max-w-[85%] items-center gap-[8px]'>
            <div className='flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[36px] border border-[#f2f3f5] bg-white dark:border-b1 dark:bg-layout'>
              {dbIcon ? (
                <img src={dbIcon} className='w-10' alt='' />
              ) : (
                <Database className='text-primary size-[20px]' />
              )}
            </div>
            <h1
              className='truncate text-[16px] font-medium text-[#22262b] dark:text-text-primary'
              title={data.name}
            >
              {data.name}
            </h1>
          </div>

          <div
            className={cn(
              'opacity-0 transition-opacity group-hover:opacity-100',
              actionOpen && 'opacity-100'
            )}
          >
            <MoreActionDropdown
              open={actionOpen}
              onOpenChange={setActionOpen}
              className='-mt-1 -mr-1 flex h-7 w-8 items-center justify-center rounded-[4px] border-none bg-[rgba(34,38,43,0.06)] px-0 py-0 shadow-none hover:bg-[rgba(34,38,43,0.1)]'
              contentClassName='min-w-[124px] rounded-[6px] p-1 shadow-md'
              renderList={[
                {
                  label: t('annotate'),
                  onClick: () => onAnnotate?.(),
                },
                {
                  label: t('openSettings'),
                  onClick: () => onSetting?.(),
                },
              ]}
            />
          </div>
        </div>

        {/* Middle Description */}
        <p className='line-clamp-2 h-[38px] text-[13px] leading-normal break-all text-[#5f6873] dark:text-text-regular'>
          {data.description || '-'}
        </p>
      </div>

      <div className='relative mt-[8px]'>
        {/* Normal Bottom Info */}
        <div className="flex h-[32px] items-end justify-between font-['PingFang_SC:Regular'] text-[12px] text-[#9399a1] transition-opacity group-hover:opacity-0 dark:text-text-regular">
          <span>{t('tableCount', { count: data.viewAndTableCount ?? 0 })}</span>
          <span>{t('savedAt', { time: data.updatedTime })}</span>
        </div>

        {/* Hover Bottom Buttons */}
        <div className='pointer-events-none absolute top-0 left-0 flex h-[32px] w-full gap-[12px] opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100'>
          <Button
            variant='outline'
            className='h-full flex-1 rounded-[4px] border border-[#e1e3ef] bg-[#fcfdfe] font-normal  hover:bg-[#f6f8fa]'
            onClick={(e) => {
              e.stopPropagation()
              onDelete?.()
            }}
          >
            {t('common.delete')}
          </Button>
          <Button
            className='h-full flex-1 rounded-[4px] border-none bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] font-normal text-white hover:opacity-90'
            onClick={(e) => {
              e.stopPropagation()
              onEdit?.()
            }}
          >
            {t('common.edit')}
          </Button>
        </div>
      </div>
    </div>
  )
}
