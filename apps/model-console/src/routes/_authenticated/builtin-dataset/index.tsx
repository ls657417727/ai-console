import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/op-manage-center/builtin-dataset').then((mod) => ({
    default: mod.default,
  }))
)
export const Route = createFileRoute('/_authenticated/builtin-dataset/')({
  component: RouteComponent,
})
