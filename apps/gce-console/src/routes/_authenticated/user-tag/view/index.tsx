import { z } from 'zod'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const UserTagEditRoute = lazyRouteComponent(() =>
  import('@/features/system/user-tag/tag-view-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  actionType: z.enum(['view', 'edit', 'create']).optional(),
  id: z.string().optional(),
  type: z.coerce.number().optional()
})

export const Route = createFileRoute('/_authenticated/user-tag/view/')({
  component: UserTagEditRoute,
  validateSearch: searchSchema,
})
