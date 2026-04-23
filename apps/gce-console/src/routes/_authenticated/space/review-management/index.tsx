import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const reviewManagementRoute = lazyRouteComponent(() =>
  import('@/features/space/review-management').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/review-management/')({
  component: reviewManagementRoute,
})
