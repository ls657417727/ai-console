import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import TagTab from '@/components/common/tag-tab'
import EmptyComp from '@/components/common/empty-comp'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/auth-provider'
import {
  agentSceneTagListGet,
  agentSquareCollectPost,
  agentSquareCopyPost,
  agentSquarePageGet,
  type AgentSceneTagResponse,
  type AgentSquarePageGetParams,
  type AgentSquareResponse,
} from '@/servers'
import AgentSquareCard from './card'
import { useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { Button } from '@gce/ui'
import { StartBg } from '@/components/common/star-bg'
import { SearchInput } from '@/components/common/input-search'
import searchIconImg from '@/assets/imgs/search-icon.png'
import Loading from "@/components/common/loading"
import des1Img from '@/assets/imgs/des-1.png'
import des1ActiveImg from '@/assets/imgs/des-1-active.png'
import des2Img from '@/assets/imgs/des-2.png'
import des2ActiveImg from '@/assets/imgs/des-2-active.png'
import des3Img from '@/assets/imgs/des-3.png'
import des3ActiveImg from '@/assets/imgs/des-3-active.png'
import desBgImg from '@/assets/imgs/des-bg.png'

type TagOption = {
  label: string
  value: number
}

const PAGE_SIZE = 9

export default function RecommendAgent() {
  const navigate = useNavigate()
  const { toast, message } = useToast()
  const { t } = useTranslation('flow')
  const { activeSpace } = useAuth()
  const [tagOptions, setTagOptions] = useState<TagOption[]>([])
  const [loadingMore, setLoadingMore] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [nameKeyword, setNameKeyword] = useState('')
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null)
  const nameSearchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const loadingMoreRef = useRef(false)
  const reachedListEndRef = useRef(false)
  const queryVersionRef = useRef(0)

  const flowTypeOptions = [
    { value: 1, label: t('buildPage.flowType.skill') },
    { value: 2, label: t('buildPage.flowType.workflow') },
    { value: 3, label: t('buildPage.flowType.assistant') },
  ]
  const allowCopyOptions = [
    { value: true, label: t('buildPage.search.allowCopyYes') },
    { value: false, label: t('buildPage.search.allowCopyNo') },
  ]

  const filterSearchOptions = useMemo<TableFormSearchConfig<AgentSquarePageGetParams>>(
    () => ({
      searchFields: [
        {
          label: t('buildPage.search.type'),
          key: 'flow_type',
          type: 'select',
          options: flowTypeOptions,
          itemWidth: 180,
          placeholder: t('buildPage.search.type'),
        },
        {
          label: t('buildPage.search.allowCopy'),
          key: 'allow_copy',
          type: 'select',
          options: allowCopyOptions,
          itemWidth: 180,
          placeholder: t('buildPage.search.allowCopy'),
        },
      ],
    }),
    [allowCopyOptions, flowTypeOptions, t]
  )

  useEffect(() => {
    const loadTags = async () => {
      const { data, error } = await agentSceneTagListGet({ status: 1 })
      if (error) return
      const options = (data ?? []).map((item: AgentSceneTagResponse) => ({
        label: item.tagName,
        value: item.id,
      }))
      setTagOptions(options)
    }
    void loadTags()
  }, [])

  const resetParams = () => ({
    name: undefined,
    flow_type: undefined,
    tag_id: undefined,
    allow_copy: undefined,
  })

  const {
    pagination,
    data,
    loading,
    search,
    searchParams,
    setSearchParams,
    reset,
    setData,
  } = useTable({
    pageSize: PAGE_SIZE,
    apiParams: resetParams(),
    apiFn: agentSquarePageGet,
  })

  const runSearch = useCallback(
    (form: AgentSquarePageGetParams = {}) => {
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

  const handleDetail = (item: AgentSquareResponse) => {
    if (!item.id) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    navigate({
      to: '/recommend/agent/view/$flowType/$id',
      params: { flowType: String(item.flowType), id: String(item.id) },
    })
  }

  const handleCopy = async (item: AgentSquareResponse) => {
    if (!item.id) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    if (item.allowCopy === false) {
      toast.warning(t('buildPage.copyNotAllowed'))
      return
    }
    if (!activeSpace?.id) {
      toast.error(t('buildPage.selectSpaceFirst'))
      return
    }
    const { error } = await agentSquareCopyPost({
      flowId: item.id,
      flowType: item.flowType,
      spaceId: activeSpace.id as number,
    })
    if (error) return
    message({
      title: t('buildPage.copySuccessTitle'),
      variant: 'success',
      description: t('buildPage.copySuccessDesc'),
    })
    navigate({ to: '/space/build' })
  }

  const handleCollect = async (item: AgentSquareResponse) => {
    if (!item.id) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    const nextCollected = !item.isCollected
    setData((prev) =>
      prev.map((entry) => {
        if (entry.id !== item.id) return entry
        const nextCount =
          typeof entry.collectCount === 'number'
            ? Math.max(0, entry.collectCount + (nextCollected ? 1 : -1))
            : entry.collectCount
        return {
          ...entry,
          isCollected: nextCollected,
          collectCount: nextCount,
        }
      })
    )
    agentSquareCollectPost({
      flowId: item.id,
      flowType: item.flowType,
    })
  }

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || loadingMoreRef.current) return

    const nextPage = currentPage + 1
    const requestVersion = queryVersionRef.current
    loadingMoreRef.current = true
    setLoadingMore(true)

    try {
      const { data: pageData, error } = await agentSquarePageGet({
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
      const currentData = data
      const exists = new Set(currentData.map((item) => `${item.id ?? 'none'}_${item.flowType}`))
      const merged = [...currentData]

      nextContent.forEach((item) => {
        const key = `${item.id ?? 'none'}_${item.flowType}`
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
  }, [currentPage, data, hasMore, loading, pagination.total, searchParams, setData])

  useEffect(() => {
    if (reachedListEndRef.current) {
      setHasMore(false)
      return
    }
    const total = pagination.total || 0
    setHasMore(data.length < total)
  }, [data.length, pagination.total])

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

  const showInitialLoading = loading && data.length === 0 && currentPage === 1

  return (
    <div className='card-page relative flex min-h-0 flex-1 flex-col bg-[#FAFBFC]'>
      <div className='absolute top-0 w-full'>
        <StartBg />
      </div>
      <div className='relative z-10 mx-auto flex min-h-0 w-full max-w-[1604px] flex-1 flex-col gap-10 box-border px-8'>
        <div className='flex flex-col items-center gap-6 pt-10'>
          <h1 className='text-[24px] font-semibold leading-none text-text-primary'>
            {t('agentSquare.title')}
          </h1>
          <div className='flex w-full items-center justify-center gap-6'>
            <div className='w-full max-w-[320px]'>
              <SearchInput
                className='h-[34px] rounded-[4px] border-0 bg-white shadow-[0px_2px_8px_0px_rgba(0,0,0,0.04)] has-[[data-slot=input-group-control]:focus-visible]:ring-0'
                inputClassName='h-[34px] border-none text-[14px] placeholder:text-[#9399A1]'
                placeholder={t('buildPage.search.name')}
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
              onClick={() => navigate({ to: '/space/build', search: { actionType: 'create' } })}
            >
              <Plus></Plus>
              {t('buildPage.createAgent')}
            </Button>
          </div>
        </div>

        <div className='relative rounded-[8px] border border-[#E1E3EF] bg-white p-[24px] overflow-hidden'>
          <div className='absolute right-0 top-0 h-full w-[300px] bg-no-repeat bg-right bg-contain' style={{ backgroundImage: `url(${desBgImg})` }}></div>
          <div className='relative z-10 flex flex-col gap-4'>
            <h2 className='text-[16px] font-semibold text-text-primary'>
              快速创建你的校园专属智能体
            </h2>
            <div className='grid grid-cols-3 gap-4'>
              <div className='group flex items-center gap-4 p-4 rounded-[8px] border border-transparent transition-all duration-300 hover:border-[#38F] hover:bg-[rgba(51,136,255,0.05)] cursor-pointer'>
                <div className='relative flex-shrink-0'>
                  <img src={des1Img} className='w-[60px] h-[60px] transition-opacity duration-300 group-hover:opacity-0' alt='' />
                  <img src={des1ActiveImg} className='absolute top-0 left-0 w-[60px] h-[60px] transition-opacity duration-300 opacity-0 group-hover:opacity-100' alt='' />
                </div>
                <div className='flex flex-col gap-1'>
                  <h3 className='text-[14px] font-semibold text-text-primary flex items-center gap-1'>
                    零代码搭建
                    <span className='inline-flex items-center justify-center w-[16px] h-[16px] rounded-full bg-[#E5E9F2] text-[10px] text-text-regular'>?</span>
                  </h3>
                  <p className='text-[12px] text-text-regular leading-[18px]'>
                    对话、可视化拖拽，快速适配教务、学工等全场景
                  </p>
                </div>
              </div>

              <div className='group flex items-center gap-4 p-4 rounded-[8px] border border-transparent transition-all duration-300 hover:border-[#38F] hover:bg-[rgba(51,136,255,0.05)] cursor-pointer'>
                <div className='relative flex-shrink-0'>
                  <img src={des2Img} className='w-[60px] h-[60px] transition-opacity duration-300 group-hover:opacity-0' alt='' />
                  <img src={des2ActiveImg} className='absolute top-0 left-0 w-[60px] h-[60px] transition-opacity duration-300 opacity-0 group-hover:opacity-100' alt='' />
                </div>
                <div className='flex flex-col gap-1'>
                  <h3 className='text-[14px] font-semibold text-text-primary'>
                    多能力集成
                  </h3>
                  <p className='text-[12px] text-text-regular leading-[18px]'>
                    知识库+工作流+插件+数据库，全能力赋能
                  </p>
                </div>
              </div>

              <div className='group flex items-center gap-4 p-4 rounded-[8px] border border-transparent transition-all duration-300 hover:border-[#38F] hover:bg-[rgba(51,136,255,0.05)] cursor-pointer'>
                <div className='relative flex-shrink-0'>
                  <img src={des3Img} className='w-[60px] h-[60px] transition-opacity duration-300 group-hover:opacity-0' alt='' />
                  <img src={des3ActiveImg} className='absolute top-0 left-0 w-[60px] h-[60px] transition-opacity duration-300 opacity-0 group-hover:opacity-100' alt='' />
                </div>
                <div className='flex flex-col gap-1'>
                  <h3 className='text-[14px] font-semibold text-text-primary'>
                    一键发布
                  </h3>
                  <p className='text-[12px] text-text-regular leading-[18px]'>
                    快速上线，助力校园数字化管理与服务升级
                  </p>
                </div>
              </div>
            </div>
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
                  tag_id: typeof val === 'number' ? val : undefined,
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
          {data.length ? (
            <div className='flex flex-col gap-4 pb-6'>
              <div className='grid grid-cols-[repeat(auto-fill,minmax(373px,1fr))] gap-[16px]'>
                {data.map((item) => (
                  <AgentSquareCard
                    key={`${item.id}_${item.flowType}`}
                    data={item}
                    onDetail={() => handleDetail(item)}
                    onCopy={() => handleCopy(item)}
                    onCollect={() => handleCollect(item)}
                  />
                ))}
              </div>
              <div ref={loadMoreSentinelRef} className='h-1 w-full' />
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
