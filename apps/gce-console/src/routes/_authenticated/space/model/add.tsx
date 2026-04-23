import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const SpaceModelAddRoute = lazyRouteComponent(() =>
  import('@/features/space/model/add').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/model/add')({
  component: SpaceModelAddRoute,
})
