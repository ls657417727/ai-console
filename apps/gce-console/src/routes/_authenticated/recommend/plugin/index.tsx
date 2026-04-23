import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

export const RecommendPluginRoute = lazyRouteComponent(() =>
  import('@/features/recommend/plugin').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/recommend/plugin/')({
  component: RecommendPluginRoute,
})
