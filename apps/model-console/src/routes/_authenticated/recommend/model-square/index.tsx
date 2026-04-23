import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RecommendModelSquareRoute = lazyRouteComponent(() =>
  import('@/features/recommend/model-square').then((mod) => ({
    default: mod.default,
  }))
)

export const Route = createFileRoute('/_authenticated/recommend/model-square/')(
  {
    component: RecommendModelSquareRoute,
  }
)
