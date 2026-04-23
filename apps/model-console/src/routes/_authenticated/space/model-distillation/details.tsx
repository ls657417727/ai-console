import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const SpaceModelDistillationDetailsRoute = lazyRouteComponent(() =>
  import('@/features/space/model-distillation/details').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  taskId: z.string(),
  tab: z.enum(['info', 'metric', 'log']).optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/model-distillation/details'
)({
  component: SpaceModelDistillationDetailsRoute,
  validateSearch: searchSchema,
})
