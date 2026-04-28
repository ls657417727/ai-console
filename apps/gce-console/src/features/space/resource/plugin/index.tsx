import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@gce/ui'
import { useNavigate } from '@tanstack/react-router'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { useTable } from '@/hooks/use-table'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/auth-provider'
import { useDict } from '@/hooks/use-dict'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { useTranslation } from 'react-i18next'
import PluginCard from './card'
import {
  assistantModelToolsDeletePost,
  assistantModelToolsPageGet,
  assistantModelToolsPublishPost,
  type AssistantModelToolsPageGetParams,
  type ModelToolsTypeResponse,
} from '@/servers'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import { cachePluginDetail } from './utils'
import TagTab from '@/components/common/tag-tab'

const PAGE_SIZE = 9

export default function Plugin() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const { activeSpace } = useAuth()
  const { t } = useTranslation('space')
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null)
  const loadingMoreRef = useRef(false)
  const reachedListEndRef = useRef(false)
  const queryVersionRef = useRef(0)

  const { data: statusOptions, dataMap: statusMap } = useDict('model_tools_status')
  const { data: tagOptions, dataMap: tagMap } = useDict('model_tools_tag')
  if (!activeSpace) return <SelectSpacePlaceholder />

  const integrationTypes = useMemo(
    () => [
      { value: '1', label: t('plugin.integration.api') },
      { value: '2', label: t('plugin.integration.mcp') },
    ],
    [t]
  )

  const resetParams = () => ({
    space_id: activeSpace.id as number,
    name: undefined,
    type: undefined,
    status: undefined,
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
    reload,
    setData,
  } = useTable({
    pageSize: PAGE_SIZE,
    apiParams: resetParams(),
    apiFn: assistantModelToolsPageGet,
    unInitData: !activeSpace?.id,
  })

  const runSearch = useCallback(
    (form: AssistantModelToolsPageGetParams = {}) => {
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

  if (!activeSpace) return <SelectSpacePlaceholder />

  const handleAction = async (
    action: 'delete' | 'publish',
    record: ModelToolsTypeResponse
  ) => {
    if (!record.id || !activeSpace?.id) return toast.error(t('missingRequiredParams'))

    const execute = async () => {
      const res = action === 'delete'
        ? await assistantModelToolsDeletePost({ id: Number(record.id), space_id: activeSpace.id as number })
        : await assistantModelToolsPublishPost({ id: Number(record.id), published: true, space_id: activeSpace.id as number })

      if (!res.error) {
        toast.success(action === 'delete' ? t('deleteSuccess') : t('plugin.publishSuccess'))
        reload()
      }
    }

    if (action === 'delete') {
      confirm({
        desc: t('plugin.deleteConfirmDesc'),
        onOk: execute,
      })
    } else if (action === 'publish') {
      confirm({
        desc: t('plugin.publishConfirm', { name: record.name ? `「${record.name}」` : '' }),
        onOk: execute,
      })
    }
  }

  const searchOptions: TableFormSearchConfig<any> = {
    searchFields: [
      { label: t('plugin.search.name'), key: 'name', type: 'input' },
      { label: t('plugin.search.integration'), key: 'type', type: 'select', options: integrationTypes },
      {
        label: t('plugin.search.status'),
        key: 'status',
        type: 'select',
        options: statusOptions,
      },
    ],
  }

  if (!activeSpace) return <SelectSpacePlaceholder />

  const handleEdit = (item: ModelToolsTypeResponse) => {
    if (!item.id) {
      toast.error(t('plugin.missingPluginId'))
      return
    }
    cachePluginDetail(item)
    navigate({
      to: '/space/resource/plugin',
      search: { actionType: 'edit', id: String(item.id) },
    })
  }

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || loadingMoreRef.current) return

    const nextPage = currentPage + 1
    const requestVersion = queryVersionRef.current
    loadingMoreRef.current = true
    setLoadingMore(true)

    try {
      const { data: pageData, error } = await assistantModelToolsPageGet({
        ...(searchParams || {}),
        space_id: activeSpace?.id as number,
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
  }, [currentPage, pluginData, hasMore, loading, pagination.total, searchParams, activeSpace?.id, setData])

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
    <div className='flex flex-col relative'>
      <div className='flex flex-col gap-4 pb-2'>
        <div className='flex items-center justify-between'>
          <Button onClick={() => navigate({ to: '/space/resource/plugin', search: { actionType: 'create' } })}>
            <Plus size={14} className="mr-1" />
            {t('plugin.create')}
          </Button>
          <SearchForm
            options={searchOptions}
            onChange={(values) => setSearchParams(values as AssistantModelToolsPageGetParams)}
            onSearch={(values) => runSearch(values as AssistantModelToolsPageGetParams)}
            onReset={runReset}
          />
        </div>
        <TagTab
          options={tagOptions}
          value={searchParams?.tag_id}
          onChange={(val) => {
            runSearch({
              ...(pagination as any).params,
              tag_id: val
            })
          }}
        />
      </div>
      <div className="flex-1 overflow-hidden flex flex-col gap-4 py-4 px-1 relative">
        <Loading loading={showInitialLoading} />
        {
          pluginData.length ?
            <div className='flex flex-col gap-4 pb-6'>
              <div className="grid gap-[16px] grid-cols-[repeat(auto-fill,minmax(380px,1fr))]">
                {
                  pluginData.map(item => (
                    <PluginCard
                      statusMap={statusMap}
                      tagMap={tagMap}
                      key={item.id}
                      data={item}
                      onEdit={() => handleEdit(item)}
                      onDelete={() => handleAction('delete', item)}
                      onPublish={() => handleAction('publish', item)}
                    />
                  ))
                }
              </div>
              <div ref={loadMoreSentinelRef} className='h-1 w-full' />
              {loadingMore && (
                <div className='flex justify-center py-4'>
                  <Loading loading={true} />
                </div>
              )}
            </div> :
            <div className='h-full w-full flex items-center justify-center'>
              {showInitialLoading ? <Loading loading></Loading> : (
                <EmptyComp loading={false} />
              )}
            </div>
        }
      </div>
    </div>
  )
}
