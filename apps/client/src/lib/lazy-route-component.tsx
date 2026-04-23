import { Suspense, lazy, type ComponentType } from 'react'
import type { AsyncRouteComponent } from '@tanstack/react-router'
import { GEmpty } from '@gce/ui'
import { Box } from 'lucide-react'

const isValidComponent = (value: unknown) => {
  if (!value) return false
  if (typeof value === 'function') return true
  if (typeof value === 'object' && '$$typeof' in (value as object)) return true
  return false
}

const SpinnerComponent = () => (
  <div className='flex h-full w-full items-center justify-center'>
    <GEmpty
      description='页面加载中...'
      icon={{ icon: () => <Box className='size-8 animate-bounce' /> }}
    ></GEmpty>
  </div>
)
type RouteComponent = AsyncRouteComponent<AliveRouteProps>
export function lazyRouteComponent<
  T extends Record<string, unknown> = Record<string, unknown>,
>(importer: () => Promise<{ default: RouteComponent }>): RouteComponent {
  const LazyComponent = lazy(async () => {
    try {
      // 1. 尝试执行动态导入
      const mod = await importer()

      // 2. 原有的组件查找逻辑
      const fallback =
        mod && typeof mod === 'object'
          ? Object.values(mod).find(isValidComponent)
          : undefined
      const component = isValidComponent(mod?.default) ? mod.default : fallback

      if (!component) {
        const keys = mod && typeof mod === 'object' ? Object.keys(mod) : []
        throw new Error(
          `lazyRouteComponent expects a React component as default export. Received keys: [${keys.join(', ')}]`
        )
      }

      return { default: component as RouteComponent }
    } catch (error: any) {
      // 3. 核心错误处理逻辑
      // 检查是否为模块加载失败（网络错误或资源404）
      if (
        error.message?.includes(
          'Failed to fetch dynamically imported module'
        ) ||
        error.message?.includes('error loading dynamically imported module') // 部分浏览器报错信息略有不同
      ) {
        console.warn('检测到新版本或模块加载失败，正在尝试刷新页面...', error)

        // 避免在某些极端情况下无限刷新，可以加个简单的标记
        const lastReload = sessionStorage.getItem('last-module-loader-reload')
        const now = Date.now()

        // 如果距离上次自动刷新超过 10 秒，则允许刷新
        if (!lastReload || now - parseInt(lastReload) > 10000) {
          sessionStorage.setItem('last-module-loader-reload', now.toString())
          window.location.reload()

          // 返回一个永远处于 pending 的 promise，防止抛出错误到控制台
          return new Promise(() => {}) as any
        }
      }

      // 如果不是模块加载失败，或者是频繁刷新的情况，则抛出错误给 ErrorBoundary
      throw error
    }
  })

  const LazyWrapper: RouteComponent = (props: any) => (
    <Suspense fallback={<SpinnerComponent />}>
      <LazyComponent {...props} />
    </Suspense>
  )

  return LazyWrapper
}
