import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/system/org-tree').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/org-tree/')({
  component: RouteComponent,
})

