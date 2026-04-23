import type { KeyboardEvent, ReactNode } from 'react'
import { Button, Textarea } from '@gce/ui'
import { LoaderCircle, Paperclip } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import sendingSvg from '@/assets/svgs/sending.svg'
import { cn } from '@/lib/utils'
import type { ChatPlaygroundComposerAction } from './types'

export function ChatComposer({
  prompt,
  onPromptChange,
  onPromptKeyDown,
  onSend,
  promptPlaceholder,
  composerHint,
  composerActions,
  attachmentLabel,
  onAttachmentClick,
  submitDisabled,
  composerDisabled = false,
  paramUpdating = false,
  composerLeading,
  composerTrailing,
  composerSendAction,
  composerFooterStart,
  composerFooterEnd,
  minHeight,
  classNames,
}: {
  prompt: string
  onPromptChange?: (value: string) => void
  onPromptKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  onSend?: () => void
  promptPlaceholder: string
  composerHint?: ReactNode
  composerActions: ChatPlaygroundComposerAction[]
  attachmentLabel: ReactNode
  onAttachmentClick?: () => void
  submitDisabled: boolean
  composerDisabled?: boolean
  paramUpdating?: boolean
  composerLeading?: ReactNode
  composerTrailing?: ReactNode
  composerSendAction?: ReactNode
  composerFooterStart?: ReactNode
  composerFooterEnd?: ReactNode
  minHeight?: number | string
  classNames?: {
    wrapper?: string
    card?: string
    textarea?: string
    footer?: string
  }
}) {
  const { t } = useTranslation()

  return (
    <div className={cn('border-b1 border-t px-3 py-3', classNames?.wrapper)}>
      <div
        className={cn(
          'border-b1 bg-background dark:bg-layout rounded-[10px] border px-3 py-3 shadow-[0px_2px_12px_0px_rgba(0,0,0,0.03)] transition-opacity duration-200 dark:shadow-none',
          (composerDisabled || paramUpdating) && 'opacity-75',
          classNames?.card
        )}
      >
        {composerHint ? (
          <div className='text-text-hint mb-3 text-[14px]'>{composerHint}</div>
        ) : null}
        {composerLeading}
        <Textarea
          value={prompt}
          onChange={(event) => onPromptChange?.(event.target.value)}
          onKeyDown={onPromptKeyDown}
          placeholder={promptPlaceholder}
          disabled={composerDisabled}
          style={{ minHeight }}
          className={cn(
            'text-text-primary placeholder:text-text-hint w-full resize-none border-0 bg-transparent p-0 text-[14px] leading-6 shadow-none outline-none focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-80',
            classNames?.textarea
          )}
        />
        {composerTrailing}
        <div
          className={cn(
            'mt-3 flex flex-wrap items-center justify-between gap-3',
            classNames?.footer
          )}
        >
          <div className='flex flex-wrap items-center gap-2'>
            {composerFooterStart}
            {composerActions.map((action) => (
              <Button
                key={action.id}
                type='button'
                variant={action.active ? 'secondary' : 'outline'}
                size='sm'
                disabled={composerDisabled || action.disabled}
                onClick={action.onClick}
                className={cn(
                  'inline-flex h-6 items-center gap-1 rounded-[4px] border px-3 text-[12px] transition-all hover:border-[#b9c8ff] hover:bg-[#eef3ff] hover:text-[#4f66ff] active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-[#253252]',
                  action.active
                    ? 'border-[#b9c8ff] bg-[#eef3ff] text-[#4f66ff] hover:border-[#98a6ff] hover:bg-[#e4eaff]'
                    : 'border-b1 bg-background dark:bg-layout text-text-primary'
                )}
              >
                {action.icon ? (
                  <span className='flex size-3.5 items-center justify-center'>
                    {action.icon}
                  </span>
                ) : null}
                <span>{action.label}</span>
              </Button>
            ))}
            {composerFooterEnd}
          </div>
          <div className='flex items-center gap-3'>
            {paramUpdating ? (
              <div className='text-text-regular inline-flex items-center gap-1 text-[12px]'>
                <LoaderCircle className='size-3.5 animate-spin' />
                <span>{t('page.modelExperience.message.paramUpdating')}</span>
              </div>
            ) : null}
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={onAttachmentClick}
              disabled={composerDisabled}
              className='text-text-primary inline-flex items-center gap-1 px-0 text-[12px] transition-colors hover:text-[#165dff] disabled:cursor-not-allowed disabled:opacity-60'
            >
              <Paperclip className='size-3.5' strokeWidth={2.2} />
              <span>{attachmentLabel}</span>
            </Button>
            {composerSendAction ?? (
              <Button
                type='button'
                onClick={onSend}
                disabled={submitDisabled || composerDisabled}
                className='flex size-7 items-center justify-center rounded-full border-0 bg-transparent p-0 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
              >
                <img src={sendingSvg} alt='Send' className='size-full' />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
