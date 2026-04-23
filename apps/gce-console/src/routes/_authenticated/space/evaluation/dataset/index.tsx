import { z } from 'zod'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const evaluationRulePageRoute = lazyRouteComponent(() =>
  import('@/features/space/evaluation/evaluation-dataset-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  id: z.string().optional(),
  datasetName: z.string().optional(),
})

export const Route = createFileRoute('/_authenticated/space/evaluation/dataset/')({
  component: evaluationRulePageRoute,
  validateSearch: searchSchema,
})
