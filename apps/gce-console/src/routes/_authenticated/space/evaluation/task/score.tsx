import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const EvaluationTaskScore = lazyRouteComponent(() =>
  import('@/features/space/evaluation/evaluation-task-score-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  id: z.coerce.string().optional(),
})

export const Route = createFileRoute('/_authenticated/space/evaluation/task/score')({
  component: EvaluationTaskScore,
  validateSearch: searchSchema,
})
