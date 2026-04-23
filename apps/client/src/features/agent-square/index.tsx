import React, {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FC,
  type ReactNode,
} from 'react'
import { useNavigate } from '@tanstack/react-router'
import appConfig from '@/config/app'
import type {
  AgentCategory,
  AgentItem,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  portalAgentSquareCommonGet,
  portalAgentSquareHotGet,
  portalAgentSquareListGet,
  portalAgentSquareMyGet,
  portalAgentSquarePageGet,
  portalAgentSquareTagsGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import { navigateToAppWithSso } from '@gce/sso-utils/sso-bridge'
import {
  Separator,
  Skeleton,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@gce/ui'
import { Button } from '@gce/ui/components/button'
import { Input } from '@gce/ui/components/input'
import { fi } from 'date-fns/locale'
import { Search, Share2, Plus, Anchor, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import bg from '@/assets/imgs/agentSquare/bg.png'
import doubao from '@/assets/imgs/agentSquare/doubao.png'
import emptyIcon from '@/assets/imgs/agentSquare/empty.svg'
import tabActive from '@/assets/imgs/agentSquare/tab-active.svg'
import defaultImg from '@/assets/imgs/default.png'
import { getAtaiAppDomain } from '@/lib/base-ur'
import { formatNumber, getImageUrlById } from '@/lib/utils'
import { usePageRequest, useRequest } from '@/hooks/use-request'
import PurpleButton from '@/components/common/purple-button'
import ResizeContainer from '@/components/common/resize-container'
import { NOIconMap } from './enums'

// const mapAgentToUi = (agent: AgentItem): UiAgent => ({
//   id: agent.id,
//   name: agent.name,
//   description: agent.description ?? '',
//   avatar: agent.logo ?? '',
//   author: agent.creator ?? '',
//   visits: agent.visitCount ?? 0,
//   favorites: 0,
// })

let _activeCategory: number | '' | 'all' = 'all'
let _activeTab = 0
let _myLoading = false
let _explorePageLoading = false
let _myListPagination = {
  current: 1,
  size: 30,
  total: 0,
}
let _explorePagePagination = {
  current: 1,
  size: 30,
  total: 0,
}

const AgentSquare: FC<AliveRouteProps> = ({ isFocus }) => {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState(0)
  const [activeCategory, setActiveCategory] = useState<'all' | '' | number>(
    'all'
  )
  const [keyword, setKeyword] = useState('')
  const [srcKeyword, setSrcKeyword] = useState('')
  const [logoUrlCache, setLogoUrlCache] = useState<Record<string, string>>({})
  const [pageConfig, setPageConfig] = useState({
    count: 0,
    columns: 2,
    rows: 0,
  })
  const { t } = useTranslation()
  const firstLoad = useRef(true)

  const { data: hotData, loading: hotLoading } = useRequest({
    api: portalAgentSquareHotGet,
  })

  const { data: commonData, loading: commonLoading } = useRequest({
    api: portalAgentSquareCommonGet,
  })

  const { data: tagsData, loading: tagsLoading } = useRequest({
    api: portalAgentSquareTagsGet,
  })

  const {
    data: exploreData,
    loading: exploreLoading,
    getData: exploreGetData,
    changeData: changeExploreData,
  } = useRequest({
    api: portalAgentSquareListGet,
    // immediate: false,
    clock: true,
  })

  const {
    data: explorePageData,
    loading: explorePageLoading,
    getData: explorePageGetData,
    updatePagination: updateExplorePagePagination,
    pagination: explorePagePagination,
    resetData: resetExplorePageData,
  } = usePageRequest({
    api: portalAgentSquarePageGet,
    clock: true,
    append: true,
  })

  const {
    data: myListData,
    loading: myLoading,
    getData: getMyListData,
    updatePagination: updateMyListPagination,
    pagination: myListPagination,
    resetData: resetMyListData,
  } = usePageRequest({
    api: portalAgentSquareMyGet,
    // immediate: false,
    clock: true,
    append: true,
    size: 60,
  })

  const categories = useMemo<
    Array<{ key: 'all' | '' | number; label: string }>
  >(() => {
    const apiCategories = (tagsData ?? []).map((item: AgentCategory) => ({
      key: item.id,
      label: item.name,
    }))
    return [
      { key: 'all', label: t('agentSquare.all') },
      ...apiCategories,
      { key: '', label: t('agentSquare.other') },
    ]
  }, [tagsData, t])

  const isTopLoading = useMemo(
    () => hotLoading || commonLoading,
    [hotLoading, commonLoading]
  )
  const isQuestionLoading = useMemo(
    () => tagsLoading || exploreLoading || explorePageLoading,
    [tagsLoading, exploreLoading, explorePageLoading]
  )

  useEffect(() => {
    const mainContainer = document.getElementById('main-container')
    if (mainContainer) {
      mainContainer.addEventListener('scroll', onScroll)
    }

    return () => {
      if (mainContainer) {
        mainContainer.removeEventListener('scroll', onScroll)
      }
    }
  }, [])

  useEffect(() => {
    if (activeCategory === 'all' || pageConfig.count === 0) return
    resetExplorePageData()
    const size = pageConfig.count + pageConfig.columns * 3 || 30
    updateExplorePagePagination({ size })
    explorePageGetData(
      activeCategory === '' ? {} : { tag_id: activeCategory as number }
    )
  }, [pageConfig, activeCategory])

  _activeCategory = activeCategory
  _activeTab = activeTab
  _myListPagination = myListPagination
  _myLoading = myLoading
  _explorePageLoading = explorePageLoading
  _explorePagePagination = explorePagePagination

  const clock = useRef(false)

  // 滚动加载我的数据
  async function onScroll(params: Event) {
    if (_myLoading || _explorePageLoading) return
    if (clock.current) return
    try {
      clock.current = true
      const page = _activeTab === 0 ? _explorePagePagination : _myListPagination
      const { scrollTop, scrollHeight, clientHeight } =
        params.target as HTMLElement
      if (
        scrollTop + clientHeight >= scrollHeight - 200 &&
        page.current * page.size < page.total
      ) {
        if (_activeCategory !== 'all' && _activeTab === 0) {
          updateExplorePagePagination({ current: page.current + 1 })
          explorePageGetData(
            _activeCategory === '' ? {} : { tag_id: _activeCategory }
          )
        }
        if (_activeTab === 1) {
          updateMyListPagination({ current: page.current + 1 })
          await getMyListData()
        }
      }
    } finally {
      clock.current = false
    }
  }

  // 切换tab
  function handleChangeTab(idx: number) {
    setActiveTab(idx)
    if (srcKeyword) {
      setKeyword('')
      onSrc('')
    }

    firstLoad.current = true
  }

  // 切换标签
  function handleChangeTag(key: 'all' | '' | number) {
    setActiveCategory(key)
  }

  // 跳转创建智能体
  function toCreate() {
    navigateToAppWithSso(`${getAtaiAppDomain()}/space/build`, 'self', {
      ataiDomain: window.serverConfig?.ATAI_DOMAIN,
      clientDomain: window.serverConfig?.CLIENT_DOMAIN,
      tokenKey: appConfig.localStorage.tokenKey,
    })
  }

  // 渲染列表dom
  function getListDom() {
    if (activeCategory !== 'all') {
      const tagName =
        tagsData?.find((i) => i.id === activeCategory)?.name ||
        t('agentSquare.other')
      return (
        <div className='mb-[20px]'>
          <h2 className='text-text-primary mb-4 text-xl font-bold'>
            {tagName}
          </h2>

          {(explorePageData?.content && explorePageData?.content.length > 0) ||
          isQuestionLoading ? (
            <Container
              onPageCapacityChange={(e) => {
                if (firstLoad.current) {
                  setPageConfig(e)
                  firstLoad.current = false
                  return
                }
                const size = e.count + e.columns * 3 || 30
                updateExplorePagePagination({ size })
              }}
            >
              {explorePageData?.content.map((agent, idx) => (
                <BoxDom
                  key={`${agent.id}-${idx}`}
                  agent={agent}
                  logoUrlCache={logoUrlCache}
                  setLogoUrlCache={setLogoUrlCache}
                />
              ))}
              {isQuestionLoading &&
                Array.from({ length: explorePagePagination.size }).map(
                  (_, cardIndex) => AgentCardSkeleton(`question-${cardIndex}`)
                )}
            </Container>
          ) : (
            <Empty
              description={
                <p className='c-[#5F6873] text-[14px]'>
                  {t('agentSquare.empty4')}
                </p>
              }
            />
          )}
        </div>
      )
    }
    if (isQuestionLoading) {
      return Array.from({ length: 2 }).map((_, sectionIndex) => (
        <div className='mb-[20px]' key={`question-skeleton-${sectionIndex}`}>
          <Skeleton className='mb-4 h-7 w-36' />
          <Container>
            {Array.from({ length: 40 }).map((_, cardIndex) =>
              AgentCardSkeleton(`question-${sectionIndex}-${cardIndex}`)
            )}
          </Container>
        </div>
      ))
    }
    return exploreData?.map((i) => (
      <div className='mb-[20px]' key={i.tagId}>
        <h2 className='text-text-primary mb-4 text-xl font-bold'>
          {i.tagName}
        </h2>
        <Container
          onPageCapacityChange={(e) => {
            for (const item of exploreData) {
              item.agents = item.agents?.slice(0, e.columns * 3) || []
            }
            changeExploreData(exploreData)
          }}
        >
          {i.agents?.map((agent, idx) => (
            <BoxDom
              key={`${agent.id}-${idx}`}
              agent={agent}
              logoUrlCache={logoUrlCache}
              setLogoUrlCache={setLogoUrlCache}
            />
          ))}
        </Container>
      </div>
    ))
  }

  // 搜索
  function onSrc(src?: string) {
    const keywords = src ?? keyword
    setSrcKeyword(keywords)
    if (activeTab === 0) {
      if (activeCategory === 'all') {
        exploreGetData({ keyword: keywords })
      } else {
        resetExplorePageData()
        explorePageGetData({
          keyword: keywords,
          current: 1,
          size: 100,
          tag_id: (activeCategory as any) || undefined,
        })
      }
      return
    }
    resetMyListData()
    getMyListData({ name: keywords })
  }

  return (
    <div className='space-y-5 p-4 md:space-y-6 md:p-6'>
      {/* 顶部导航栏 */}
      <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
        {/* 左侧标签 */}
        <div className='flex flex-wrap items-center gap-x-6 gap-y-2'>
          {[t('agentSquare.explore'), t('agentSquare.myAgents')].map(
            (i, idx) => (
              <div
                key={i}
                onClick={() => handleChangeTab(idx)}
                className={`font-[PingFang SC] relative cursor-pointer transition-colors ${
                  activeTab === idx
                    ? 'text-[18px] font-medium text-[#22262B] md:text-[20px] dark:text-white'
                    : 'text-[16px] font-normal text-[#5F6873] md:text-[18px] dark:text-gray-400'
                }`}
              >
                <p className='relative z-2'>{i}</p>
                {activeTab === idx && (
                  <img
                    className='absolute right-[-8px] bottom-[-2px] z-1 md:right-[-10px]'
                    src={tabActive}
                    alt=''
                  />
                )}
              </div>
            )
          )}
        </div>

        {/* 右侧搜索和创建 */}
        <div className='flex w-full flex-col gap-3 sm:flex-row md:w-auto md:items-center md:gap-0 md:space-x-4'>
          <div className='relative w-full md:w-auto'>
            <Input
              placeholder={t('agentSquare.searchPlaceholder')}
              className='w-full pr-16 md:w-64'
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onSrc()
                }
              }}
            />
            {keyword ? (
              <X
                className='text-muted-foreground absolute top-1/2 right-9 h-4 w-4 -translate-y-1/2 transform cursor-pointer'
                onClick={() => {
                  setKeyword('')
                  onSrc('')
                }}
              />
            ) : null}
            <Search
              className='text-muted-foreground px-5px absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 transform cursor-pointer'
              onClick={() => {
                onSrc()
              }}
            />
          </div>
          <PurpleButton
            isActive
            gradation
            onClick={toCreate}
            className='px-4 text-sm font-normal'
          >
            <Plus className='h-4 w-4' />
            {t('agentSquare.createAgent')}
          </PurpleButton>
          {/* <Button
            className='flex h-9 w-full items-center justify-center gap-1 bg-gradient-to-r from-[#38F] to-[#B168FF] px-4 text-white sm:w-auto md:h-8'
            onClick={toCreate}
          >
            <Plus className='h-4 w-4' />
            {t('agentSquare.createAgent')}
          </Button> */}
        </div>
      </div>

      <div className={activeTab === 0 ? 'block' : 'hidden'}>
        {/* 热门和常用区域 */}
        <div className='flex flex-col gap-4 md:flex-row md:gap-0 md:space-x-6'>
          {/* 本周热门 */}
          <div className='rounded-8px relative flex-1 rounded-[10px] bg-[linear-gradient(248deg,_#A9C7FF_14.46%,_#4F78FF_85.54%)] p-4'>
            <div className='mb-4 flex items-center justify-between'>
              <h3 className='text-base font-semibold text-white md:text-lg'>
                {t('agentSquare.weeklyHot')}
              </h3>
            </div>
            <img
              className='absolute top-[0px] right-[8px] h-[72px] w-[72px] md:right-[13px] md:h-[96px] md:w-[96px]'
              src={bg}
              alt=''
            />
            <div className='no-scrollbar flex gap-3 overflow-x-auto pb-1 md:space-x-3 md:overflow-visible md:pb-0'>
              {isTopLoading
                ? Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={`hot-skeleton-${index}`}
                      className='min-w-[160px] rounded-lg bg-white/20 p-3 backdrop-blur-sm md:w-[32%] md:min-w-0'
                    >
                      <Skeleton className='mb-1 h-[20px] w-4/5' />
                      <div className='mt-[15px] flex items-center justify-between'>
                        <Skeleton className='h-[18px] w-16' />
                        <Skeleton className='h-[20px] w-6 rounded-full' />
                      </div>
                    </div>
                  ))
                : hotData?.hotAgents?.map((agent, index) => (
                    <div
                      key={agent.id}
                      className='min-w-[160px] cursor-pointer hover:bg-white/30 rounded-lg bg-white/20 p-3 backdrop-blur-sm md:w-[32%] md:min-w-0'
                      onClick={() => {
                        void navigate({
                          to: '/agent-chat',
                          search: { agentId: agent.id, type: agent.flowType },
                        })
                      }}
                    >
                      <div
                        title={agent.name}
                        className='mb-1 truncate font-medium text-white'
                      >
                        {agent.name}
                      </div>
                      <div className='mt-[15px] flex w-full items-center justify-between'>
                        <div className='text-[12px] text-white/80'>
                          {t('agentSquare.visitCount')}：
                          {formatNumber(agent.visitCount, {
                            abbreviate: true,
                          })}
                        </div>
                        <img
                          className='mb-[-4px] h-[24px] w-[24px]'
                          src={NOIconMap[index]}
                          alt=''
                        />
                      </div>
                    </div>
                  ))}
            </div>
          </div>
          {/* 最常用 */}
          {commonData?.commonAgents && commonData?.commonAgents.length > 0 && (
            <div
              className='rounded-8px w-full flex-1 rounded-[10px] p-4'
              style={{
                background: 'linear-gradient(180deg, #E3FAFF 0%, #EEF1FF 100%)',
              }}
            >
              <div className='mb-4 flex items-center justify-between'>
                <h3 className='text-base font-semibold text-[#22262B] md:text-lg'>
                  {t('agentSquare.mostUsed')}
                </h3>
              </div>
              <div className='no-scrollbar flex gap-3 overflow-x-auto pb-1 md:space-x-3 md:overflow-visible md:pb-0'>
                {isTopLoading
                  ? Array.from({ length: 3 }).map((_, index) => (
                      <div
                        key={`common-skeleton-${index}`}
                        className='min-w-[160px] rounded-lg border border-[#FFF] bg-[#FFFFFF33] p-3 shadow-[0_2px_10px_0_rgba(0,0,0,0.10)] md:w-[32%] md:min-w-0'
                      >
                        <Skeleton className='mb-1 h-[20px] w-4/5' />
                        <div className='mt-[15px] flex w-full items-center justify-between'>
                          <Skeleton className='h-[18px] w-16' />
                          <Skeleton className='h-[20px] w-6 rounded-full' />
                        </div>
                      </div>
                    ))
                  : commonData?.commonAgents?.map((agent, index) => (
                      <div
                        key={agent.id}
                        className='min-w-[160px] rounded-lg border border-[#FFF] bg-[#FFFFFF33] p-3 shadow-[0_2px_10px_0_rgba(0,0,0,0.10)] md:w-[32%] md:min-w-0'
                      >
                        <div
                          title={agent.name}
                          className='mb-1 truncate font-medium text-black'
                        >
                          {agent.name}
                        </div>
                        <div className='mt-[15px] flex w-full items-center justify-between'>
                          <div className='text-[12px] text-[#5F6873]'>
                            {t('agentSquare.usageCount')}：
                            {formatNumber(agent.visitCount, {
                              abbreviate: true,
                            })}
                          </div>
                          <img
                            className='mb-[-4px] h-[24px] w-[24px]'
                            src={NOIconMap[index]}
                            alt=''
                          />
                        </div>
                      </div>
                    ))}
              </div>
            </div>
          )}
        </div>

        {/* 分类标签 */}
        <div className='no-scrollbar my-[20px] overflow-x-auto'>
          <div className='flex w-full min-w-full gap-3 md:min-w-0 md:flex-wrap'>
            {tagsLoading
              ? new Array(9)
                  .fill('')
                  .map((i, index) => (
                    <Skeleton
                      key={`tag-skeleton-${index}`}
                      className='h-[35px] w-[88px] shrink-0 rounded-lg font-medium md:w-1/9'
                    />
                  ))
              : categories.map((category) => (
                  <PurpleButton
                    key={`tag-${category.key}`}
                    isActive={activeCategory === category.key}
                    onClick={() => handleChangeTag(category.key)}
                    className='bg-muted min-h-[35px] shrink-0 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap md:px-4'
                  >
                    {category.label}
                  </PurpleButton>
                ))}
          </div>
        </div>

        {getListDom()}
      </div>

      <div className={activeTab === 1 ? 'block' : 'hidden'}>
        {myListData?.content && myListData?.content?.length > 0 || myLoading ? (
          <Container
            onPageCapacityChange={(e) => {
              const size = e.count + e.columns * 3 || 30
              if (firstLoad.current) {
                resetMyListData()
                updateMyListPagination({ size })
                getMyListData()
                firstLoad.current = false
                return
              }
              updateMyListPagination({ size })
            }}
          >
            {myListData?.content?.map((agent, idx) => (
              <BoxDom
                key={`${agent.id}-${idx}`}
                agent={agent}
                logoUrlCache={logoUrlCache}
                setLogoUrlCache={setLogoUrlCache}
              />
            ))}
            {myLoading &&
              Array.from({ length: myListPagination.size }).map((_, index) =>
                AgentCardSkeleton(`my-skeleton-${index}`)
              )}
          </Container>
        ) : (
          <Empty
            description={
              <p className='c-[#5F6873] text-[14px]'>
                {t('agentSquare.empty1')}
                <span
                  className='cursor-pointer font-medium text-[#316DF2]'
                  onClick={toCreate}
                >
                  {t('agentSquare.empty2')}
                </span>
                {t('agentSquare.empty3')}
              </p>
            }
          />
        )}
      </div>
    </div>
  )
}

function Container({
  children,
  onPageCapacityChange,
}: {
  children: ReactNode
  onPageCapacityChange?: (e: {
    count: number
    columns: number
    rows: number
  }) => void
}) {
  return (
    <ResizeContainer
      minItemWidth={300}
      minColumns={1}
      maxColumns={5}
      onPageCapacityChange={onPageCapacityChange}
    >
      {children}
    </ResizeContainer>
  )
}

function BoxDom({
  agent,
  logoUrlCache,
  setLogoUrlCache,
}: {
  agent: AgentItem
  logoUrlCache: Record<string, string>
  setLogoUrlCache: (cache: Record<string, any>) => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fillAgentLogos()
  }, [agent, logoUrlCache])

  const fillAgentLogos = async () => {
    if (!agent.logo || logoUrlCache[agent.logo]) return
    setLoading(true)
    const blobUrl = await getImageUrlById(agent.logo)
    setLogoUrlCache((prev: any) => ({
      ...prev,
      [agent.logo!]: blobUrl || defaultImg,
    }))
    setLoading(false)
  }
  return (
    <div
      className='border-border transition-delay-100 cursor-pointer overflow-hidden rounded-xl border bg-white p-4 shadow-sm transition-colors hover:border-[#E1E3EF] hover:shadow-[0_4px_16px_0_rgba(0,_0,_0,_0.10)] md:p-[20px]'
      onClick={() => {
        // 带参数跳转
        void navigate({
          to: '/agent-chat',
          search: { agentId: agent.id, type: agent.flowType },
        })
      }}
    >
      <div className='flex min-h-[95px] justify-between space-x-3'>
        {loading ? (
          <Skeleton className='h-[56px] w-[56px] rounded-md md:h-[64px] md:w-[64px]' />
        ) : (
          <img
            src={logoUrlCache[agent.logo ?? ''] || defaultImg}
            alt={agent.name}
            className='h-[56px] w-[56px] object-cover md:h-[64px] md:w-[64px]'
          />
        )}
        <div className='min-w-0 flex-1'>
          <p
            title={agent.name}
            className='mb-1 truncate text-[15px] font-bold text-black md:text-[16px]'
          >
            {agent.name}
          </p>
          <div className='text-muted-foreground my-1 flex items-center text-[12px]'>
            {/* 头像图标,根据文字 */}
            {/* <div className='text-primary dark:bg-layout flex size-8 cursor-pointer items-center justify-center rounded-full bg-[#E8EFFD] p-1 font-medium'>
              <p className='truncate text-[8px]'>{agent.creator.slice(0, 4)}</p>
            </div> */}
            {/* ml-[10px] */}
            <p className=''>{agent.creatorName}</p>
          </div>
          <p
            title={agent.description}
            className='line-clamp-2 text-[13px] text-[#5F6873] md:text-[14px]'
          >
            {agent.description}
          </p>
        </div>
      </div>
      <Separator className='my-[15px] bg-[#E5E8ED] h-[0.5px]!' />
      <div className='flex items-center justify-between'>
        <div className='flex items-center space-x-4'>
          <span className='text-[12px] text-[#5F6873]'>
            {t('agentSquare.visitCount')}：{agent.visitCount}
          </span>
        </div>
        <img className='h-[20px] w-[20px]' src={doubao} alt='' />
      </div>
    </div>
  )
}

function AgentCardSkeleton(key: string | number) {
  return (
    <div
      key={`skeleton-${key}`}
      className='border-border overflow-hidden rounded-xl border bg-white p-4 shadow-sm md:p-[20px]'
    >
      <div className='flex min-h-[95px] space-x-3'>
        <Skeleton className='h-[56px] w-[56px] rounded-md md:h-[64px] md:w-[64px]' />
        <div className='flex-1 space-y-2'>
          <Skeleton className='h-5 w-2/3' />
          <Skeleton className='h-4 w-1/2' />
          <Skeleton className='h-4 w-full' />
          <Skeleton className='h-4 w-5/6' />
        </div>
      </div>
      <Separator className='my-[15px] bg-[#E5E8ED]' />
      <div className='flex items-center justify-between'>
        <Skeleton className='h-4 w-24' />
        <Skeleton className='h-4 w-4 rounded-full' />
      </div>
    </div>
  )
}

// 空状态
export function Empty({ description }: { description?: string | ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className='mt-14 flex w-full flex-col items-center justify-center gap-5 rounded-lg border-dashed p-6 text-center text-balance md:mt-20 md:gap-6 md:p-12'>
      <img
        className='h-[96px] w-[200px] md:h-[120px] md:w-[250px]'
        src={emptyIcon}
        alt=''
      />
      {description}
    </div>
  )
}

export default memo(AgentSquare)
