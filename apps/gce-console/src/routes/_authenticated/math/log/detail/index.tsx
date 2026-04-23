import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'
import { MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS } from '@/features/math/log/enums'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const RouteComponent = lazyRouteComponent(() =>
  import('@/features/math/log/detail').then((mod) => ({
    default: mod.default,
  }))
)

const searchSchema = z.object({
  sourceType: z
    .enum([
      MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS.QUERY_LOG,
      MATH_LOG_DETAIL_SOURCE_TYPE_ENUMS.WARNING_RECORD,
    ])
    .optional(),
  recordId: z.coerce.number().optional(),
})

export const Route = createFileRoute('/_authenticated/math/log/detail/')({
  component: RouteComponent,
  validateSearch: searchSchema,
})
