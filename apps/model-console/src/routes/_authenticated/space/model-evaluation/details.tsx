import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const DetailsEvaluationRoute = lazyRouteComponent(() =>
  import('@/features/space/model-evaluation/details').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  taskId: z.string(),
})

export const Route = createFileRoute(
  '/_authenticated/space/model-evaluation/details'
)({
  component: DetailsEvaluationRoute,
  validateSearch: searchSchema,
})
