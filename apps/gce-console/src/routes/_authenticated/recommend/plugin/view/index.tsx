import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

export const RecommendPluginViewRoute = lazyRouteComponent(() =>
  import('@/features/recommend/plugin/view-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  id: z.string().optional(),
})

export const Route = createFileRoute('/_authenticated/recommend/plugin/view/')({
  component: RecommendPluginViewRoute,
  validateSearch: searchSchema,
})
