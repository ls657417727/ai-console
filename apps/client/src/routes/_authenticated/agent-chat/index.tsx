import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'


const RouteComponent = lazyRouteComponent(() =>
  import('@/features/agent-chat').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/agent-chat/')({
  component: RouteComponent,
})
