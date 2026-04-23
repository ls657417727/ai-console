import { useNavigate, type NavigateOptions } from '@tanstack/react-router'
import { Button } from '@gce/ui'
import { ArrowLeftIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  title?: string
  path: NavigateOptions
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

export function NavHeader({
  path,
  title,
  className,
  fixed,
  children,
  ...props
}: HeaderProps) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  return (
    <header
      className={cn(
        'z-40 h-12 shadow-none',
        fixed && 'header-fixed peer/header sticky top-14 w-[inherit]',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'relative flex h-full items-center gap-3 p-4 sm:gap-4',
          fixed &&
            'after:bg-background/20 after:absolute after:inset-0 after:-z-10 after:backdrop-blur-lg'
        )}
      >
        <Button
          variant='outline'
          size='icon-sm'
          className='rounded-full'
          aria-label='Go Back'
          onClick={() => navigate({ replace: true, ...path })}
        >
          <ArrowLeftIcon className='text-muted-foreground' />
        </Button>
        <span className='text-muted-foreground'>{title || t('back')}</span>
        {children}
      </div>
    </header>
  )
}
