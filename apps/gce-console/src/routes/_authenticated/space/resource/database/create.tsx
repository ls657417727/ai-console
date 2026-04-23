import { createFileRoute } from '@tanstack/react-router'
import z from 'zod'
import DatabaseCreatePage from '@/features/space/resource/database/database-create-page'

const searchSchema = z.object({
  dbId: z.coerce.number().int().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/resource/database/create'
)({
  component: DatabaseCreatePage,
  validateSearch: searchSchema,
})
