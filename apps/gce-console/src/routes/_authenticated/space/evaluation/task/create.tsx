import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const EvaluationTaskCreate = lazyRouteComponent(() =>
  import('@/features/space/evaluation/evaluation-task-create-page').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/evaluation/task/create')({
  component: EvaluationTaskCreate,
})
