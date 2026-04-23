import { Separator, SidebarTrigger, useSidebar } from '@gce/ui'
import { cn } from '@/lib/utils'
import { useIsMobile } from '@/hooks/use-mobile'
import { LanguageSwitch } from '@/components/common/language-switch'
import { ThemeSwitch } from '@/components/common/theme-switch'
import { ConfigDrawer } from '../common/config-drawer'
import { ProfileDropdown } from '../common/profile-dropdown'
import { Search } from '../common/search'
import logo from '@/assets/imgs/logo.png'
import Logo from './logo'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Header({ className, fixed, children, ...props }: HeaderProps) {
  const isMobile = useIsMobile()
  const { state } = useSidebar()
  const isCollapsed = !isMobile && state === 'collapsed'
  const transitionClass = "transition-[width] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]";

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
        <Logo></Logo>
        <Separator orientation='vertical' className='mr-3 h-6 relative left-[-1px]' />
        <SidebarTrigger
          variant='outline'
          className={cn(
            'max-md:scale-125',
            isCollapsed && 'rotate-180'
          )}
        />
        <div className='ms-auto flex items-center space-x-4'>
          <Search />
          <LanguageSwitch />
          <ThemeSwitch />
          {!isMobile && <ConfigDrawer />}
          <ProfileDropdown />
        </div>
      </div>
    </header>
  )
}
