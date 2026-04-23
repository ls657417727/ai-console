import { useEffect } from 'react'
import { ScrollArea, Sidebar, SidebarContent, SidebarHeader, SidebarRail } from '@gce/ui'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useAuth } from '@/context/auth-provider'
import { useLayout } from '@/context/layout-provider'
import { useIsMobile } from '@/hooks/use-mobile'
import { isAllowedPath, normalizePath } from '@/lib/path-match'
import { NavGroup } from './nav-group'
import { TeamSwitcher } from './team-switcher'
import logo from '@/assets/imgs/logo.png'

export function AppSidebar() {
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })
  const isMobile = useIsMobile()
  const { collapsible, variant } = useLayout()
  const { activeMenuTree, isLoading, spaceList, allowedPaths, menuPath, activeSpace, token } = useAuth()

  useEffect(() => {
    if (!token) return
    if (isLoading) return
    if (!activeSpace?.id) return
    const currentPath = normalizePath(pathname)
    console.log('currentPath', currentPath)
    const canAccess = isAllowedPath(currentPath, allowedPaths)
    console.log('allowedPaths.includes(currentPath)', canAccess)
    if (canAccess) return

    const fallback = menuPath[0]
    if (fallback && fallback !== currentPath) {
      navigate({ to: fallback, replace: true })
      return
    }
    if (!fallback) {
      navigate({ to: '/401', replace: true })
    }
  }, [token, activeSpace?.id, menuPath, navigate, pathname, isLoading])

  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <div className='flex h-15 w-(--sidebar-width) items-center pl-2'>
        {isMobile && <img className='h-10' src={logo} alt='' />}
      </div>
      {
        spaceList.length > 0 &&
        <SidebarHeader>
          <TeamSwitcher />
        </SidebarHeader>
      }
      <SidebarContent className='overflow-hidden gap-0 gap-x-2 pb-4'>
        <ScrollArea
          type='always'
          className='gce-sidebar-scroll-area h-full group-data-[collapsible=icon]:[&_[data-orientation=vertical]]:hidden'
        >
          {activeMenuTree.map((props) => (
            <NavGroup key={props.id || props.name} {...props} />
          ))}
        </ScrollArea>
      </SidebarContent>
      {/* <SidebarRail /> */}
    </Sidebar>
  )
}
