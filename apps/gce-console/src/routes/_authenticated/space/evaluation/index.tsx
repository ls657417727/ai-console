import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const SpaceEvaluationRoute = lazyRouteComponent(() =>
  import('@/features/space/evaluation').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  type: z.coerce.string().optional()
})

export const Route = createFileRoute('/_authenticated/space/evaluation/')({
  component: SpaceEvaluationRoute,
  validateSearch: searchSchema,
})
