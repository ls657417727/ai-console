import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const SpaceModelEvaluationRoute = lazyRouteComponent(() =>
  import('@/features/space/model-evaluation').then((mod) => ({
    default: mod.default,
  }))
)

export const Route = createFileRoute('/_authenticated/space/model-evaluation/')(
  {
    component: SpaceModelEvaluationRoute,
  }
)
