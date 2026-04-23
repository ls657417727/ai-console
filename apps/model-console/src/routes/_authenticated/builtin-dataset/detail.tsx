import z from "zod";
import { createFileRoute } from "@tanstack/react-router";
import { lazyRouteComponent } from "@/lib/lazy-route-component";

const SpaceDatasetDetailRoute = lazyRouteComponent(() =>
  import("@/features/space/dataset/detail").then((mod) => ({
    default: mod.default,
  }))
);

const searchSchema = z.object({
  id: z.string(),
  tabType: z.string().optional(),
});

export const Route = createFileRoute("/_authenticated/builtin-dataset/detail")({
  component: SpaceDatasetDetailRoute,
  validateSearch: searchSchema,
});
