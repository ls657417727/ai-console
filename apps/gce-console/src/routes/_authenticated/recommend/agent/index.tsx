import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

export const RecommendAgentRoute = lazyRouteComponent(() =>
  import('@/features/recommend/agent').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/recommend/agent/')({
  component: RecommendAgentRoute,
})
