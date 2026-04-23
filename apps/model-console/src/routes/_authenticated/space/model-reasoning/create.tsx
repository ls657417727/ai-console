import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const SpaceModelReasoningRoute = lazyRouteComponent(() =>
  import('@/features/space/model-reasoning/create').then((mod) => ({
    default: mod.default,
  }))
)
const searchSchema = z.object({
  taskId: z.string().optional(),
  datasetId: z.string().optional(),
})
export const Route = createFileRoute(
  '/_authenticated/space/model-reasoning/create'
)({
  component: SpaceModelReasoningRoute,
  validateSearch: searchSchema,
})
