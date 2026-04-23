import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const SpaceModelFineTuningRoute = lazyRouteComponent(() =>
  import('@/features/space/model-fine-tuning/details').then((mod) => ({
    default: mod.default,
  }))
)
const searchSchema = z.object({
  taskId: z.string(),
  tab: z.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/model-fine-tuning/details'
)({
  component: SpaceModelFineTuningRoute,
  validateSearch: searchSchema,
})
