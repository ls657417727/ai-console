import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
const RouteComponent = lazyRouteComponent(() =>
  import('@/features/math/log').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/math/log/')({
  component: RouteComponent,
})
