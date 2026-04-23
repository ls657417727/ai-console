import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'


const RouteComponent = lazyRouteComponent(() =>
  import('@/features/system/team-space').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/team-space/')({
  component: RouteComponent,
})

