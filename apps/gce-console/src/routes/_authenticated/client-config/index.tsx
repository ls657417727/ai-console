import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'


const RouteComponent = lazyRouteComponent(() =>
  import('@/features/op-manage-center/client-config').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/client-config/')({
  component: RouteComponent,
})
