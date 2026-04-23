import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/system/dict/dict-type').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/sys-dict/')({
  component: RouteComponent,
})

