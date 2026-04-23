import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const KnowledgeQaUploadRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/knowledge/qas').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/resource/knowledge/qa/upload/$id')({
  component: KnowledgeQaUploadRoute,
})
