import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const KnowledgeRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/knowledge').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/resource/knowledge/')({
  component: KnowledgeRoute,
})
