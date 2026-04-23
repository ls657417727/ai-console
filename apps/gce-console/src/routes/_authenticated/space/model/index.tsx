import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const SpaceModelRoute = lazyRouteComponent(() =>
  import('@/features/space/model').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/model/')({
  component: SpaceModelRoute,
})
