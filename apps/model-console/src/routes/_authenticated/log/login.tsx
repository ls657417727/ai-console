import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'


const RouteComponent = lazyRouteComponent(() =>
  import('@/features/system/log/components/login').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/log/login')({
  component: RouteComponent,
})
