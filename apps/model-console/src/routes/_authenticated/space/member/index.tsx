import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'
const searchSchema = z.object({
  type: z.string().optional(),
})
const SpaceMemberRoute = lazyRouteComponent(() =>
  import('@/features/space/member').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/member/')({
  component: SpaceMemberRoute,
  validateSearch: searchSchema
})
