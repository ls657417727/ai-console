import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'

const pluginPageRoute = lazyRouteComponent(() =>
  import('@/features/space/resource/plugin/view-page').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  actionType: z.enum(['create', 'edit']).optional(),
  id: z.string().optional(),
})

export const Route = createFileRoute('/_authenticated/space/resource/plugin/')({
  component: pluginPageRoute,
  validateSearch: searchSchema,
})
