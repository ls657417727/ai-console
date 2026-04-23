import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const SpaceModelDistillationRoute = lazyRouteComponent(() =>
  import('@/features/space/model-distillation').then((mod) => ({
    default: mod.default,
  }))
)

export const Route = createFileRoute(
  '/_authenticated/space/model-distillation/'
)({
  component: SpaceModelDistillationRoute,
})
