import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { useTranslation } from 'react-i18next'
import TagTab from '@/components/common/tag-tab'
import EmptyComp from '@/components/common/empty-comp'
import { useDict } from '@/hooks/use-dict'
import { useTable } from '@/hooks/use-table'
import {
  assistantModelToolsSquarePageGet,
  type AssistantModelToolsSquarePageGetParams,
  type ModelToolsSquareResponse,
} from '@/servers'
import PluginSquareCard from './card'
import { Plus } from 'lucide-react'
import { Button } from '@gce/ui'
import { useToast } from '@/hooks/use-toast'
import { useNavigate } from '@tanstack/react-router'
import { cachePluginDetail } from '@/features/space/resource/plugin/utils'
import { StartBg } from '@/components/common/star-bg'
import { SearchInput } from '@/components/common/input-search'
import searchIconImg from '@/assets/imgs/search-icon.png'
import Loading from '@/components/common/loading'

const INTEGRATION_TYPES = [
  { value: '1', label: 'API' },
  { value: '2', label: 'MCP' },
]

const PAGE_SIZE = 9

export default function RecommendPlugin() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const { data: tagOptions, dataMap: tagMap } = useDict('model_tools_tag')
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [nameKeyword, setNameKeyword] = useState('')
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null)
  const nameSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loadingMoreRef = useRef(false)
  const reachedListEndRef = useRef(false)
  const queryVersionRef = useRef(0)

  const sourceOptions = [
    { value: '1', label: t('recommendPlugin.filters.source.official') },
    { value: '0', label: t('recommendPlugin.filters.source.thirdParty') },
  ]
  const authOptions = [
    { value: '1', label: t('recommendPlugin.filters.auth.required') },
    { value: '0', label: t('recommendPlugin.filters.auth.none') },
  ]
  const payOptions = [
    { value: '1', label: t('recommendPlugin.filters.pay.paid') },
    { value: '0', label: t('recommendPlugin.filters.pay.free') },
  ]

  const filterSearchOptions = useMemo<TableFormSearchConfig<AssistantModelToolsSquarePageGetParams>>(
    () => ({
      searchFields: [
        {
          label: t('recommendPlugin.search.sourceType'),
          key: 'system',
          type: 'select',
          options: sourceOptions,
          itemWidth: 180,
          placeholder: t('recommendPlugin.search.sourceType'),
        },
        {
          label: t('recommendPlugin.search.authConfig'),
          key: 'auth_status',
          type: 'select',
          options: authOptions,
          itemWidth: 180,
          placeholder: t('recommendPlugin.search.authConfig'),
        },
        {
          label: t('recommendPlugin.search.payType'),
          key: 'pay_status',
          type: 'select',
          options: payOptions,
          itemWidth: 180,
          placeholder: t('recommendPlugin.search.payType'),
        },
        {
          label: t('recommendPlugin.search.integrationType'),
          key: 'type',
          type: 'select',
          options: INTEGRATION_TYPES,
          itemWidth: 180,
          placeholder: t('recommendPlugin.search.integrationType'),
        },
      ],
    }),
    [authOptions, payOptions, sourceOptions, t]
  )

  const resetParams = () => ({
    name: undefined,
    system: undefined,
    auth_status: undefined,
    pay_status: undefined,
    type: undefined,
    tag_id: undefined,
  })

  const {
    pagination,
    data: pluginData,
    loading,
    search,
    searchParams,
    setSearchParams,
    reset,
    setData,
  } = useTable({
    pageSize: PAGE_SIZE,
    apiParams: resetParams(),
    apiFn: assistantModelToolsSquarePageGet,
  })

  const runSearch = useCallback(
    (form: AssistantModelToolsSquarePageGetParams = {}) => {
      queryVersionRef.current += 1
      reachedListEndRef.current = false
      setCurrentPage(1)
      setHasMore(false)
      search(form)
    },
    [search]
  )

  const runReset = useCallback(() => {
    queryVersionRef.current += 1
    reachedListEndRef.current = false
    setCurrentPage(1)
    setHasMore(false)
    reset()
  }, [reset])

  const triggerNameSearch = useCallback(
    (nextName: string) => {
      runSearch({
        ...(searchParams || {}),
        name: nextName.trim() ? nextName : undefined,
      })
    },
    [runSearch, searchParams]
  )

  const clearNameSearchTimer = useCallback(() => {
    if (!nameSearchTimerRef.current) return
    clearTimeout(nameSearchTimerRef.current)
    nameSearchTimerRef.current = null
  }, [])

  const handleNameInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const nextName = event.target.value
      setNameKeyword(nextName)
      clearNameSearchTimer()
      nameSearchTimerRef.current = setTimeout(() => {
        triggerNameSearch(nextName)
        nameSearchTimerRef.current = null
      }, 300)
    },
    [clearNameSearchTimer, triggerNameSearch]
  )

  const handleNameInputKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== 'Enter') return
      clearNameSearchTimer()
      triggerNameSearch(nameKeyword)
    },
    [clearNameSearchTimer, nameKeyword, triggerNameSearch]
  )

  useEffect(() => {
    setNameKeyword(typeof searchParams?.name === 'string' ? searchParams.name : '')
  }, [searchParams?.name])

  useEffect(
    () => () => {
      clearNameSearchTimer()
    },
    [clearNameSearchTimer]
  )

  const handleDetail = (item: ModelToolsSquareResponse) => {
    if (!item.id) {
      toast.error(t('plugin.missingPluginId'))
      return
    }
    cachePluginDetail(item)
    navigate({
      to: '/recommend/plugin/view',
      search: { id: String(item.id) },
    })
  }

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || loadingMoreRef.current) return

    const nextPage = currentPage + 1
    const requestVersion = queryVersionRef.current
    loadingMoreRef.current = true
    setLoadingMore(true)

    try {
      const { data: pageData, error } = await assistantModelToolsSquarePageGet({
        ...(searchParams || {}),
        current: nextPage,
        size: PAGE_SIZE,
      })
      if (requestVersion !== queryVersionRef.current) return
      if (error) {
        reachedListEndRef.current = true
        setHasMore(false)
        return
      }

      const nextContent = pageData?.content || []
      const total = pageData?.page?.total || pagination.total || 0
      const currentData = pluginData
      const exists = new Set(currentData.map((item) => `${item.id ?? 'none'}`))
      const merged = [...currentData]

      nextContent.forEach((item) => {
        const key = `${item.id ?? 'none'}`
        if (!exists.has(key)) {
          exists.add(key)
          merged.push(item)
        }
      })

      const hasNewItems = merged.length > currentData.length
      const reachedTotal = total > 0 && merged.length >= total
      const shouldStop = !hasNewItems || nextContent.length === 0 || reachedTotal

      setData(merged)
      setCurrentPage(nextPage)

      if (shouldStop) {
        reachedListEndRef.current = true
        setHasMore(false)
      } else {
        reachedListEndRef.current = false
        setHasMore(true)
      }
    } finally {
      loadingMoreRef.current = false
      setLoadingMore(false)
    }
  }, [currentPage, pluginData, hasMore, loading, pagination.total, searchParams, setData])

  useEffect(() => {
    if (reachedListEndRef.current) {
      setHasMore(false)
      return
    }
    const total = pagination.total || 0
    setHasMore(pluginData.length < total)
  }, [pluginData.length, pagination.total])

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

  const showInitialLoading = loading && pluginData.length === 0 && currentPage === 1

  return (
    <div className='card-page relative flex min-h-0 flex-1 flex-col bg-[#FAFBFC]'>
      <div className='absolute top-0 w-full'>
        <StartBg />
      </div>
      <div className='relative z-10 mx-auto flex min-h-0 w-full max-w-[1604px] flex-1 flex-col gap-10 box-border px-8'>
        <div className='flex flex-col items-center gap-6 pt-10'>
          <div className='flex flex-col items-center gap-2'>
            <h1 className='text-[24px] font-semibold leading-none text-text-primary'>
              {t('recommendPlugin.hero.title')}
            </h1>
            <p className='text-[14px] leading-none text-[#4B618F]'>
              {t('recommendPlugin.hero.subtitle')}
            </p>
          </div>
          <div className='flex w-full items-center justify-center gap-6'>
            <div className='w-full max-w-[320px]'>
              <SearchInput
                className='h-[34px] rounded-[4px] border-0 bg-white shadow-[0px_2px_8px_0px_rgba(0,0,0,0.04)] has-[[data-slot=input-group-control]:focus-visible]:ring-0'
                inputClassName='h-[34px] border-none text-[14px] placeholder:text-[#9399A1]'
                placeholder={t('recommendPlugin.search.name')}
                value={nameKeyword}
                onChange={handleNameInputChange}
                onKeyDown={handleNameInputKeyDown}
                searchIcon={<img
                  src={searchIconImg}
                  className='h-[13px] w-[13px] min-w-[13px] max-w-none shrink-0'
                  alt=''
                />}
              />
            </div>
            <Button
              className='hover:opacity-90 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]'
              onClick={() => navigate({ to: '/space/resource/plugin', search: { actionType: 'create' } })}
            >
              <Plus></Plus>
              {t('plugin.create')}
            </Button>
          </div>
        </div>

        <div className='flex min-h-0 flex-1 flex-col'>
          <div className='py-4 flex items-start justify-between flex-wrap gap-12 overflow-hidden'>
            <TagTab
              className='min-w-100 flex-1'
              options={tagOptions}
              value={searchParams?.tag_id}
              onChange={(val) => {
                runSearch({
                  ...(searchParams || {}),
                  tag_id: val,
                })
              }}
            />
            <SearchForm
              className='!py-0'
              options={filterSearchOptions}
              onChange={setSearchParams}
              onSearch={runSearch}
              onReset={runReset}
            />
          </div>
          {pluginData.length ? (
            <div className='flex flex-col gap-4 pb-6'>
              <div className='grid grid-cols-[repeat(auto-fill,minmax(373px,1fr))] gap-[16px]'>
                {pluginData.map((item) => (
                  <PluginSquareCard key={item.id} data={item as any} tagMap={tagMap} onDetail={() => handleDetail(item)} />
                ))}
              </div>
              <div ref={loadMoreSentinelRef} className='h-1 w-full' />
              {loadingMore && (
                <div className='flex justify-center py-4'>
                  <div className='text-[14px] text-[#9399A1]'>加载中...</div>
                </div>
              )}
            </div>
          ) : (
            <div className='flex min-h-[320px] w-full items-center justify-center'>
              {showInitialLoading ? <Loading loading></Loading> : (
                <EmptyComp loading={false} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
