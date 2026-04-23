import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const ModelVendorRoute = lazyRouteComponent(() =>
  import('@/features/op-manage-center/model-vendor').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/model-vendor/')({
  component: ModelVendorRoute,
})
