import { useMemo, type MouseEvent, type PointerEvent } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Check, MoreHorizontal, PencilLine, ShieldOff, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@gce/ui'
import { cn } from '@/lib/utils'
import type { AgentSceneTagResponse } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

type SceneTagCardVariant = 'enabled' | 'disabled'

interface SceneTagCardProps {
  tag: AgentSceneTagResponse
  variant: SceneTagCardVariant
  draggable?: boolean
  onEdit: (tag: AgentSceneTagResponse) => void
  onDisable?: (tag: AgentSceneTagResponse) => void
  onEnable?: (tag: AgentSceneTagResponse) => void
  onDelete: (tag: AgentSceneTagResponse) => void
}

export function SceneTagCard({
  tag,
  variant,
  draggable = false,
  onEdit,
  onDisable,
  onEnable,
  onDelete,
}: SceneTagCardProps) {
  const sortable = useSortable({ id: tag.id, disabled: !draggable })
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = sortable
  const { t } = useTranslation()

  const style = useMemo(
    () => ({
      transform: CSS.Transform.toString(transform),
      transition: isDragging ? undefined : transition,
    }),
    [transform, transition, isDragging]
  )

  const stopPropagation = (event: MouseEvent | PointerEvent) => {
    event.stopPropagation()
  }

  const isEnabled = variant === 'enabled'

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'group flex items-center justify-between gap-3 rounded-[10px] border px-4 py-3 shadow-sm transition-shadow',
        isEnabled ? 'bg-background' : 'bg-muted/40 text-muted-foreground',
        draggable && 'cursor-grab active:cursor-grabbing',
        isDragging && 'opacity-70 shadow-md'
      )}
      {...(draggable ? { ...attributes, ...listeners } : {})}
    >
      <div className='min-w-0 text-sm font-medium truncate'>{tag.tagName}</div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type='button'
            onPointerDown={stopPropagation}
            onClick={stopPropagation}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-sm border border-transparent text-muted-foreground transition-colors',
              isEnabled
                ? 'opacity-0 group-hover:opacity-100 hover:bg-muted/60'
                : 'opacity-100 hover:bg-muted/60'
            )}
          >
            {isEnabled ? <MoreHorizontal className='h-4 w-4' /> : <PencilLine className='h-4 w-4' />}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' onClick={stopPropagation}>
          {isEnabled ? (
            <DropdownMenuItem onClick={() => onDisable?.(tag)}>
              <ShieldOff className='mr-2 h-4 w-4' />
              {t('common.disable')}
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => onEnable?.(tag)}>
              <Check className='mr-2 h-4 w-4' />
              {t('common.enable')}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => onEdit(tag)}>
            <PencilLine className='mr-2 h-4 w-4' />
            {t('common.edit')}
          </DropdownMenuItem>
          <DropdownMenuItem className='text-destructive' onClick={() => onDelete(tag)}>
            <Trash2 className='mr-2 h-4 w-4' />
            {t('common.delete')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
