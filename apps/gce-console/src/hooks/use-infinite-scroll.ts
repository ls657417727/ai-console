import { useCallback, useEffect, useRef, useState } from 'react'
import type { RequestResult } from '@/servers/request/request'

type PageInfo = {
  total?: number
  size?: number
}

type ResData<T> = {
  code?: string
  message?: string
  data?: {
    page?: PageInfo
    content?: T[]
    empty?: boolean
  }
}

type ApiFn = (...args: any[]) => Promise<RequestResult<ResData<any>>>

interface UseInfiniteScrollOptions<F extends ApiFn> {
  pageSize?: number
  apiParams?: Parameters<F>[0]
  apiFn: F
  getItemKey?: (item: InferDataType<F>) => string | number
}

type InferDataType<F> = F extends (
  ...args: any[]
) => Promise<RequestResult<ResData<infer T>>>
  ? T
  : never

export function useInfiniteScroll<F extends ApiFn>(
  options: UseInfiniteScrollOptions<F>
) {
  const { apiFn, apiParams, pageSize = 10, getItemKey } = options
  const [searchParams, setSearchParams] = useState<Parameters<F>[0]>(
    apiParams || ({} as Parameters<F>[0])
  )
  const [data, setData] = useState<InferDataType<F>[]>([])
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [total, setTotal] = useState(0)

  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null)
  const loadingMoreRef = useRef(false)
  const reachedListEndRef = useRef(false)
  const queryVersionRef = useRef(0)
  const apiFnRef = useRef(apiFn)
  const pageSizeRef = useRef(pageSize)

  useEffect(() => {
    apiFnRef.current = apiFn
  }, [apiFn])

  useEffect(() => {
    pageSizeRef.current = pageSize
  }, [pageSize])

  const defaultGetItemKey = useCallback(
    (item: InferDataType<F>) => {
      if (getItemKey) return getItemKey(item)
      const id = (item as any).id
      const flowType = (item as any).flowType
      return flowType !== undefined ? `${id}_${flowType}` : String(id ?? 'none')
    },
    [getItemKey]
  )

  const loadFirstPage = useCallback(async () => {
    setLoading(true)
    try {
      const { data: pageData, error } = await apiFnRef.current({
        ...searchParams,
        current: 1,
        size: pageSizeRef.current,
      })
      if (error) {
        setData([])
        setTotal(0)
        setHasMore(false)
        return
      }

      const content = pageData?.content || []
      const pageTotal = pageData?.page?.total || 0

      setData(content)
      setTotal(pageTotal)
      setCurrentPage(1)
      setHasMore(content.length > 0 && content.length < pageTotal)
      reachedListEndRef.current = content.length === 0 || content.length >= pageTotal
    } finally {
      setLoading(false)
    }
  }, [searchParams])

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || loadingMoreRef.current) return

    const nextPage = currentPage + 1
    const requestVersion = queryVersionRef.current
    loadingMoreRef.current = true
    setLoadingMore(true)

    try {
      const { data: pageData, error } = await apiFnRef.current({
        ...searchParams,
        current: nextPage,
        size: pageSizeRef.current,
      })
      if (requestVersion !== queryVersionRef.current) return
      if (error) {
        reachedListEndRef.current = true
        setHasMore(false)
        return
      }

      const nextContent = pageData?.content || []
      const pageTotal = pageData?.page?.total || total

      if (nextContent.length === 0) {
        reachedListEndRef.current = true
        setHasMore(false)
        return
      }

      setData((prevData) => {
        const exists = new Set(prevData.map((item) => defaultGetItemKey(item)))
        const merged = [...prevData]

        nextContent.forEach((item) => {
          const key = defaultGetItemKey(item)
          if (!exists.has(key)) {
            exists.add(key)
            merged.push(item)
          }
        })

        const hasNewItems = merged.length > prevData.length
        const reachedTotal = pageTotal > 0 && merged.length >= pageTotal
        const shouldStop = !hasNewItems || nextContent.length === 0 || reachedTotal

        if (shouldStop) {
          reachedListEndRef.current = true
          setHasMore(false)
        } else {
          reachedListEndRef.current = false
          setHasMore(true)
        }

        return merged
      })

      setCurrentPage(nextPage)
    } finally {
      loadingMoreRef.current = false
      setLoadingMore(false)
    }
  }, [currentPage, hasMore, loading, searchParams, total, defaultGetItemKey])

  const search = useCallback((form: Parameters<F>[0] = {}) => {
    queryVersionRef.current += 1
    reachedListEndRef.current = false
    setCurrentPage(1)
    setHasMore(false)
    setSearchParams((prev) => ({
      ...prev,
      ...form,
    }))
  }, [])

  const reset = useCallback(() => {
    queryVersionRef.current += 1
    reachedListEndRef.current = false
    setCurrentPage(1)
    setHasMore(false)
    setSearchParams(apiParams || ({} as Parameters<F>[0]))
  }, [apiParams])

  useEffect(() => {
    loadFirstPage()
  }, [searchParams])

  useEffect(() => {
    if (reachedListEndRef.current) {
      setHasMore(false)
      return
    }
    setHasMore(data.length < total)
  }, [data.length, total])

  useEffect(() => {
    if (!hasMore || loadingMore) return

    const target = loadMoreSentinelRef.current
    if (!target) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            void loadMore()
          }
        })
      },
      {
        root: null,
        threshold: 0,
        rootMargin: '0px 0px 120px 0px',
      }
    )

    observer.observe(target)

    return () => {
      observer.disconnect()
    }
  }, [hasMore, loadMore, loadingMore])

  return {
    data,
    loading,
    loadingMore,
    currentPage,
    hasMore,
    total,
    searchParams,
    setSearchParams,
    setData,
    search,
    reset,
    loadMoreSentinelRef,
  }
}
