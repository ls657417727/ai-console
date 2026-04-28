import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { Plus, RefreshCw, Search } from 'lucide-react'
import { Button } from '@gce/ui'
import { useNavigate } from '@tanstack/react-router'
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
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@gce/ui/components/select'
import { Input } from '@gce/ui/components/input'
import pluginDes1 from '@/assets/imgs/plugin-des-1.png'
import pluginDes2 from '@/assets/imgs/plugin-des-2.png'
import pluginDes3 from '@/assets/imgs/plugin-des-3.png'
import pluginDes4 from '@/assets/imgs/plugin-des-4.png'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 9

const pluginSteps = [
  {
    icon: pluginDes1,
    title: '第一步：创建插件',
    description: '从模板市场选择或从零创建，配置插件基本信息',
  },
  {
    icon: pluginDes2,
    title: '第二步：编写插件逻辑',
    description: '从模板市场选择或从零创建，配置插件基本信息',
  },
  {
    icon: pluginDes3,
    title: '第三步：测试与调试',
    description: '在线调试插件，验证功能是否符合预期',
  },
  {
    icon: pluginDes4,
    title: '第四步：发布到智能体',
    description: '将插件绑定到智能体，让AI助手拥有新能力',
  },
]

export default function Plugin() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const { activeSpace } = useAuth()
  const { t } = useTranslation('space')
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [nameKeyword, setNameKeyword] = useState('')
  const [statusValue, setStatusValue] = useState<string | undefined>(undefined)
  const [typeValue, setTypeValue] = useState<string | undefined>(undefined)
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null)
  const loadingMoreRef = useRef(false)
  const reachedListEndRef = useRef(false)
  const queryVersionRef = useRef(0)
  const nameSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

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
    setNameKeyword('')
    setStatusValue(undefined)
    setTypeValue(undefined)
    reset()
  }, [reset])

  const clearNameSearchTimer = useCallback(() => {
    if (!nameSearchTimerRef.current) return
    clearTimeout(nameSearchTimerRef.current)
    nameSearchTimerRef.current = null
  }, [])

  const triggerNameSearch = useCallback(
    (nextName: string) => {
      runSearch({
        ...(searchParams || {}),
        name: nextName.trim() ? nextName : undefined,
        status: statusValue,
        type: typeValue,
      })
    },
    [runSearch, searchParams, statusValue, typeValue]
  )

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

  const handleStatusChange = useCallback(
    (value: string) => {
      const nextValue = value === 'all' ? undefined : value
      setStatusValue(nextValue)
      runSearch({
        ...(searchParams || {}),
        name: nameKeyword.trim() ? nameKeyword : undefined,
        status: nextValue,
        type: typeValue,
      })
    },
    [runSearch, searchParams, nameKeyword, typeValue]
  )

  const handleTypeChange = useCallback(
    (value: string) => {
      const nextValue = value === 'all' ? undefined : value
      setTypeValue(nextValue)
      runSearch({
        ...(searchParams || {}),
        name: nameKeyword.trim() ? nameKeyword : undefined,
        status: statusValue,
        type: nextValue,
      })
    },
    [runSearch, searchParams, nameKeyword, statusValue]
  )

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
      <div className='bg-[#F8FAFC] rounded-[8px] p-[24px] mb-[16px]'>
        <div className='flex items-center justify-between gap-4'>
          {pluginSteps.map((step, index) => (
            <div key={index} className='flex flex-col items-center gap-[12px] flex-1'>
              <div className='w-[48px] h-[48px] flex items-center justify-center'>
                <img src={step.icon} alt={step.title} className='w-full h-full object-contain' />
              </div>
              <div className='flex flex-col items-center gap-[4px] text-center'>
                <div className='text-[14px] font-medium text-[#111827]'>{step.title}</div>
                <div className='text-[12px] text-[#6B7280] max-w-[200px]'>{step.description}</div>
              </div>
              {index < pluginSteps.length - 1 && (
                <div className='absolute' style={{ left: `${(index + 1) * 25 - 4}%`, top: '24px' }}>
                  <div className='w-[1px] h-[24px] bg-[#E5E7EB]' />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className='flex flex-col gap-4 pb-2'>
        <div className='flex items-center justify-between'>
          <Button onClick={() => navigate({ to: '/space/resource/plugin', search: { actionType: 'create' } })}>
            <Plus size={14} className="mr-1" />
            {t('plugin.create')}
          </Button>
          <div className='flex items-center gap-3'>
            <div className='relative w-[200px]'>
              <Input
                placeholder='规则名称'
                value={nameKeyword}
                onChange={handleNameInputChange}
                onKeyDown={handleNameInputKeyDown}
                className='h-[36px] pl-10 pr-8'
              />
              <Search className='absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]' />
            </div>
            <Select value={statusValue || 'all'} onValueChange={handleStatusChange}>
              <SelectTrigger className='w-[140px] h-[36px]'>
                <SelectValue placeholder='状态' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>全部</SelectItem>
                {statusOptions?.map((option: any) => (
                  <SelectItem key={option.value} value={String(option.value)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={typeValue || 'all'} onValueChange={handleTypeChange}>
              <SelectTrigger className='w-[140px] h-[36px]'>
                <SelectValue placeholder='类型' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>全部</SelectItem>
                {integrationTypes.map((option) => (
                  <SelectItem key={option.value} value={String(option.value)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant='outline'
              onClick={runReset}
              className='h-[36px] w-[36px] p-0'
            >
              <RefreshCw className='w-4 h-4' />
            </Button>
          </div>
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
