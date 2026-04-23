import { Outlet, useLocation  } from '@tanstack/react-router'
import { SidebarInset, SidebarProvider } from '@gce/ui'
import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { SkipToMain } from '@/components/skip-to-main'
import { Header } from './header'


type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout(p: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  // 获取当前 location 信息
  const location = useLocation()

  const currentPath = location.pathname
  const isNotFullscreen = !['/creative-space'].includes(currentPath)
  return (
    <SearchProvider>
      <LayoutProvider>
        <SidebarProvider defaultOpen={defaultOpen} className='flex flex-col'>
          <SkipToMain />
          {isNotFullscreen && <Header fixed />}
          <div className='flex flex-1'>
            <SidebarInset
              className={cn(
                // Set content container, so we can use container queries
                '@container/content',

                // If layout is fixed, set the height
                // to 100svh to prevent overflow
                'has-[[data-layout=fixed]]:h-[calc(100svh-(var(--spacing)*14))]',

                // If layout is fixed and sidebar is inset,
                // set the height to 100svh - spacing (total margins) to prevent overflow
                'peer-data-[variant=inset]:has-[[data-layout=fixed]]:h-[calc(100svh-(var(--spacing)*4))]'
              )}
            >
              {p.children ?? <Outlet />}
            </SidebarInset>
          </div>
        </SidebarProvider>
      </LayoutProvider>
    </SearchProvider>
  )
}
