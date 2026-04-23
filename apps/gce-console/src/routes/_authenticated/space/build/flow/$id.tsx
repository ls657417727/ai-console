import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const SpaceFlowRoute = lazyRouteComponent(() =>
  import('@/features/space/build/flow/index').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/build/flow/$id')({
  component: SpaceFlowRoute,
})
