import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const SpaceMyModelDetailsRoute = lazyRouteComponent(() =>
  import('@/features/space/my-model/details').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  modelId: z.string(),
})

export const Route = createFileRoute('/_authenticated/space/my-model/details')({
  component: SpaceMyModelDetailsRoute,
  validateSearch: searchSchema,
})
