import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/subscribe').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  tabType: z.enum(['discover', 'subscribed']).optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/subscribe/')({
  validateSearch: searchSchema,
  component: RouteComponent,
})
