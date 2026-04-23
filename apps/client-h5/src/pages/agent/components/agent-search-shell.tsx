import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import type {
  AgentCategory,
  PageDataAgentItem,
  UserSearchRecordResponse,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  mobileApiPortalAgentSquareMyGet,
  mobileApiPortalAgentSquarePageGet,
  mobileApiPortalAgentSquareSelectedGet,
  mobileApiPortalAgentSquareTagsGet,
  mobileApiPortalSearchRecordClearPost,
  mobileApiPortalSearchRecordDeletePost,
  mobileApiPortalSearchRecordMyGet,
  mobileApiPortalUserCenterUsageRecordsGet,
  portalAgentSquareHotGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import {
  getAgentListQueryOptions,
  useResetInfiniteQueryToFirstPage,
} from '../query-options'
import {
  AGENT_PAGE_SIZE,
  type AgentPresetTab,
  type AgentTabKey,
  buildAgentTabs,
  createEmptyAgentPage,
  flattenAgentPages,
  getNextPageParam,
  HOT_COMMON_TAB,
  MY_TAB,
  OTHER,
  SELECTED_TAB,
  useInfiniteScrollTrigger,
} from '../shared'
import type { SearchAgentCardItem } from './search-card-list'

type ConfirmActionType =
  | {
      type: 'single'
      record: UserSearchRecordResponse
    }
  | {
      type: 'clear'
    }

type SearchAgentPage = Omit<PageDataAgentItem, 'content'> & {
  content: SearchAgentCardItem[]
}

type AgentSearchContextValue = {
  activeSearchTab: AgentTabKey | null
  commitKeyword: (nextKeyword: string) => void
  handleCancel: () => void
  handleConfirmAction: (action: ConfirmActionType) => Promise<boolean>
  handleSearchTabChange: (tab: AgentTabKey | null) => void
  historyLoading: boolean
  historyRecords: UserSearchRecordResponse[]
  inputRef: React.RefObject<HTMLInputElement | null>
  keyword: string
  loadMoreRef?: React.RefObject<HTMLDivElement | null>
  longPressedRecordId: number | null
  loadingMore: boolean
  searchLoading: boolean
  searchResults: SearchAgentCardItem[]
  searchTabs: AgentPresetTab[]
  setKeyword: (value: string) => void
  setLongPressedRecordId: (value: number | null) => void
  startLongPress: (recordId: number) => void
  stopLongPress: () => void
  trimmedKeyword: string
  wasLongPressTriggered: () => boolean
}

const SEARCH_HISTORY_SIZE = 50
const SEARCH_DEBOUNCE_MS = 300
const LONG_PRESS_MS = 450
const SEARCH_SELECTED_SIZE = 100

const AgentSearchContext = createContext<AgentSearchContextValue | null>(null)

/** 从 URL ?tag= 中解析搜索页默认选中的 tab */
function parseInitialSearchTab(tagParam: string | null): AgentTabKey | null {
  if (tagParam === HOT_COMMON_TAB) return HOT_COMMON_TAB
  if (tagParam === SELECTED_TAB) return SELECTED_TAB
  if (tagParam === MY_TAB) return MY_TAB
  if (tagParam === OTHER) return OTHER

  const num = Number(tagParam)

  if (Number.isFinite(num) && num > 0) {
    return num
  }

  return null
}

function AgentSearchProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { t } = useTranslation()
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const [activeSearchTab, setActiveSearchTab] = useState<AgentTabKey | null>(
    () => parseInitialSearchTab(searchParams.get('tag'))
  )
  const [longPressedRecordId, setLongPressedRecordId] = useState<number | null>(
    null
  )
  const inputRef = useRef<HTMLInputElement | null>(null)
  const longPressTimerRef = useRef<number | null>(null)
  const longPressTriggeredRef = useRef(false)

  const historyQuery = useQuery({
    queryFn: async () => {
      const { data, error } = await mobileApiPortalSearchRecordMyGet({
        current: 1,
        size: SEARCH_HISTORY_SIZE,
      })

      if (error) {
        throw error
      }

      return (
        data ?? { content: [], page: { size: SEARCH_HISTORY_SIZE, total: 0 } }
      )
    },
    queryKey: ['agent-search-records'],
    ...getAgentListQueryOptions(),
  })

  const trimmedKeyword = debouncedKeyword.trim()
  const searchQueryKey = useMemo(
    () => ['agent-search-results', 'square-page', trimmedKeyword, activeSearchTab],
    [activeSearchTab, trimmedKeyword]
  )
  const myQueryKey = useMemo(
    () => ['agent-search-results', 'my', trimmedKeyword],
    [trimmedKeyword]
  )

  const tagsQuery = useQuery<AgentCategory[]>({
    enabled: Boolean(trimmedKeyword),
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

  const searchQuery = useInfiniteQuery<SearchAgentPage>({
    enabled:
      Boolean(trimmedKeyword) &&
      (activeSearchTab === null ||
        typeof activeSearchTab === 'number' ||
        activeSearchTab === OTHER),
    getNextPageParam: (_lastPage, allPages) => getNextPageParam(allPages),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await mobileApiPortalAgentSquarePageGet({
        current: Number(pageParam),
        keyword: trimmedKeyword,
        size: AGENT_PAGE_SIZE,
        tag_id:
          typeof activeSearchTab === 'number' ? Number(activeSearchTab) : undefined,
      })

      if (error) {
        throw error
      }

      return (data as SearchAgentPage | undefined) ?? createEmptyAgentPage()
    },
    queryKey: searchQueryKey,
    ...getAgentListQueryOptions(),
  })

  const myQuery = useInfiniteQuery<SearchAgentPage>({
    enabled: Boolean(trimmedKeyword) && activeSearchTab === MY_TAB,
    getNextPageParam: (_lastPage, allPages) => getNextPageParam(allPages),
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await mobileApiPortalAgentSquareMyGet({
        current: Number(pageParam),
        name: trimmedKeyword,
        size: AGENT_PAGE_SIZE,
      })

      if (error) {
        throw error
      }

      return (data as SearchAgentPage | undefined) ?? createEmptyAgentPage()
    },
    queryKey: myQueryKey,
    ...getAgentListQueryOptions(),
  })

  const selectedQuery = useQuery<SearchAgentCardItem[]>({
    enabled: Boolean(trimmedKeyword) && activeSearchTab === SELECTED_TAB,
    queryFn: async () => {
      const { data, error } = await mobileApiPortalAgentSquareSelectedGet({
        current: 1,
        size: SEARCH_SELECTED_SIZE,
      })

      if (error) {
        throw error
      }

      return filterSearchAgentsByKeyword(
        (data?.content ?? []) as SearchAgentCardItem[],
        trimmedKeyword
      )
    },
    queryKey: ['agent-search-results', 'selected', trimmedKeyword],
    ...getAgentListQueryOptions(),
  })

  const hotCommonQuery = useQuery<SearchAgentCardItem[]>({
    enabled: Boolean(trimmedKeyword) && activeSearchTab === HOT_COMMON_TAB,
    queryFn: async () => {
      const { data: recentData, error: recentError } =
        await mobileApiPortalUserCenterUsageRecordsGet()

      if (recentError) {
        throw recentError
      }

      const { data: hotData, error: hotError } = await portalAgentSquareHotGet()

      if (hotError) {
        throw hotError
      }

      return filterSearchAgentsByKeyword(
        uniqueSearchAgents([
          ...((recentData?.commonAgents ?? []) as SearchAgentCardItem[]),
          ...((hotData?.hotAgents ?? []) as SearchAgentCardItem[]),
        ]),
        trimmedKeyword
      )
    },
    queryKey: ['agent-search-results', 'hot-common', trimmedKeyword],
    ...getAgentListQueryOptions(),
  })

  useResetInfiniteQueryToFirstPage(
    searchQueryKey,
    Boolean(trimmedKeyword) &&
      (activeSearchTab === null ||
        typeof activeSearchTab === 'number' ||
        activeSearchTab === OTHER)
  )
  useResetInfiniteQueryToFirstPage(
    myQueryKey,
    Boolean(trimmedKeyword) && activeSearchTab === MY_TAB
  )

  const searchTabs = useMemo(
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

  const squareSearchResults = useMemo(() => {
    const mergedResults =
      searchQuery.data?.pages.flatMap((page) => page.content) ?? []

    return uniqueSearchAgents(mergedResults)
  }, [searchQuery.data?.pages])

  const mySearchResults = useMemo(
    () => flattenAgentPages(myQuery.data?.pages) as SearchAgentCardItem[],
    [myQuery.data?.pages]
  )

  const searchResults = useMemo(() => {
    if (activeSearchTab === HOT_COMMON_TAB) {
      return hotCommonQuery.data ?? []
    }

    if (activeSearchTab === SELECTED_TAB) {
      return selectedQuery.data ?? []
    }

    if (activeSearchTab === MY_TAB) {
      return mySearchResults
    }

    return squareSearchResults
  }, [
    activeSearchTab,
    hotCommonQuery.data,
    mySearchResults,
    selectedQuery.data,
    squareSearchResults,
  ])
  const historyRecords = historyQuery.data?.content ?? []

  const loadMoreSearchRef = useInfiniteScrollTrigger(
    Boolean(trimmedKeyword) &&
      (activeSearchTab === null ||
        typeof activeSearchTab === 'number' ||
        activeSearchTab === OTHER) &&
      Boolean(searchQuery.hasNextPage) &&
      !searchQuery.isFetchingNextPage,
    () => {
      void searchQuery.fetchNextPage()
    }
  )
  const loadMoreMyRef = useInfiniteScrollTrigger(
    Boolean(trimmedKeyword) &&
      activeSearchTab === MY_TAB &&
      Boolean(myQuery.hasNextPage) &&
      !myQuery.isFetchingNextPage,
    () => {
      void myQuery.fetchNextPage()
    }
  )
  const loadMoreRef =
    activeSearchTab === MY_TAB
      ? loadMoreMyRef
      : activeSearchTab === null ||
          typeof activeSearchTab === 'number' ||
          activeSearchTab === OTHER
        ? loadMoreSearchRef
        : undefined
  const searchLoading =
    activeSearchTab === HOT_COMMON_TAB
      ? hotCommonQuery.isLoading
      : activeSearchTab === SELECTED_TAB
        ? selectedQuery.isLoading
        : activeSearchTab === MY_TAB
          ? myQuery.isLoading
          : searchQuery.isLoading
  const loadingMore =
    activeSearchTab === MY_TAB
      ? myQuery.isFetchingNextPage
      : activeSearchTab === null ||
          typeof activeSearchTab === 'number' ||
          activeSearchTab === OTHER
        ? searchQuery.isFetchingNextPage
        : false

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    return () => {
      clearLongPressTimer()
    }
  }, [])

  useEffect(() => {
    const nextKeyword = keyword.trim()

    if (!nextKeyword) {
      setDebouncedKeyword('')
      return
    }

    const timer = window.setTimeout(() => {
      setDebouncedKeyword(nextKeyword)
    }, SEARCH_DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
    }
  }, [keyword])

  useEffect(() => {
    if (trimmedKeyword) {
      setLongPressedRecordId(null)
    }
  }, [trimmedKeyword])

  useEffect(() => {
    if (
      longPressedRecordId !== null &&
      !historyRecords.some((record) => record.id === longPressedRecordId)
    ) {
      setLongPressedRecordId(null)
    }
  }, [historyRecords, longPressedRecordId])

  function commitKeyword(nextKeyword: string) {
    const normalizedKeyword = nextKeyword.trim()
    setKeyword(normalizedKeyword)
    setDebouncedKeyword(normalizedKeyword)
    setLongPressedRecordId(null)
  }

  function clearLongPressTimer() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
  }

  function startLongPress(recordId: number) {
    clearLongPressTimer()
    longPressTriggeredRef.current = false

    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true
      setLongPressedRecordId(recordId)
    }, LONG_PRESS_MS)
  }

  function stopLongPress() {
    clearLongPressTimer()
  }

  async function refreshHistory() {
    await historyQuery.refetch()
  }

  // 切换搜索结果分类，重复点击当前分类时回到未选中状态
  function handleSearchTabChange(tab: AgentTabKey | null) {
    setActiveSearchTab((current) => (current === tab ? null : tab))
  }

  async function handleConfirmAction(
    action: ConfirmActionType
  ): Promise<boolean> {
    try {
      if (action.type === 'single') {
        const { error } = await mobileApiPortalSearchRecordDeletePost(
          action.record.id
        )

        if (error) {
          throw error
        }

        setLongPressedRecordId((current) =>
          current === action.record.id ? null : current
        )
      } else {
        const { error } = await mobileApiPortalSearchRecordClearPost()

        if (error) {
          throw error
        }

        setLongPressedRecordId(null)
      }

      await refreshHistory()
      return true
    } catch {
      return false
    }
  }

  function handleCancel() {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1)
      return
    }

    navigate('/app/agent')
  }

  function wasLongPressTriggered() {
    const triggered = longPressTriggeredRef.current
    longPressTriggeredRef.current = false

    return triggered
  }

  return (
    <AgentSearchContext.Provider
      value={{
        activeSearchTab,
        commitKeyword,
        handleCancel,
        handleConfirmAction,
        handleSearchTabChange,
        historyLoading: historyQuery.isLoading,
        historyRecords,
        inputRef,
        keyword,
        loadMoreRef,
        longPressedRecordId,
        loadingMore,
        searchLoading,
        searchResults,
        searchTabs,
        setKeyword,
        setLongPressedRecordId,
        startLongPress,
        stopLongPress,
        trimmedKeyword,
        wasLongPressTriggered,
      }}
    >
      {children}
    </AgentSearchContext.Provider>
  )
}

export function AgentSearchRouteShell({
  children,
  contentClassName,
}: {
  children: ReactNode
  contentClassName?: string
}) {
  return (
    <AgentSearchProvider>
      <div className='bg-background text-foreground flex min-h-svh flex-col'>
        <AgentSearchHeader />
        <main className={cn('flex-1', contentClassName)}>{children}</main>
      </div>
    </AgentSearchProvider>
  )
}

function AgentSearchHeader() {
  const { t } = useTranslation()
  const {
    commitKeyword,
    handleCancel,
    inputRef,
    keyword,
    setKeyword,
    setLongPressedRecordId,
  } = useAgentSearchPageContext()

  return (
    <header className='bg-background sticky top-0 z-20 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3'>
      <div className='flex items-center gap-3'>
        <div className='relative flex-1'>
          <Input
            autoFocus
            className='rounded-2 h-9 border-[0.5px] border-[#E1E3EF] bg-white text-[15px] text-[#20242d] shadow-[0px_2px_16px_rgba(96,119,170,0.16)] placeholder:text-[#8a92a0] focus-visible:ring-0'
            enterKeyHint='search'
            onChange={(event) => {
              setKeyword(event.target.value)
              if (!event.target.value.trim()) {
                setLongPressedRecordId(null)
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commitKeyword(keyword)
              }
            }}
            placeholder={t('agent.search.placeholder')}
            ref={inputRef}
            value={keyword}
          />
          <button
            aria-label={t('agent.search.placeholder')}
            className='absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#20242d] transition active:scale-95'
            onClick={() => {
              commitKeyword(keyword)
            }}
            type='button'
          >
            <Search className='h-5 w-5' strokeWidth={2.2} />
          </button>
        </div>

        <button
          className='shrink-0 text-sm font-medium text-[#22262B]'
          onClick={handleCancel}
          type='button'
        >
          {t('agent.search.cancel')}
        </button>
      </div>
    </header>
  )
}

export function useAgentSearchPageContext() {
  const context = useContext(AgentSearchContext)

  if (!context) {
    throw new Error(
      'useAgentSearchPageContext must be used within AgentSearchRouteShell'
    )
  }

  return context
}

// 按搜索关键词匹配智能体名称和描述
function filterSearchAgentsByKeyword(
  agents: SearchAgentCardItem[],
  keyword: string
) {
  const normalizedKeyword = keyword.trim().toLowerCase()

  if (!normalizedKeyword) {
    return agents
  }

  return agents.filter((agent) => {
    const name = agent.name?.toLowerCase() ?? ''
    const description = agent.description?.toLowerCase() ?? ''

    return (
      name.includes(normalizedKeyword) || description.includes(normalizedKeyword)
    )
  })
}

// 合并多来源智能体并按 id 去重
function uniqueSearchAgents(agents: SearchAgentCardItem[]) {
  const seenAgentIds = new Set<number>()

  return agents.filter((agent) => {
    if (seenAgentIds.has(agent.id)) {
      return false
    }

    seenAgentIds.add(agent.id)
    return true
  })
}
