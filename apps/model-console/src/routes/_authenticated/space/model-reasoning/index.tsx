import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const SpaceModelReasoningRoute = lazyRouteComponent(() =>
  import('@/features/space/model-reasoning').then((mod) => ({
    default: mod.default,
  }))
)

export const Route = createFileRoute('/_authenticated/space/model-reasoning/')({
  component: SpaceModelReasoningRoute,
})
