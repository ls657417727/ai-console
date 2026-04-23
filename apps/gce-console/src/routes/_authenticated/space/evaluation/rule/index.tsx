import { z } from 'zod'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const evaluationRulePageRoute = lazyRouteComponent(() =>
  import('@/features/space/evaluation/evaluation-rule-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  actionType: z.enum(['view', 'edit', 'create']).optional(),
  id: z.string().optional(),
})

export const Route = createFileRoute('/_authenticated/space/evaluation/rule/')({
  component: evaluationRulePageRoute,
  validateSearch: searchSchema,
})
