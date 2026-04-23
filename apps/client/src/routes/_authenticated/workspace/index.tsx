import { z } from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'


const RouteComponent = lazyRouteComponent(() =>
  import('@/features/workspace').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  dialogId: z
    .string()
    .trim()
    .optional()
    .transform((value) => value || undefined),
})

export const Route = createFileRoute('/_authenticated/workspace/')({
  validateSearch: searchSchema,
  component: RouteComponent,
  staticData: {
    keepAlive: false
  },
})
