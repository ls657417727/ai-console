import { createFileRoute } from '@tanstack/react-router'
import z from "zod";
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const SpaceDatasetRoute = lazyRouteComponent(() =>
  import('@/features/space/dataset/create').then((mod) => ({ default: mod.default }))
)

const searchSchema = z.object({
  tabType: z.string().optional(),
});

export const Route = createFileRoute('/_authenticated/builtin-dataset/create')({
  component: SpaceDatasetRoute,
  validateSearch: searchSchema,
})
