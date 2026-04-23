import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const SpaceMyModelUploadTrusteeshipRoute = lazyRouteComponent(() =>
  import('@/features/space/my-model/upload-trusteeship').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  taskId: z.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/my-model/upload-trusteeship'
)({
  component: SpaceMyModelUploadTrusteeshipRoute,
  validateSearch: searchSchema,
})
