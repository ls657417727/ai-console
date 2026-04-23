import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'


const UserTagRoute = lazyRouteComponent(() =>
  import('@/features/system/user-tag').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  type: z.coerce.number().optional()
})

export const Route = createFileRoute('/_authenticated/user-tag/')({
  component: UserTagRoute,
  validateSearch: searchSchema,
})

