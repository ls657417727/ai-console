import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RecommendModelSquareDetailsRoute = lazyRouteComponent(() =>
  import('@/features/recommend/model-square/details').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  modelId: z.string(),
})

export const Route = createFileRoute(
  '/_authenticated/recommend/model-square/details'
)({
  component: RecommendModelSquareDetailsRoute,
  validateSearch: searchSchema,
})
