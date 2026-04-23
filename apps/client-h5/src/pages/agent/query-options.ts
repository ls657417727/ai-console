import { useLayoutEffect } from 'react'
import {
  hashKey,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query'

const AGENT_LIST_QUERY_PREFIXES = [
  ['agent-hot-ranking'],
  ['agent-recent-usage'],
  ['agent-tags'],
  ['agent-selected-preview'],
  ['agent-tag-page'],
  ['agent-my-page'],
  ['agent-all-recent'],
  ['agent-all-hot'],
  ['agent-all-selected'],
  ['agent-all-tag'],
  ['agent-search-records'],
  ['agent-search-results'],
] as const

export function getAgentListQueryOptions() {
  return {
    refetchOnMount: 'always' as const,
    refetchOnReconnect: 'always' as const,
    staleTime: 0,
  }
}

export function resetInfiniteQueryToFirstPage<TPageData, TPageParam = unknown>(
  queryClient: QueryClient,
  queryKey: QueryKey
) {
  queryClient.setQueryData<InfiniteData<TPageData, TPageParam> | undefined>(
    queryKey,
    (currentData) => {
      if (!currentData || currentData.pages.length <= 1) {
        return currentData
      }

      return {
        ...currentData,
        pageParams: currentData.pageParams.slice(0, 1),
        pages: currentData.pages.slice(0, 1),
      }
    }
  )
}

export function useResetInfiniteQueryToFirstPage(
  queryKey: QueryKey,
  enabled = true
) {
  const queryClient = useQueryClient()
  const queryHash = hashKey(queryKey)

  useLayoutEffect(() => {
    if (!enabled) {
      return
    }

    resetInfiniteQueryToFirstPage(queryClient, queryKey)
  }, [enabled, queryClient, queryHash, queryKey])
}

export async function invalidateAgentListQueries(queryClient: QueryClient) {
  await Promise.all(
    AGENT_LIST_QUERY_PREFIXES.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey })
    )
  )
}
