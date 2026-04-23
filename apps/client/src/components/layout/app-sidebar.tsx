import { useEffect } from 'react'
import { Sidebar, SidebarContent, SidebarRail } from '@gce/ui'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useAuth } from '@/context/auth-provider'
import { useLayout } from '@/context/layout-provider'
import { isAllowedPath, normalizePath } from '@/lib/path-match'
import { NavGroup } from './nav-group'
import { AppSidebarSkeleton } from './app-sidebar-skeloton'
import Logo from './logo'
import { ProfileDropdown } from '../common/profile-dropdown'
import { WorkspaceHistoryList } from './workspace-history-list'
import NewChat from './new-chat'

export function AppSidebar() {
  const navigate = useNavigate()
  const pathname = useLocation({ select: (location) => location.pathname })
  const { collapsible, variant } = useLayout()
  const { activeMenuTree, isLoading, allowedPaths, menuPath, token } = useAuth()
  useEffect(() => {
    if (!token) return
    if (isLoading) return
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
  }, [token, menuPath, navigate, pathname, isLoading, allowedPaths])

  if (isLoading) {
    return (
      <AppSidebarSkeleton></AppSidebarSkeleton>
    )
  }
  return (
    <Sidebar collapsible={collapsible} variant={variant} boxClassName='bg-[linear-gradient(180deg,_#FFFFFF_0%,_#F6FAFF_100%)] dark:bg-[linear-gradient(180deg,_#222_0%,_#000_100%)] border-r' className=''>
      <Logo></Logo>
      <SidebarContent className='gap-0 gap-x-2'>
        <NewChat enabled={Boolean(token)} />
        {activeMenuTree.map((props) => (
          <NavGroup key={props.id || props.name} {...props} />
        ))}
        <WorkspaceHistoryList enabled={Boolean(token)} />
      </SidebarContent>
      <div className='flex justify-between items-center  pb-6 px-2'>
        <div className='flex items-center justify-between w-full'>
          <ProfileDropdown></ProfileDropdown>
          {/* <div>
            {!isCollapsed && <SidebarTrigger
              variant='outline'
              className={cn(
                'max-md:scale-125',
                isCollapsed && 'rotate-180'
              )}
            />}
          </div> */}
        </div>
      </div>
      {/* <SidebarRail /> */}
    </Sidebar>
  )
}
