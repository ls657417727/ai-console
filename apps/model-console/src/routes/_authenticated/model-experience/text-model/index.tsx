import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const ModelExperienceTextModelRoute = lazyRouteComponent(() =>
  import('@/features/model-experience/text-model').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  modelId: z.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/model-experience/text-model/'
)({
  component: ModelExperienceTextModelRoute,
  validateSearch: searchSchema,
})
