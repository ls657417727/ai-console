import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/math/subscription').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  tab: z.enum(['QUALITY_QUERY', 'SCHEDULED_TASK']).optional(),
})

export const Route = createFileRoute('/_authenticated/math/subscription/')({
  component: RouteComponent,
  validateSearch: searchSchema,
})
