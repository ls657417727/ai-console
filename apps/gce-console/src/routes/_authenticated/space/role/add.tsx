import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const searchSchema = z.object({
  id: z.number().optional(),
})

const SpaceRoleRoute = lazyRouteComponent(() =>
  import('@/features/space/role/add').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/role/add')({
  component: SpaceRoleRoute,
  validateSearch: searchSchema
})
