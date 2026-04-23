import { AxiosError } from 'axios'
import { QueryClient, QueryCache } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { handleServerError } from '@/lib/handle-server-error'
import { getCurrentPathname, shouldSkipLoginRedirect } from '@/lib/public-routes'
import { getSafeRedirectTarget } from '@/lib/redirect'
import { routeTree } from './routeTree.gen'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (import.meta.env.DEV) console.log({ failureCount, error })

        if (failureCount >= 0 && import.meta.env.DEV) return false
        if (failureCount > 3 && import.meta.env.PROD) return false

        return !(
          error instanceof AxiosError &&
          [401, 403].includes(error.response?.status ?? 0)
        )
      },
      refetchOnWindowFocus: import.meta.env.PROD,
      staleTime: 60 * 1000, // 10s
    },
    mutations: {
      onError: (error) => {
        handleServerError(error)

        if (error instanceof AxiosError) {
          if (error.response?.status === 304) {
            toast.error('Content not modified!')
          }
        }
      },
    },
  },
  queryCache: new QueryCache({
    onError: (error) => {
      if (error instanceof AxiosError) {
        if (error.response?.status === 401) {
          const pathname = router.history.location.pathname || getCurrentPathname()
          if (shouldSkipLoginRedirect(pathname)) {
            return
          }
          toast.error('Session expired!')
          const redirect = getSafeRedirectTarget(
            `${router.history.location.href}`,
            { fallback: '/' }
          )
          router.navigate({ to: '/sign-in', search: { redirect } })
        }
        if (error.response?.status === 500) {
          toast.error('Internal Server Error!')
          router.navigate({ to: '/500' })
        }
        if (error.response?.status === 403) {
          toast.error('Access denied!')
          router.navigate({ to: '/403' })
        }
      }
    },
  }),
})

// 创建并导出 router 实例
export const router = createRouter({
  routeTree,
  context: { queryClient, auth: undefined! },
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
})

if (import.meta.hot) {
  import.meta.hot.accept('./routeTree.gen', (mod) => {
    if (!mod?.routeTree) return
    router.update({ routeTree: mod.routeTree, context: router.options.context })
    router.invalidate()
  })
}

// 注册类型
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
