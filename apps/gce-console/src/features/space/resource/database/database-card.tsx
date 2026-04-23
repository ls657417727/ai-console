import type { GetSpaceDatabaseDetail } from '@/servers'
import { Button } from '@gce/ui'
import { Database } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const formatBytes = (size?: number) => {
  if (!size || size <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = size
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return `${value.toFixed(2)} ${units[index]}`
}

type DatabaseCardProps = {
  data: GetSpaceDatabaseDetail
  onEdit?: () => void
  onDelete?: () => void
}

export default function DatabaseCard({
  data,
  onEdit,
  onDelete,
}: DatabaseCardProps) {
  const { t } = useTranslation('space')

  return (
    <div className='group from-primary/10 via-background to-card border-border relative box-border h-[190px] w-full overflow-hidden rounded-[8px] border bg-gradient-to-br p-[16px] shadow-sm'>
      <div className='relative flex h-full w-full flex-col justify-between overflow-hidden'>
        <div className='flex h-full flex-col justify-between gap-2'>
          <div className='flex flex-col'>
            <div className='flex items-center gap-2'>
              <div className='bg-primary/10 flex h-[40px] w-[40px] items-center justify-center rounded'>
                <Database className='text-primary size-5' />
              </div>
              <div className='flex flex-col items-start justify-between'>
                <h1 className='text-text-primary text-[16px] font-medium'>
                  {data.name}
                </h1>
              </div>
            </div>
            <p className='text-text-regular line-clamp-2 h-[35px] text-[12px]'>
              {data.description || '-'}
            </p>
          </div>
          <div className='text-text-regular flex items-center gap-4 text-[12px] group-hover:opacity-0'>
            <span>{t('dataCount', { count: data.dataCount ?? 0 })}</span>
            <span>{t('dataSize', { size: formatBytes(data.dataSize) })}</span>
          </div>
        </div>
        <div className='absolute bottom-0 flex w-full gap-3 opacity-0 group-hover:opacity-100'>
          <Button
            className='flex-1 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]'
            onClick={onEdit}
          >
            {t('edit')}
          </Button>
          <Button className='flex-1' variant='outline' onClick={onDelete}>
            {t('delete')}
          </Button>
        </div>
      </div>
    </div>
  )
}
