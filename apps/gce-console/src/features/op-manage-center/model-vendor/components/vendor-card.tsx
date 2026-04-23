import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Button
} from '@gce/ui'
import { MoreHorizontal } from 'lucide-react'

import { cn, getImageUrlById } from '@/lib/utils'

import VendorPlaceholder from '@/assets/imgs/book-icon.png'
import type { ModelVendorResponse } from '../types'

interface VendorCardProps {
  vendor: ModelVendorResponse
  draggable?: boolean
  onEdit: (vendor: ModelVendorResponse) => void
  onDisable?: (vendor: ModelVendorResponse) => void
  onEnable?: (vendor: ModelVendorResponse) => void
  onDelete: (vendor: ModelVendorResponse) => void
}

export function VendorCard({
  vendor,
  draggable,
  onEdit,
  onDisable,
  onEnable,
  onDelete,
}: VendorCardProps) {
  const { t } = useTranslation()
  const sortable = useSortable({ id: vendor.id, disabled: !draggable })
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    sortable

  const [iconUrl, setIconUrl] = useState('')

  // Load icon URL
  useEffect(() => {
    const loadIcon = async () => {
      if (!vendor.icon) {
        setIconUrl('')
        return
      }
      const url = await getImageUrlById(vendor.icon)
      setIconUrl(url)
    }
    loadIcon()
  }, [vendor.icon])

  // Memoized styles for performance
  const style = useMemo(
    () => ({
      transform: CSS.Transform.toString(transform),
      transition: isDragging ? undefined : transition,
    }),
    [transform, transition, isDragging]
  )

  const handleMenuAction = useCallback(
    (action: 'edit' | 'disable' | 'enable' | 'delete') => {
      const actions = {
        edit: () => onEdit(vendor),
        disable: () => onDisable?.(vendor),
        enable: () => onEnable?.(vendor),
        delete: () => onDelete(vendor),
      }
      actions[action]()
    },
    [vendor, onEdit, onDisable, onEnable, onDelete]
  )

  const stopPropagation = useCallback(
    (event: React.PointerEvent | React.MouseEvent) => {
      event.stopPropagation()
    },
    []
  )

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group flex items-center gap-3 rounded-[10px] border border-border bg-background px-4 py-3 shadow-sm transition-shadow',
        draggable && 'cursor-grab active:cursor-grabbing',
        isDragging && 'opacity-70 shadow-md'
      )}
      {...attributes}
      {...listeners}
    >
      <div
        className={cn(
          'flex h-10 w-10 items-center justify-center rounded-[8px] border border-border bg-muted/40 overflow-hidden'
        )}
      >
        <img
          src={iconUrl || VendorPlaceholder}
          alt=''
          className='h-full w-full object-cover'
        />
      </div>
      <div className='flex-1 min-w-0'>
        <div className='text-base font-medium text-text-primary truncate'>
          {vendor.name || '-'}
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant='outline'
            size='icon-sm'
            onPointerDown={stopPropagation}
            onClick={stopPropagation}
          >
            <MoreHorizontal className='h-4 w-4' />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end'>
          <DropdownMenuItem onClick={() => handleMenuAction('edit')}>
            {t('common.edit')}
          </DropdownMenuItem>
          {onDisable && (
            <DropdownMenuItem onClick={() => handleMenuAction('disable')}>
              {t('common.disable')}
            </DropdownMenuItem>
          )}
          {onEnable && (
            <DropdownMenuItem onClick={() => handleMenuAction('enable')}>
              {t('common.enable')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => handleMenuAction('delete')}>
            {t('common.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
