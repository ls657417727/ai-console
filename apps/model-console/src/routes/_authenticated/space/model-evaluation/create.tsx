import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const CreateEvaluationRoute = lazyRouteComponent(() =>
  import('@/features/space/model-evaluation/create').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  taskId: z.string().optional(),
  datasetId: z.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/model-evaluation/create'
)({
  component: CreateEvaluationRoute,
  validateSearch: searchSchema,
})
