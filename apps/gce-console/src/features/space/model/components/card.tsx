import { useEffect, useState } from 'react'
import { Button } from '@gce/ui'
import BookIcon from '@/assets/imgs/book-icon.png'
import { cn, getImageUrlById } from '@/lib/utils'
import { useTranslation } from 'react-i18next'

export type ModelCardTag = {
  label: string
  tone?: 'primary' | 'default'
}

type Props = {
  name: string
  description?: string
  tags?: ModelCardTag[]
  logoUrl?: string
  contextLength?: string
  updateTime?: string
  vendorIconUrl?: string
  vendorIconId?: string
  vendorName?: string
  actionLabel?: string
  className?: string
  onClick?: () => void
  onActionClick?: () => void
  onEditClick?: () => void
}

export default function ModelCard({
  name,
  description,
  tags = [],
  contextLength,
  updateTime,
  vendorIconUrl,
  vendorIconId,
  vendorName,
  actionLabel,
  className,
  onClick,
  onActionClick,
  onEditClick,
}: Props) {
  const [loadedVendorIconUrl, setLoadedVendorIconUrl] = useState('')
  const { t } = useTranslation('space')
  const viewLabel = actionLabel || t('model.viewDetail')
  const editLabel = t('model.edit')

  // Load vendor icon from icon ID
  useEffect(() => {
    if (vendorIconId) {
      const loadIcon = async () => {
        const url = await getImageUrlById(vendorIconId)
        setLoadedVendorIconUrl(url)
      }
      loadIcon()
    } else {
      setLoadedVendorIconUrl('')
    }
  }, [vendorIconId])

  const displayVendorIconUrl = vendorIconUrl || loadedVendorIconUrl

  return (
    <div
      className={cn(
        'group relative w-full rounded-[8px] border border-border bg-card p-4 transition-all',
        'hover:border-border hover:bg-gradient-to-b hover:from-primary/10 hover:to-background hover:shadow-sm',
        className
      )}
      onClick={onClick}
    >
      <div className='flex flex-col gap-4'>
        <div className='flex flex-col gap-2'>
          <div className='flex items-center gap-2'>
            <img
              src={displayVendorIconUrl || BookIcon}
              alt=''
              className='h-10 w-10 rounded-[6px] border border-border bg-muted object-cover'
            />
            <div className='flex flex-col gap-2'>
              <div className='text-[16px] font-medium text-text-primary'>{name}</div>
            </div>
          </div>
          {tags.length > 0 && (
            <div className='flex flex-wrap gap-2'>
              {tags.map((tag, index) => (
                <span
                  key={`${tag.label}-${index}`}
                  className={cn(
                    'rounded-sm px-2 py-[3px] text-[12px] leading-[1.4]',
                    tag.tone === 'primary'
                      ? 'bg-primary/10 text-primary'
                      : 'bg-muted text-foreground'
                  )}
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}
          <div className='line-clamp-2 text-sm leading-[1.4] text-muted-foreground h-10 mb-1'>
            {description}
          </div>
        </div>
        <div className='flex items-center justify-between text-[12px] leading-[1.4] text-muted-foreground transition-opacity group-hover:opacity-0'>
          <div className='flex items-center gap-2'>
            {contextLength && (
              <>
                <span>
                  {t('model.contextLength')}：{contextLength}
                </span>
                <span className='h-3 w-px bg-[rgba(0,0,0,0.1)]' />
              </>
            )}
            <span>
              {t('model.updatedAt', { time: updateTime })}
            </span>
          </div>
          {/* {displayVendorIconUrl && (
            <img
              src={displayVendorIconUrl}
              alt=''
              className='h-5 w-5 rounded-[3px] border border-border bg-muted object-cover'
            />
          )} */}
          <div>
            {
              vendorName
            }
          </div>
        </div>
        <div className='pointer-events-none absolute bottom-4 left-4 right-4 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100'>
          <div className='flex gap-2'>
            <Button
              className='w-1/2'
              variant='outline'
              onClick={(event) => {
                event.stopPropagation()
                onEditClick?.()
              }}
            >
              {editLabel}
            </Button>
            <Button
              className='w-1/2 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] hover:opacity-80 text-primary-foreground'
              onClick={(event) => {
                event.stopPropagation()
                onActionClick?.()
              }}
            >
              {viewLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
