import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import z from 'zod'

const searchSchema = z.object({
  shareId: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
})

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/workspace/share').then((mod) => ({ default: mod.default }))
)

export const Route = createFileRoute('/_authenticated/share/')({
  component: RouteComponent,
  validateSearch: searchSchema,
})
