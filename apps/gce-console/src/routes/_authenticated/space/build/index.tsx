import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const SpaceBuildRoute = lazyRouteComponent(() =>
  import('@/features/space/build').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/build/')({
  component: SpaceBuildRoute,
  validateSearch: z.object({
    actionType: z.string().optional(),
    createMethod: z.string().optional(),
  }),
})
