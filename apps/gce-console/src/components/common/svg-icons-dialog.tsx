import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  cn,
  ScrollArea,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import svgIconList from 'virtual:svg-icons-names'
import SvgIcon from './svg-icon'

export function SvgIconsDialog({ iconName = '' }: { iconName?: string }) {
  const [icon, setIcon] = useState<string>(iconName)
  const [open, setOpen] = useState(false)
  const { t } = useTranslation()
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant='outline' onClick={() => setOpen(true)}>
          {icon ? (
            <SvgIcon prefix='' name={icon} color='var(--primary)' />
          ) : (
            '选择按钮'
          )}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className='max-w-[800px]'>
        <AlertDialogHeader className='text-start'>
          <AlertDialogTitle>图标库</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>请选择需要的图标</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ScrollArea className='max-h-200 overflow-y-auto'>
          <div className='grid gap-1 md:grid-cols-8 lg:grid-cols-15'>
            {svgIconList?.map((iconItem: string) => (
              <Button
                key={iconItem}
                variant='outline'
                size='icon'
                onClick={() => {
                  setIcon(iconItem)
                  setOpen(false)
                }}
                className={cn(
                  iconItem === icon && 'bg-primary/5 border-primary',
                  'text-primary'
                )}
              >
                <SvgIcon prefix='' name={iconItem} color='var(--primary)' />
              </Button>
            ))}
          </div>
        </ScrollArea>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
