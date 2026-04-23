import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/user-center').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/user-center/')({
  component: RouteComponent,
})
