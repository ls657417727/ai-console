import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'


const RouteComponent = lazyRouteComponent(() =>
  import('@/features/chat-history').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/chat-history/')({
  component: RouteComponent,
})
