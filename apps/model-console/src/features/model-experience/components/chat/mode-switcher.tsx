import type { ReactNode } from 'react'
import { Button } from '@gce/ui'
import { cn } from '@/lib/utils'
import type { ChatPlaygroundMode } from './types'

export function ChatModeSwitcher({
  modes,
  renderMode,
}: {
  modes: ChatPlaygroundMode[]
  renderMode?: (mode: ChatPlaygroundMode) => ReactNode
}) {
  return (
    <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
      {modes.map((mode) => (
        <div key={mode.id}>
          {renderMode ? (
            renderMode(mode)
          ) : (
            <Button
              type='button'
              variant='ghost'
              size='default'
              disabled={mode.disabled}
              onClick={mode.onClick}
              className={cn(
                'flex h-auto w-full items-center gap-4 rounded-[8px] border px-4 py-2 text-left transition-all disabled:cursor-not-allowed disabled:opacity-60',
                mode.active
                  ? 'border-[#165dff] bg-gradient-to-r from-[#e5edfa] to-[rgba(255,255,255,0.6)] shadow-[0px_2px_12px_0px_rgba(27,77,187,0.16)] dark:from-[#253252] dark:to-[#1d2436] dark:shadow-none'
                  : 'border-transparent bg-gradient-to-r from-[#edeffc] to-[rgba(255,255,255,0.6)] hover:border-[#d5defd] dark:from-[#1e2434] dark:to-[#171d29]'
              )}
            >
              <div className='relative size-12 shrink-0'>{mode.icon}</div>
              <div className='flex min-w-0 flex-1 flex-col justify-center gap-1 leading-normal'>
                <div
                  className={cn(
                    'truncate text-[14px] font-medium',
                    mode.active ? 'text-[#5252ff]' : 'text-text-primary'
                  )}
                >
                  {mode.title}
                </div>
                {mode.description ? (
                  <div className='text-text-regular truncate text-[12px] font-normal'>
                    {mode.description}
                  </div>
                ) : null}
              </div>
            </Button>
          )}
        </div>
      ))}
    </div>
  )
}
