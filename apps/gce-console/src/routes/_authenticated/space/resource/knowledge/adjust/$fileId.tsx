import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const KnowledgeAdjustRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/knowledge/AdjustFilesUpload').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/resource/knowledge/adjust/$fileId')({
  component: KnowledgeAdjustRoute,
})
