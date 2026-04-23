import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type AgentDefaultIconResponse } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

interface DefaultIconCardProps {
  icon: AgentDefaultIconResponse
  iconUrl: string
  size: string
  onDelete: (icon: AgentDefaultIconResponse) => void
}

export function DefaultIconCard({ icon, iconUrl, size, onDelete }: DefaultIconCardProps) {
  return (
    <div className='group flex flex-col items-center gap-2 transition-all'>
      <div className='relative flex items-center justify-center rounded-[12px] bg-muted/30'>
        {iconUrl ? (
          <img
            src={iconUrl}
            alt={icon.iconName}
            className='h-20 w-20 rounded-[10px] object-contain'
          />
        ) : (
          <div className='h-20 w-20 rounded-[10px] bg-muted' />
        )}
        <button
          type='button'
          onClick={() => onDelete(icon)}
          className={cn(
            'absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full border border-border',
            'bg-background text-destructive opacity-0 shadow-sm transition-opacity',
            'group-hover:opacity-100'
          )}
        >
          <X className='h-3.5 w-3.5' />
        </button>
      </div>
      <span className='text-xs text-muted-foreground'>{size}</span>
    </div>
  )
}
