import { createFileRoute } from '@tanstack/react-router'
import { CreativeSpace } from "@/features/creative-space";

export const Route = createFileRoute('/_authenticated/creative-space/')({
  component: CreativeSpace,
})
