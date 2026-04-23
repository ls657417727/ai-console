import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const promptPageRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/prompt/view-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  actionType: z.enum(['create', 'edit']).optional(),
  id: z.string().optional(),
})

export const Route = createFileRoute('/_authenticated/space/resource/prompt/')({
  component: promptPageRoute,
  validateSearch: searchSchema,
})
