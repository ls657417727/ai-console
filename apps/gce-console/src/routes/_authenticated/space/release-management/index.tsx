import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const releaseManagementRoute = lazyRouteComponent(() =>
  import('@/features/space/release-management').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/release-management/')({
  component: releaseManagementRoute,
})
