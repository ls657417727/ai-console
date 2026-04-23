import { Check, Languages } from 'lucide-react'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { languages } from '@/i18n'

export function LanguageSwitch() {
  const { i18n } = useTranslation()
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language

  const changeLanguage = (lng: string) => {
    i18n.changeLanguage(lng)
  }

  const activeLabel =
    languages.find((lang) => currentLanguage?.startsWith(lang.value))?.label ??
    currentLanguage?.toUpperCase() ??
    'EN'

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          size='sm'
          className='h-9 gap-2 rounded-full px-3 font-medium'
        >
          <Languages className='size-[1.05rem]' />
          <span className='leading-none'>{activeLabel}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        {languages.map((language) => {
          const isActive = currentLanguage?.startsWith(language.value)
          return (
            <DropdownMenuItem
              key={language.value}
              onClick={() => changeLanguage(language.value)}
            >
              <span>{language.label}</span>
              <Check
                size={14}
                className={cn('ms-auto', !isActive && 'opacity-0')}
              />
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
