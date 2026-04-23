import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'


const RouteComponent = lazyRouteComponent(() =>
  import('@/features/knowledge/demo-dashboard').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/demo-test/')({
  component: RouteComponent,
})
