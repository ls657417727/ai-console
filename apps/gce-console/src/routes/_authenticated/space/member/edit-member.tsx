import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router'
import z from 'zod'
const RouteComponent = lazyRouteComponent(() =>
  import('@/features/space/member/edit-member-page').then((mod) => ({ default: mod.default }))
)
const searchSchema = z.object({
  type: z.string().optional(),
  memberId: z.string().optional(),
  orgId:z.string().optional(),
  labelId:z.string().optional(),
  sysRoleId:z.string().optional(),
})
export const Route = createFileRoute('/_authenticated/space/member/edit-member')({
  component: RouteComponent,
  validateSearch: searchSchema
})
