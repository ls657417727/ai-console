import { createFileRoute } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const ReviewDetailsRoute = lazyRouteComponent(() =>
  import('@/features/space/review-management/review-details').then((mod) => ({
    default: mod.default,
  }))
)

export const Route = createFileRoute('/_authenticated/space/review-management/review-details/$id')({
  validateSearch: (search: Record<string, unknown>): { resourceId: number; resourceType: string; aiSuggestion?: string; aiSuggestionDetail?: string; reviewStatus?: number; reviewSuggestion?: string; platformTags?: string } => {
    return {
      resourceId: Number(search.resourceId),
      resourceType: String(search.resourceType),
      aiSuggestion: search.aiSuggestion ? String(search.aiSuggestion) : undefined,
      aiSuggestionDetail: search.aiSuggestionDetail ? String(search.aiSuggestionDetail) : undefined,
      reviewStatus: search.reviewStatus ? Number(search.reviewStatus) : undefined,
      reviewSuggestion: search.reviewSuggestion ? String(search.reviewSuggestion) : undefined,
      platformTags: search.platformTags ? String(search.platformTags) : undefined,
    }
  },
  component: ReviewDetailsRoute,
})
