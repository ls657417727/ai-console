import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router'
import z from 'zod'
const RouteComponent = lazyRouteComponent(() =>
  import('@/features/space/member/add-member-page').then((mod) => ({ default: mod.default }))
)
const searchSchema = z.object({
  type: z.string().optional(),
})
export const Route = createFileRoute('/_authenticated/space/member/add-member')({
  component: RouteComponent,
  validateSearch: searchSchema
})
