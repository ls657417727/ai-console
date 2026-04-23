import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const SpaceResourceRoute = lazyRouteComponent(() =>
  import('@/features/space/resource').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  type: z.coerce.string().optional(),
  tab: z.coerce.string().optional(),
})

export const Route = createFileRoute('/_authenticated/space/resource/')({
  component: SpaceResourceRoute,
  validateSearch: searchSchema,
})
