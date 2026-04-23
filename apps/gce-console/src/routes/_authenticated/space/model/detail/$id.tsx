import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const SpaceModelDetailRoute = lazyRouteComponent(() =>
  import('@/features/space/model/detail').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/model/detail/$id')({
  component: SpaceModelDetailRoute,
})
