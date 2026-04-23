import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import DatabaseAnnotationPage from '@/features/space/resource/database/database-annotation-page'

const searchSchema = z.object({
  dbId: z.coerce.string().optional(),
  dbName: z.coerce.string().optional(),
  tableId: z.coerce.number().int().optional(),
  viewId: z.coerce.number().int().optional(),
  selectedTableId: z.coerce.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/resource/database/annotation'
)({
  component: DatabaseAnnotationPage,
  validateSearch: searchSchema,
})
