import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router'
import z from 'zod'
const RouteComponent = lazyRouteComponent(() =>
  import('@/features/space/member/show-member-page').then((mod) => ({ default: mod.default }))
)
const searchSchema = z.object({
  type: z.string().optional(),
  dataId: z.string().or(z.number()),
  pageTitle: z.string().optional()
})
export const Route = createFileRoute('/_authenticated/space/member/show-member')({
  component: RouteComponent,
  validateSearch: searchSchema
})
