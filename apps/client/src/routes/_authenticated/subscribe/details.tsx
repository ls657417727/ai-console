import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/subscribe/details').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  id: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/subscribe/details')({
  validateSearch: searchSchema,
  component: RouteComponent,
})
