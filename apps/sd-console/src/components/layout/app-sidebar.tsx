import { Sidebar, SidebarContent, SidebarRail } from '@gce/ui'
import { useLayout } from '@/context/layout-provider'
import { useIsMobile } from '@/hooks/use-mobile'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'

export function AppSidebar() {
  const isMobile = useIsMobile()
  const { collapsible, variant } = useLayout()

  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <div className='flex h-15 w-(--sidebar-width) items-center pl-2'>
        {isMobile && <img className='h-10' src='/logo/logo-full.svg' alt='' />}
      </div>
      <SidebarContent className='gap-0 gap-x-2'>
        {sidebarData.navGroups.map((props) => (
          <NavGroup key={props.name} {...props} />
        ))}
      </SidebarContent>
      {/* <SidebarFooter>
        <NavUser />
      </SidebarFooter> */}
      <SidebarRail />
    </Sidebar>
  )
}
