import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/math/subscription/log-detail-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  taskId: z.coerce.string().optional(),
})

export const Route = createFileRoute('/_authenticated/math/subscription/log-detail/')({
  component: RouteComponent,
  validateSearch: searchSchema,
})

