import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const SpaceModelDistillationCreateRoute = lazyRouteComponent(() =>
  import('@/features/space/model-distillation/create').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  taskId: z.string().optional(),
  datasetId: z.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/model-distillation/create'
)({
  component: SpaceModelDistillationCreateRoute,
  validateSearch: searchSchema,
})
