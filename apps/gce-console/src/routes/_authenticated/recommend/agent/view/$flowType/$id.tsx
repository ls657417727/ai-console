import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

export const RecommendAgentViewRoute = lazyRouteComponent(() =>
  import('@/features/recommend/agent/view-page').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/recommend/agent/view/$flowType/$id')({
  component: RecommendAgentViewRoute,
})
