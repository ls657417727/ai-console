import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const databaseAddRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/database/database-add-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  dbId: z.coerce.string().optional(),
})

export const Route = createFileRoute('/_authenticated/space/resource/database-add/')({
  component: databaseAddRoute,
  validateSearch: searchSchema,
})
