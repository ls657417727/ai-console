import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const TagTypeRoute = lazyRouteComponent(() =>
  import('@/features/system/tag-type').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/tag-type/')({
  component: TagTypeRoute,
})
