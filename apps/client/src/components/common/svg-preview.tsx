import {
  Button,
  cn,
} from '@gce/ui'
import svgIconList from 'virtual:svg-icons-names'
import SvgIcon from './svg-icon'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

export function SvgPreview({ iconName = '' }: { iconName?: string }) {
  const [icon, setIcon] = useState<string>(iconName)
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()
  return (
    <div className='grid gap-1 md:grid-cols-8 lg:grid-cols-15'>
      {svgIconList?.map((iconItem: string) => (
        <Button
          key={iconItem}
          variant='outline'
          size='icon'
          title={iconItem}
          onClick={() => {
            setIcon(iconItem)
            setOpen(false)
          }}
          className={cn(
            iconItem === icon && 'bg-primary/5 border-primary',
            'text-primary'
          )}
        >
          <SvgIcon prefix='' name={iconItem} />
        </Button>
      ))}
    </div>
  )
}
