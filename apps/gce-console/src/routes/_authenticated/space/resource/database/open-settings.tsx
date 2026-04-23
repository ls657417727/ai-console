import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import DatabaseOpenSettingsPage from '@/features/space/resource/database/components/database-open-settings-page'

const searchSchema = z.object({
  dbId: z.coerce.string().optional(),
  dbName: z.coerce.string().optional(),
})

export const Route = createFileRoute(
  '/_authenticated/space/resource/database/open-settings'
)({
  component: DatabaseOpenSettingsPage,
  validateSearch: searchSchema,
})
