import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/math/subscription/detail').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  taskId: z.coerce.string().optional(),
  messageId: z.coerce.number().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/math/subscription/detail/'
)({
  component: RouteComponent,
  validateSearch: searchSchema,
})
