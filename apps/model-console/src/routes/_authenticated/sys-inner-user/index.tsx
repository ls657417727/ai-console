import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
const RouteComponent = lazyRouteComponent(() =>
  import('@/features/op-manage-center/sys-user/inner-user').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/sys-inner-user/')({
  component: RouteComponent,
})
