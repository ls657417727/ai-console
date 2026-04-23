import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const SpaceMyModelRoute = lazyRouteComponent(() =>
  import('@/features/space/my-model').then((mod) => ({ default: mod.default }))
)
const searchSchema = z.object({
  tabType: z.string().optional(),
  name: z.string().optional(),
})
export const Route = createFileRoute('/_authenticated/space/my-model/')({
  component: SpaceMyModelRoute,
  validateSearch:searchSchema
})
