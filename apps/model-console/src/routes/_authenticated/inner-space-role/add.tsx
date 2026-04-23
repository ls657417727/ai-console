import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'
const searchSchema = z.object({
  id: z.string().optional(),
})
const SpaceRoleRoute = lazyRouteComponent(() =>
  import('@/features/op-manage-center/inner-space-role/add').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/inner-space-role/add')({
  component: SpaceRoleRoute,
  validateSearch: searchSchema
})
