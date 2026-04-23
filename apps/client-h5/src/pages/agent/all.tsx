import { useMemo } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import type {
  AgentItem,
  PageDataAgentItem,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  mobileApiPortalAgentSquarePageGet,
  mobileApiPortalAgentSquareSelectedGet,
  mobileApiPortalUserCenterUsageRecordsGet,
  portalAgentSquareHotGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import { useTranslation } from 'react-i18next'
import { useParams, useSearchParams } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  getAgentListQueryOptions,
  useResetInfiniteQueryToFirstPage,
} from './query-options'
import {
  AGENT_PAGE_SIZE,
  AgentCardList,
  AgentScaffold,
  type AgentListScope,
  createEmptyAgentPage,
  flattenAgentPages,
  getNextPageParam,
  SectionHeader,
  useInfiniteScrollTrigger,
} from './shared'

export default function AgentAllPage() {
  const { t } = useTranslation()
  const { scope } = useParams()
  const [searchParams] = useSearchParams()
  const listScope = normalizeScope(scope)
  const tagId = Number(searchParams.get('tagId') || 0) || undefined
  const tagTitle = searchParams.get('title') || t('agent.tabTag')
  const selectedQueryKey = useMemo(() => ['agent-all-selected'], [])
  const tagQueryKey = useMemo(() => ['agent-all-tag', tagId], [tagId])

  const recentQuery = useQuery({
    enabled: listScope === 'recent',
    queryFn: async () => {
      const { data, error } = await mobileApiPortalUserCenterUsageRecordsGet()

      if (error) {
        throw error
      }

      return data?.commonAgents ?? []
    },
    queryKey: ['agent-all-recent'],
    ...getAgentListQueryOptions(),
  })

  const hotQuery = useQuery({
    enabled: listScope === 'hot',
    queryFn: async () => {
      const { data, error } = await portalAgentSquareHotGet()

      if (error) {
        throw error
      }

      return data?.hotAgents ?? []
    },
    queryKey: ['agent-all-hot'],
    ...getAgentListQueryOptions(),
  })

  const selectedQuery = useInfiniteQuery<PageDataAgentItem>({
    enabled: listScope === 'selected',
    getNextPageParam: (_lastPage, allPages) => getNextPageParam(allPages),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await mobileApiPortalAgentSquareSelectedGet({
        current: Number(pageParam),
        size: AGENT_PAGE_SIZE,
      })

      if (error) {
        throw error
      }

      return data ?? createEmptyAgentPage()
    },
    queryKey: selectedQueryKey,
    ...getAgentListQueryOptions(),
  })

  const tagQuery = useInfiniteQuery<PageDataAgentItem>({
    enabled: listScope === 'tag' && !!tagId,
    getNextPageParam: (_lastPage, allPages) => getNextPageParam(allPages),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await mobileApiPortalAgentSquarePageGet({
        current: Number(pageParam),
        size: AGENT_PAGE_SIZE,
        tag_id: tagId,
      })

      if (error) {
        throw error
      }
      return data ?? createEmptyAgentPage()
    },
    queryKey: tagQueryKey,
    ...getAgentListQueryOptions(),
  })

  useResetInfiniteQueryToFirstPage(selectedQueryKey, listScope === 'selected')
  useResetInfiniteQueryToFirstPage(tagQueryKey, listScope === 'tag' && !!tagId)

  const selectedAgents = useMemo(
    () => flattenAgentPages(selectedQuery.data?.pages),
    [selectedQuery.data?.pages]
  )
  const tagAgents = useMemo(
    () => flattenAgentPages(tagQuery.data?.pages),
    [tagQuery.data?.pages]
  )

  const loadMoreSelectedRef = useInfiniteScrollTrigger(
    listScope === 'selected' &&
      Boolean(selectedQuery.hasNextPage) &&
      !selectedQuery.isFetchingNextPage,
    () => {
      void selectedQuery.fetchNextPage()
    }
  )

  const loadMoreTagRef = useInfiniteScrollTrigger(
    listScope === 'tag' &&
      Boolean(tagQuery.hasNextPage) &&
      !tagQuery.isFetchingNextPage,
    () => {
      void tagQuery.fetchNextPage()
    }
  )

  const sectionTitle = getScopeTitle(listScope, tagTitle, t)

  return (
    <AgentScaffold>
      <section>
        <SectionHeader title={sectionTitle} />
        <div className={cn('min-h-[calc(100vh-10rem)]')}>
          <AgentCardList
            agents={getScopeAgents({
              hotAgents: hotQuery.data,
              recentAgents: recentQuery.data,
              scope: listScope,
              selectedAgents,
              tagAgents,
            })}
            emptyText={t('agent.empty')}
            isLoading={isScopeLoading({
              hotLoading: hotQuery.isLoading,
              recentLoading: recentQuery.isLoading,
              scope: listScope,
              selectedLoading: selectedQuery.isLoading,
              tagLoading: tagQuery.isLoading,
            })}
            loadMoreRef={
              listScope === 'selected'
                ? loadMoreSelectedRef
                : listScope === 'tag'
                  ? loadMoreTagRef
                  : undefined
            }
            loadingMore={
              listScope === 'selected'
                ? selectedQuery.isFetchingNextPage
                : listScope === 'tag'
                  ? tagQuery.isFetchingNextPage
                  : false
            }
          />
        </div>
      </section>
    </AgentScaffold>
  )
}

function normalizeScope(scope: string | undefined): AgentListScope {
  if (
    scope === 'recent' ||
    scope === 'hot' ||
    scope === 'selected' ||
    scope === 'tag'
  ) {
    return scope
  }

  return 'selected'
}

function getScopeAgents({
  hotAgents,
  recentAgents,
  scope,
  selectedAgents,
  tagAgents,
}: {
  hotAgents: AgentItem[] | undefined
  recentAgents: AgentItem[] | undefined
  scope: AgentListScope
  selectedAgents: ReturnType<typeof flattenAgentPages>
  tagAgents: ReturnType<typeof flattenAgentPages>
}) {
  if (scope === 'recent') {
    return recentAgents ?? []
  }

  if (scope === 'hot') {
    return hotAgents ?? []
  }

  if (scope === 'tag') {
    return tagAgents
  }

  return selectedAgents
}

function isScopeLoading({
  hotLoading,
  recentLoading,
  scope,
  selectedLoading,
  tagLoading,
}: {
  hotLoading: boolean
  recentLoading: boolean
  scope: AgentListScope
  selectedLoading: boolean
  tagLoading: boolean
}) {
  if (scope === 'recent') {
    return recentLoading
  }

  if (scope === 'hot') {
    return hotLoading
  }

  if (scope === 'tag') {
    return tagLoading
  }

  return selectedLoading
}

function getScopeTitle(
  scope: AgentListScope,
  tagTitle: string,
  t: ReturnType<typeof useTranslation>['t']
) {
  if (scope === 'recent') {
    return t('agent.recentUsed')
  }

  if (scope === 'hot') {
    return t('agent.hotRanking')
  }

  if (scope === 'tag') {
    return tagTitle
  }

  return t('agent.selected')
}
