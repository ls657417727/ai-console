import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const KnowledgeDetailRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/knowledge/detail').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/resource/knowledge/$id')({
  component: KnowledgeDetailRoute,
})
