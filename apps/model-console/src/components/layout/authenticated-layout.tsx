import { Outlet, useLocation, useRouter } from '@tanstack/react-router'
import { SidebarInset, SidebarProvider } from '@gce/ui'
import { getCookie } from '@gce/sso-utils/cookies'
import { cn, getMenuMeta } from '@/lib/utils'
import { matchAllowedPath, normalizePath } from '@/lib/path-match'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { SkipToMain } from '@/components/common/skip-to-main'
import { Header } from './header'
import { useAuth } from '@/context/auth-provider'
import { startTransition, useEffect, useMemo, useState } from 'react'
import LayoutLoading from './layout-loading'
import type { SysMenuTreeVO } from '@/servers'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  const { isLoading: isAuthLoading, activeMenuTree } = useAuth()
  const router = useRouter()
  const pathname = useLocation({ select: (location) => location.pathname })

  // 默认为 false，表示“路由还没准备好”
  // 只有当 Auth 加载完，且 Router Invalidate 也执行完后，才变为 true
  const [isRouterReady, setIsRouterReady] = useState(false)

  useEffect(() => {
    // 1. 如果 Auth 还在加载，不 Ready
    if (isAuthLoading) return

    // 2. Auth 加载完了，开始通知 Router 重新检查 (运行 beforeLoad)
    // invalidate() 返回一个 Promise
    router.invalidate().finally(() => {
      // 3. 只有当 invalidate 完成后（如果没有被 redirect 打断），才允许渲染界面
      startTransition(() => {
        setIsRouterReady(true)
      })
    })
  }, [isAuthLoading, router])

  const normalizedPath = normalizePath(pathname)
  const currentMenu = useMemo(
    () => findMenuByPath(activeMenuTree as MenuTreeNode[], normalizedPath),
    [activeMenuTree, normalizedPath]
  )
  const isFullScreen = !!(currentMenu && getMenuMeta(currentMenu).fullScreen)
  const showLoading = isAuthLoading || !isRouterReady
  if (showLoading) {
    return <LayoutLoading></LayoutLoading>
  }
  return (
    <SearchProvider>
      <LayoutProvider>
        <SidebarProvider defaultOpen={defaultOpen} className='flex flex-col'>
          <SkipToMain />
          {!isFullScreen && <Header fixed />}
          <div className='flex flex-1'>
            {!isFullScreen && <AppSidebar />}
            <SidebarInset
              className={cn(
                isFullScreen ? 'p-0' : 'px-4 py-3',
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
              {children ?? <Outlet />}
            </SidebarInset>
          </div>
        </SidebarProvider>
      </LayoutProvider>
    </SearchProvider>
  )
}

type MenuTreeNode = SysMenuTreeVO & { children?: MenuTreeNode[] }

const findMenuByPath = (
  menus: MenuTreeNode[],
  targetPath: string
): MenuTreeNode | undefined => {
  for (const item of menus) {
    const itemPath = item.linkUrl || ''
    if (itemPath && matchAllowedPath(targetPath, itemPath)) return item
    if (item.children?.length) {
      const found = findMenuByPath(item.children as MenuTreeNode[], targetPath)
      if (found) return found
    }
  }
  return undefined
}
