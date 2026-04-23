import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const SpaceRoleRoute = lazyRouteComponent(() =>
  import('@/features/space/role').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/role/')({
  component: SpaceRoleRoute,
})
