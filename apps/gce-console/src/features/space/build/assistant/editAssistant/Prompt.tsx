import { useEffect, useState } from 'react'
import { Button, Dialog, DialogTrigger, Textarea } from '@gce/ui'
import { Settings2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAssistantStore } from '../assistant-store'
import AutoPromptDialog from './AutoPromptDialog'

export default function Prompt() {
  const { t } = useTranslation('flow')
  const { assistantState, dispatchAssistant } = useAssistantStore()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if ((window as any).assistantCreate && assistantState.prompt) {
      setOpen(true)
      delete (window as any).assistantCreate
    }
  }, [assistantState.prompt])

  return (
    <div id="assistant-prompt" className="hidden h-full w-[50%] flex-col overflow-y-auto border-r border-border bg-background-main-content p-4 py-5 md:flex">
      <div className="flex items-center justify-between">
        <span className="text-base font-medium leading-none text-foreground">{t('build.assistantPortrait')}</span>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-gradient-to-r from-[#3388ff] to-[#b168ff] text-white hover:opacity-90 gap-1 h-8 rounded-md px-3 border-0 transition-opacity">
              <Settings2 className="h-4 w-4" />
              {t('build.automaticOptimization')}
            </Button>
          </DialogTrigger>
          {open && <AutoPromptDialog onOpenChange={setOpen} />}
        </Dialog>
      </div>
      <Textarea
        className="mt-4 h-full flex-1 resize-none rounded-xl border border-border bg-layout p-4 text-[15px] leading-relaxed text-foreground shadow-none transition-colors placeholder:text-text-hint focus-visible:bg-background-main-content focus-visible:ring-1 focus-visible:ring-primary/20"
        value={assistantState.prompt}
        placeholder={t('prompt')}
        onChange={(event) => dispatchAssistant('prompt', { prompt: event.target.value })}
      />
    </div>
  )
}
