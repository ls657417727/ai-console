import { Atom } from 'lucide-react'
import { useTranslation } from 'react-i18next'

export default function SelectSpacePlaceholder() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-1 items-center justify-center bg-muted/20 rounded-sm min-h-[320px]">
      <div className="rounded-xl px-8 py-10 text-center flex flex-col items-center gap-3 max-w-xl">
        <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
          <Atom className="h-6 w-6" />
        </div>
        <div className="text-base font-medium text-foreground">{t('page.space.pleaseSelectSpaceAfterView')}</div>
      </div>
    </div>
  )
}
