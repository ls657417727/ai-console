import { Separator, SidebarTrigger } from '@gce/ui'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/hooks/use-mobile'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConfigDrawer } from '../config-drawer'
import { ProfileDropdown } from '../profile-dropdown'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Header({ className, fixed, children, ...props }: HeaderProps) {
  const isMobile = useIsMobile()
  return (
    <header
      className={cn(
        'z-50 h-14',
        fixed && 'header-fixed peer/header sticky top-0 w-[inherit]',
        fixed ? 'shadow' : 'shadow-none',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'bg-background relative flex h-full items-center p-4 pl-0 backdrop-blur-lg'
        )}
      >
        <div
          className={cn(
            isMobile ? 'hide' : 'w-(--sidebar-width)',
            'flex h-13 items-center justify-center'
          )}
        >
          <img className='h-12' src='/logo/logo-full.svg' alt='' />
        </div>
        <div className='ms-auto flex items-center space-x-4'>
          <Search />
          <ThemeSwitch />
          {!isMobile && <ConfigDrawer />}
          <ProfileDropdown />
        </div>
      </div>
    </header>
  )
}
