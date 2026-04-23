import { startTransition, useEffect, useMemo, useState } from 'react'
import {
  Outlet,
  useLocation,
  useRouter,
  useRouterState,
} from '@tanstack/react-router'
import type { FileRoutesById } from '@/routeTree.gen'
import type { SysMenuTreeVO } from '@/servers'
import { SidebarInset, SidebarProvider } from '@gce/ui'
import { getCookie } from '@gce/sso-utils/cookies'
import { matchAllowedPath, normalizePath } from '@/lib/path-match'
import { cn, getMenuMeta } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { SkipToMain } from '@/components/common/skip-to-main'
import { AppSidebar } from '@/components/layout/app-sidebar'
import { Header } from './header'
import LayoutLoading from './layout-loading'
import { MobileSidebarTrigger } from './mobile-sidebar-trigger'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'
  const { isLoading: isAuthLoading, activeMenuTree } = useAuth()
  const router = useRouter()
  const pathname = useLocation({ select: (location) => location.pathname })
  const [cachedKeepAliveRouteIds, setCachedKeepAliveRouteIds] = useState<
    string[]
  >([]) // 缓存的 KeepAlive 路由 ID
  const activeRouteId = useRouterState({
    select: (state) =>
      state.matches[state.matches.length - 1]?.routeId as string | undefined,
  })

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
  // 当前路由信息
  const activeRoute = activeRouteId
    ? router.routesById[activeRouteId as keyof typeof router.routesById]
    : undefined
  // 当前路由的 meta 信息
  const activeRouteMeta = activeRoute?.options?.staticData as
    | { keepAlive?: boolean }
    | undefined
  const isActiveKeepAliveRoute = !!activeRouteMeta?.keepAlive // 当前路由是否需要 KeepAlive

  useEffect(() => {
    if (!activeRouteId || !isActiveKeepAliveRoute) return
    setCachedKeepAliveRouteIds((prev) =>
      prev.includes(activeRouteId) ? prev : [...prev, activeRouteId]
    )
  }, [activeRouteId, isActiveKeepAliveRoute])

  const renderedKeepAliveRouteIds = useMemo(() => {
    if (!activeRouteId || !isActiveKeepAliveRoute)
      return cachedKeepAliveRouteIds
    if (cachedKeepAliveRouteIds.includes(activeRouteId)) {
      return cachedKeepAliveRouteIds
    }
    return [...cachedKeepAliveRouteIds, activeRouteId]
  }, [activeRouteId, cachedKeepAliveRouteIds, isActiveKeepAliveRoute])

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
          {/* {!isFullScreen && <Header fixed />} */}
          <div className='flex flex-1  bg-[linear-gradient(180deg,#F7FAFF_1%,#FCFEFF_48.6%,#F6FAFF_99.02%)] dark:bg-[linear-gradient(0deg,#111_0%,#111_25%,#222_100%)]  dark:bg-background overflow-hidden' >
            {!isFullScreen && <AppSidebar />}
            <SidebarInset
              className={cn(
                // isFullScreen ? 'p-0' : 'px-8 py-6', //!不要动px-8 py-6这个，不要动。其它页面会根据这个padding距离设置margin负值，比如订阅详情页面
                isFullScreen ? 'p-0' : 'p-0', //!不要动px-8 py-6这个，不要动。其它页面会根据这个padding距离设置margin负值，比如订阅详情页面
                // Set content container, so we can use container queries
                '@container/content',
                // If layout is fixed, set the height
                // to 100svh to prevent overflow
                'has-[[data-layout=fixed]]:h-[calc(100svh-(var(--spacing)*14))]',

                // If layout is fixed and sidebar is inset,
                // set the height to 100svh - spacing (total margins) to prevent overflow
                'peer-data-[variant=inset]:has-[[data-layout=fixed]]:h-[calc(100svh-(var(--spacing)*4))]',

                'h-[100vh]! overflow-auto',

                'max-w-full mx-auto 3xl:max-w-[1920px] 4xl:max-w-[1920px] 5xl:max-w-[2560px]',
                'bg-transparent'
                // 'bg-[linear-gradient(180deg,#FCFDFE_0%,#F8FAFC_55%,#F3F6FA_100%)]'
              )}
              id='main-container'
            >
              <MobileSidebarTrigger visible={!isFullScreen} />
              {renderedKeepAliveRouteIds.map((routeId) => {
                const route = router.routesById[
                  routeId as keyof typeof router.routesById
                ] as any
                const Comp =
                  route?.options?.component ?? router.options.defaultComponent
                if (!Comp) return null
                const isActive = activeRouteId === routeId
                return (
                  <div
                    key={routeId}
                    className={isActive ? 'block h-full' : 'hidden'}
                  >
                    <Comp isFocus={isActive} />
                  </div>
                )
              })}
              {!isActiveKeepAliveRoute && (children ?? <Outlet />)}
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
