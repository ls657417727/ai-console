import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'

const KnowledgeUploadRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/knowledge/filesUpload').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/space/resource/knowledge/upload/$id')({
  component: KnowledgeUploadRoute,
})
