import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
const RouteComponent = lazyRouteComponent(() =>
  import('@/features/op-manage-center/sys-menu/sort').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/menu/sort/')({
  component: RouteComponent,
})
