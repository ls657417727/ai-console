import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const searchSchema = z.object({
  id: z.string(),
  type:z.string(),
  name:z.string().optional(),
})
const RouteComponent = lazyRouteComponent(() =>
  import('@/features/system/dict/dict-data').then((mod) => ({ default: mod.default }))
)
export const Route = createFileRoute('/_authenticated/sys-dict/data/')({
  component: RouteComponent,
  validateSearch: searchSchema
})

