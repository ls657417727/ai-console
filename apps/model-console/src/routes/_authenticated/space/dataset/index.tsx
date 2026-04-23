import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const SpaceDatasetRoute = lazyRouteComponent(() =>
  import('@/features/space/dataset').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  tabType: z.string().optional(),
})

export const Route = createFileRoute('/_authenticated/space/dataset/')({
  component: SpaceDatasetRoute,
  validateSearch: searchSchema,
})
