import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const AgentVendorRoute = lazyRouteComponent(() =>
  import('@/features/op-manage-center/agent-vendor').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/agent-vendor/')({
  component: AgentVendorRoute,
})
