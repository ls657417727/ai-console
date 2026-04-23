import { useMemo } from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import type {
  AgentCategory,
  AgentTagGroup,
  PageDataAgentItem,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  mobileApiPortalAgentSquareListGet,
  mobileApiPortalAgentSquareMyGet,
  mobileApiPortalAgentSquarePageGet,
  mobileApiPortalAgentSquareTagsGet,
  mobileApiPortalUserCenterUsageRecordsGet,
  portalAgentSquareHotGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AgentEmptyState } from '@/components/agent-empty-state'
import {
  MOBILE_HEADER_SEARCH_EVENT,
  type MobileHeaderSearchDetail,
} from '@/layout/mobile-header-events'
import {
  getAgentListQueryOptions,
  useResetInfiniteQueryToFirstPage,
} from './query-options'
import {
  AGENT_PAGE_SIZE,
  AgentCardList,
  AgentListCardSkeleton,
  AgentScaffold,
  AgentSectionSkeleton,
  SectionHeaderSkeleton,
  type AgentTabKey,
  buildAgentTabs,
  createEmptyAgentPage,
  flattenAgentPages,
  getNextPageParam,
  HOT_COMMON_TAB,
  HotRankingSection,
  MY_TAB,
  OTHER,
  RecentUsageSection,
  SELECTED_TAB,
  prependSubscribeAgent,
  useInfiniteScrollTrigger,
} from './shared'

/** 将 URL ?tag= 字符串值解析为 AgentTabKey */
function parseTabFromQuery(tagParam: string | null): AgentTabKey {
  if (!tagParam) return HOT_COMMON_TAB
  if (tagParam === HOT_COMMON_TAB) return HOT_COMMON_TAB
  if (tagParam === SELECTED_TAB) return SELECTED_TAB
  if (tagParam === MY_TAB) return MY_TAB
  if (tagParam === OTHER) return OTHER
  const num = Number(tagParam)
  if (Number.isFinite(num) && num > 0) return num
  return HOT_COMMON_TAB
}

/** 将 AgentTabKey 序列化为 URL ?tag= 字符串 */
function tabToQueryValue(tab: AgentTabKey): string {
  return String(tab)
}

export default function AgentPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const activeTab = parseTabFromQuery(searchParams.get('tag'))
  const activeTagQueryKey = useMemo(
    () => ['agent-tag-page', activeTab],
    [activeTab]
  )
  const myQueryKey = useMemo(() => ['agent-my-page'], [])

  function setActiveTab(tab: AgentTabKey) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('tag', tabToQueryValue(tab))
        return next
      },
      { replace: true }
    )
  }

  useEffect(() => {
    function handleHeaderSearch(event: Event) {
      const customEvent = event as CustomEvent<MobileHeaderSearchDetail>
      customEvent.detail.handled = true
      navigate(`/app/agent/search?tag=${tabToQueryValue(activeTab)}`)
    }

    window.addEventListener(MOBILE_HEADER_SEARCH_EVENT, handleHeaderSearch)

    return () => {
      window.removeEventListener(MOBILE_HEADER_SEARCH_EVENT, handleHeaderSearch)
    }
  }, [activeTab, navigate])

  const hotQuery = useQuery({
    enabled: activeTab === HOT_COMMON_TAB,
    queryFn: async () => {
      const { data, error } = await portalAgentSquareHotGet()

      if (error) {
        throw error
      }

      return data?.hotAgents ?? []
    },
    queryKey: ['agent-hot-ranking'],
    ...getAgentListQueryOptions(),
  })

  const recentQuery = useQuery({
    enabled: activeTab === HOT_COMMON_TAB,
    queryFn: async () => {
      const { data, error } = await mobileApiPortalUserCenterUsageRecordsGet()

      if (error) {
        throw error
      }

      return data?.commonAgents ?? []
    },
    queryKey: ['agent-recent-usage'],
    ...getAgentListQueryOptions(),
  })

  const tagsQuery = useQuery<AgentCategory[]>({
    queryFn: async () => {
      const { data, error } = await mobileApiPortalAgentSquareTagsGet()

      if (error) {
        throw error
      }
      return data ?? []
    },
    queryKey: ['agent-tags'],
    ...getAgentListQueryOptions(),
  })

  const selectedPreviewQuery = useQuery<AgentTagGroup[]>({
    enabled: activeTab === SELECTED_TAB,
    queryFn: async () => {
      const { data, error } = await mobileApiPortalAgentSquareListGet({
        category_data_size: 20,
      })

      if (error) {
        throw error
      }

      return data ?? []
    },
    queryKey: ['agent-selected-preview'],
    ...getAgentListQueryOptions(),
  })

  const activeTagQuery = useInfiniteQuery<PageDataAgentItem>({
    enabled: typeof activeTab === 'number' || activeTab === OTHER,
    getNextPageParam: (_lastPage, allPages) => getNextPageParam(allPages),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await mobileApiPortalAgentSquarePageGet({
        current: Number(pageParam),
        size: AGENT_PAGE_SIZE,
        tag_id: typeof activeTab === 'number' ? Number(activeTab) : undefined,
      })

      if (error) {
        throw error
      }

      return data ?? createEmptyAgentPage()
    },
    queryKey: activeTagQueryKey,
    ...getAgentListQueryOptions(),
  })

  const myQuery = useInfiniteQuery<PageDataAgentItem>({
    enabled: activeTab === MY_TAB,
    getNextPageParam: (_lastPage, allPages) => getNextPageParam(allPages),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await mobileApiPortalAgentSquareMyGet({
        current: Number(pageParam),
        size: AGENT_PAGE_SIZE,
      })

      if (error) {
        throw error
      }

      return data ?? createEmptyAgentPage()
    },
    queryKey: myQueryKey,
    ...getAgentListQueryOptions(),
  })

  useResetInfiniteQueryToFirstPage(
    activeTagQueryKey,
    typeof activeTab === 'number' || activeTab === OTHER
  )
  useResetInfiniteQueryToFirstPage(myQueryKey, activeTab === MY_TAB)

  const tabs = useMemo(
    () =>
      buildAgentTabs(
        tagsQuery.data,
        t('agent.hotCommon'),
        t('agent.selected'),
        t('agent.my'),
        t('common.other')
      ),
    [t, tagsQuery.data]
  )
  const selectedAgents = useMemo(() => {
    const firstGroup = selectedPreviewQuery.data?.[0]

    return firstGroup?.agents?.slice(0, 12) ?? []
  }, [selectedPreviewQuery.data])

  const tagAgents = useMemo(
    () => flattenAgentPages(activeTagQuery.data?.pages),
    [activeTagQuery.data?.pages]
  )
  const activeCategory = useMemo(
    () =>
      typeof activeTab === 'number'
        ? tagsQuery.data?.find((tag) => tag.id === activeTab)
        : undefined,
    [activeTab, tagsQuery.data]
  )
  const displayedTagAgents = useMemo(() => {
    if (activeCategory?.name !== 'AI问数') {
      return tagAgents
    }

    return prependSubscribeAgent(tagAgents)
  }, [activeCategory?.name, tagAgents])
  const myAgents = useMemo(
    () => flattenAgentPages(myQuery.data?.pages),
    [myQuery.data?.pages]
  )

  const loadMoreTagRef = useInfiniteScrollTrigger(
    (typeof activeTab === 'number' || activeTab === OTHER) &&
      Boolean(activeTagQuery.hasNextPage) &&
      !activeTagQuery.isFetchingNextPage,
    () => {
      void activeTagQuery.fetchNextPage()
    }
  )
  const loadMoreMyRef = useInfiniteScrollTrigger(
    activeTab === MY_TAB &&
      Boolean(myQuery.hasNextPage) &&
      !myQuery.isFetchingNextPage,
    () => {
      void myQuery.fetchNextPage()
    }
  )

  const isHotCommonEmpty =
    !recentQuery.isLoading &&
    !hotQuery.isLoading &&
    (recentQuery.data?.length ?? 0) === 0 &&
    (hotQuery.data?.length ?? 0) === 0

  return (
    <AgentScaffold activeTab={activeTab} onTabChange={setActiveTab} tabs={tabs}>
      {activeTab === HOT_COMMON_TAB ? (
        isHotCommonEmpty ? (
          <AgentEmptyState description={t('agent.empty')} />
        ) : (
          <div className='space-y-8'>
            {recentQuery.isLoading ? (
              <AgentSectionSkeleton />
            ) : (
              <RecentUsageSection
                actionLabel={t('agent.all')}
                agents={(recentQuery.data ?? []).slice(0, 3)}
                emptyText={t('agent.emptyRecent')}
                onAction={() => {
                  navigate('/app/agent/all/recent')
                }}
              />
            )}

            {hotQuery.isLoading ? (
              <div className='mt-8'>
                <SectionHeaderSkeleton />
                <div>
                  {Array.from({ length: 3 }).map((_, index) => (
                    <AgentListCardSkeleton
                      className={
                        index !== 2 ? 'border-b border-[#edf0f5]' : undefined
                      }
                      key={index}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <HotRankingSection
                actionLabel={t('agent.all')}
                agents={hotQuery.data ?? []}
                emptyText={t('agent.emptyHot')}
                onAction={() => {
                  navigate('/app/agent/all/hot')
                }}
              />
            )}
          </div>
        )
      ) : null}

      {activeTab === SELECTED_TAB ? (
        <AgentCardList
          agents={selectedAgents}
          emptyText={t('agent.empty')}
          isLoading={selectedPreviewQuery.isLoading}
        />
      ) : null}

      {activeTab === MY_TAB ? (
        <AgentCardList
          isMyList
          agents={myAgents}
          emptyText={t('agent.empty')}
          isLoading={myQuery.isLoading}
          loadMoreRef={loadMoreMyRef}
          loadingMore={myQuery.isFetchingNextPage}
        />
      ) : null}

      {typeof activeTab === 'number' || activeTab === OTHER ? (
        <AgentCardList
          agents={displayedTagAgents}
          emptyText={t('agent.empty')}
          isLoading={activeTagQuery.isLoading}
          loadMoreRef={loadMoreTagRef}
          loadingMore={activeTagQuery.isFetchingNextPage}
        />
      ) : null}
    </AgentScaffold>
  )
}
