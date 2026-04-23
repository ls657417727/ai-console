import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const databasePageRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/database/view-page').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  id: z.coerce.string().optional(),
  refresh: z.coerce.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/resource/database/'
)({
  component: databasePageRoute,
  validateSearch: searchSchema,
})
