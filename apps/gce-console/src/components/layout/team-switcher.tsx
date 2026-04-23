import * as React from 'react'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  cn,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  GEmpty,
  Input,
  ScrollArea,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@gce/ui'
import { ChevronsUpDown, Orbit, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/hooks/use-toast'
import { CreateTeamSpace } from '@/features/system/team-space/team-space-operate-dialog'
import {
  spaceSpaceDownloadGroupLogoGet,
} from '@/servers'
import {
  TEAM_SPACE_PAGE_SIZE,
  appendTeamSpacesPage,
  fetchAllTeamSpaceIds,
  getCachedSpaceResult,
  refreshUserSpaceCache,
} from '@/lib/space-cache'
import { ArrowsLeftRightIcon } from '@phosphor-icons/react'
import AuthButton from '../common/auth-button'

const LOGO_CONCURRENCY_LIMIT = 3
const logoUrlCache = new Map<string, string>()
const logoRequestCache = new Map<string, Promise<string>>()

const clearLogoCache = () => {
  logoUrlCache.forEach((url) => URL.revokeObjectURL(url))
  logoUrlCache.clear()
  logoRequestCache.clear()
}

export function TeamSwitcher() {
  const { t } = useTranslation()
  const { isMobile, state } = useSidebar()
  const isCollapsed = !isMobile && state === 'collapsed'
  const [isSwitcherOpen, setIsSwitcherOpen] = React.useState(false)
  const [createDialogOpen, setCreateDialogOpen] = React.useState(false)
  const [searchValue, setSearchValue] = React.useState('')
  const queryClient = useQueryClient()
  const { message } = useToast()
  const { spaceList, changeActiveSpace, activeSpace, canCreateTeamSpace, token } = useAuth()

  const [logoUrlMap, setLogoUrlMap] = React.useState<Record<string, string>>({})
  const processedIdsRef = React.useRef<Set<string>>(new Set())
  const logoAbortControllerRef = React.useRef<AbortController | null>(null)
  const teamScrollAreaRef = React.useRef<HTMLDivElement | null>(null)
  const loadMoreSentinelRef = React.useRef<HTMLDivElement | null>(null)
  const [canLoadMoreTeamPages, setCanLoadMoreTeamPages] = React.useState(true)
  const [teamCurrentPage, setTeamCurrentPage] = React.useState(1)
  const [isLoadingTeamPage, setIsLoadingTeamPage] = React.useState(false)
  const isLoadingTeamPageRef = React.useRef(false)
  const createSnapshotTeamIdsRef = React.useRef<Set<number> | null>(null)
  const [isPreparingCreate, setIsPreparingCreate] = React.useState(false)

  const getSpaceImageUrlById = React.useCallback(async (id: string, signal?: AbortSignal) => {
    if (!id) return ''

    const cached = logoUrlCache.get(id)
    if (cached) return cached

    const inflight = logoRequestCache.get(id)
    if (inflight) return inflight

    const request = (async () => {
      try {
        const { data, error } = await spaceSpaceDownloadGroupLogoGet(
          { space_id: id as any },
          { responseType: 'blob', signal }
        )
        if (error || !data) return ''

        const blob = new Blob([data as BlobPart], { type: 'image/jpeg' })
        const url = URL.createObjectURL(blob)
        logoUrlCache.set(id, url)
        return url
      } catch (err) {
        if (signal?.aborted || (err as any)?.code === 'ERR_CANCELED') {
          return ''
        }
        console.error(`Failed to load logo for ${id}`, err)
        return ''
      } finally {
        logoRequestCache.delete(id)
      }
    })()

    logoRequestCache.set(id, request)
    return request
  }, [])

  // 处理图片加载逻辑
  React.useEffect(() => {
    // 先取消上一轮正在进行的批量请求
    logoAbortControllerRef.current?.abort('refresh-logo-requests')
    const controller = new AbortController()
    logoAbortControllerRef.current = controller

    const loadMissingLogos = async () => {
      const currentIds = spaceList
        .map((item) => String(item.id))
        .filter((id): id is string => Boolean(id))

      // 找出还没处理过的 ID
      const cachedBatch: Record<string, string> = {}
      currentIds.forEach((id) => {
        const cached = logoUrlCache.get(id)
        if (cached) {
          cachedBatch[id] = cached
          processedIdsRef.current.add(id)
        }
      })

      if (Object.keys(cachedBatch).length > 0) {
        setLogoUrlMap((prev) => ({ ...cachedBatch, ...prev }))
      }

      const newIds = currentIds.filter((id) => !processedIdsRef.current.has(id))
      if (newIds.length === 0) return

      // 立即标记为已处理，防止并发导致的重复请求
      newIds.forEach(id => processedIdsRef.current.add(id))

      // 批量请求并生成 URL，分批更新以便逐步展示
      for (let i = 0; i < newIds.length; i += LOGO_CONCURRENCY_LIMIT) {
        if (controller.signal.aborted) break
        const slice = newIds.slice(i, i + LOGO_CONCURRENCY_LIMIT)
        const batchUpdates: Record<string, string> = {}
        // 限制并发批次，避免瞬时拉满网络
        await Promise.all(
          slice.map(async (id) => {
            if (controller.signal.aborted) return
            const url = await getSpaceImageUrlById(id, controller.signal)
            if (controller.signal.aborted) return
            if (url) batchUpdates[id] = url
          })
        )

        if (controller.signal.aborted) break
        if (Object.keys(batchUpdates).length > 0) {
          setLogoUrlMap(prev => ({ ...prev, ...batchUpdates }))
        }
      }
    }

    loadMissingLogos()
    return () => {
      controller.abort('cleanup-logo-requests')
    }
  }, [getSpaceImageUrlById, spaceList])

  // 退出登录时，取消当前 logo 请求并清理缓存
  React.useEffect(() => {
    if (token) return
    logoAbortControllerRef.current?.abort('logout-cancel-logo-requests')
    clearLogoCache()
    processedIdsRef.current.clear()
    setLogoUrlMap({})
  }, [token])

  React.useEffect(() => {
    window.addEventListener('beforeunload', clearLogoCache)
    return () => {
      window.removeEventListener('beforeunload', clearLogoCache)
    }
  }, [])

  const getAvatarFallback = React.useCallback((name?: string): string => {
    const base = name?.trim()
    if (!base) return 'U'
    const parts = base.split(/\s+/)
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    const word = parts[0]
    if (/[\u4e00-\u9fa5]/.test(word)) return word.slice(0, 1)
    return (word.slice(0, 1) || 'U').toUpperCase()
  }, [])

  const renderTeamAvatar = (id?: number, name?: string, center?: boolean) => {
    const url = id ? logoUrlMap[id] : undefined
    return (
      <Avatar className={cn(
        'flex aspect-square size-6 items-center justify-center rounded-[3px] bg-[#E8EFFD] dark:bg-[var(--layout)] dark:border-[#2A3346] dark:text-text-primary',
        isCollapsed && center && 'mx-auto'
      )}>
        {/* 只有在 URL 存在时才挂载 AvatarImage，避免从空到有的闪烁 */}
        {url && <AvatarImage src={url} alt={name || ''} />}
        <AvatarFallback className='rounded-[3px] text-xs bg-[#E8EFFD] dark:bg-[var(--layout)] dark:border-[#2A3346] dark:text-text-primary'>
          {getAvatarFallback(name)}
        </AvatarFallback>
      </Avatar>
    )
  }

  const keyword = React.useMemo(() => searchValue.trim().toLowerCase(), [searchValue])

  const filteredSpaces = React.useMemo(() => {
    if (!keyword) return spaceList
    return spaceList.filter((item) => {
      const name = (item.name || '').toLowerCase()
      const remark = (item.remark || '').toLowerCase()
      return name.includes(keyword) || remark.includes(keyword)
    })
  }, [keyword, spaceList])

  const ownSpaces = React.useMemo(
    () => filteredSpaces.filter((item) => item.type === 1),
    [filteredSpaces]
  )

  const teamSpaces = React.useMemo(
    () => filteredSpaces.filter((item) => item.type === 2),
    [filteredSpaces]
  )

  const isSearching = keyword.length > 0
  React.useEffect(() => {
    const currentTeamCount = spaceList.filter((item) => item.type === 2).length
    const cachedTeamTotal = getCachedSpaceResult(queryClient)?.data?.page?.total
    const teamTotal = typeof cachedTeamTotal === 'number' ? cachedTeamTotal : currentTeamCount

    // 非首屏空间被补拉进缓存时，teamCount 可能是 11、21 这类“非整页”值，
    // 这里应按 total 判断是否还有下一页，而不是用整页取模判断。
    setCanLoadMoreTeamPages(currentTeamCount < teamTotal)

    // 仅在缓存被重置到首屏（<= page size）时重置页码，避免被补拉条目把页码抬高。
    setTeamCurrentPage((prev) => (
      currentTeamCount <= TEAM_SPACE_PAGE_SIZE ? 1 : prev
    ))
  }, [queryClient, spaceList])

  const loadNextTeamPage = React.useCallback(async () => {
    if (isLoadingTeamPageRef.current || !canLoadMoreTeamPages) return

    const nextPage = teamCurrentPage + 1
    isLoadingTeamPageRef.current = true
    setIsLoadingTeamPage(true)
    try {
      const result = await appendTeamSpacesPage(queryClient, nextPage)
      setCanLoadMoreTeamPages(result.hasMore)
      if (!result.error) {
        setTeamCurrentPage(nextPage)
      }
    } finally {
      isLoadingTeamPageRef.current = false
      setIsLoadingTeamPage(false)
    }
  }, [canLoadMoreTeamPages, queryClient, teamCurrentPage])

  const getTeamScrollViewport = React.useCallback(() => {
    const openedMenuViewport = document
      .querySelector<HTMLElement>('[role="menu"][data-state="open"]')
      ?.querySelector<HTMLElement>('[data-radix-scroll-area-viewport]')
    if (openedMenuViewport) return openedMenuViewport

    const root = teamScrollAreaRef.current
    if (!root) return null
    const viewport = root.firstElementChild
    if (viewport instanceof HTMLElement) return viewport
    return root.querySelector<HTMLElement>('[data-radix-scroll-area-viewport]')
  }, [])

  const getTeamLoadSentinel = React.useCallback(() => {
    const openedMenuSentinel = document
      .querySelector<HTMLElement>('[role="menu"][data-state="open"]')
      ?.querySelector<HTMLDivElement>('div.h-1.w-full')
    return openedMenuSentinel ?? loadMoreSentinelRef.current
  }, [])

  React.useEffect(() => {
    if (!isSwitcherOpen) return
    if (isSearching) return
    if (!canLoadMoreTeamPages) return
    const root = getTeamScrollViewport()
    const target = getTeamLoadSentinel()
    if (!root || !target) return

    const maybeLoadNext = () => {
      const distanceToBottom = root.scrollHeight - (root.scrollTop + root.clientHeight)
      if (distanceToBottom <= 24) {
        void loadNextTeamPage()
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            void loadNextTeamPage()
          }
        })
      },
      {
        root,
        threshold: 0.2,
      }
    )

    observer.observe(target)
    root.addEventListener('scroll', maybeLoadNext, { passive: true })
    const raf = requestAnimationFrame(maybeLoadNext)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      root.removeEventListener('scroll', maybeLoadNext)
    }
  }, [canLoadMoreTeamPages, getTeamLoadSentinel, getTeamScrollViewport, isSearching, isSwitcherOpen, loadNextTeamPage, teamSpaces.length])

  React.useEffect(() => {
    if (!isSwitcherOpen || isSearching || !canLoadMoreTeamPages) return

    const timer = window.setInterval(() => {
      const root = getTeamScrollViewport()
      if (!root) return
      const distanceToBottom = root.scrollHeight - (root.scrollTop + root.clientHeight)
      if (distanceToBottom <= 24) {
        void loadNextTeamPage()
      }
    }, 250)

    return () => window.clearInterval(timer)
  }, [canLoadMoreTeamPages, getTeamScrollViewport, isSearching, isSwitcherOpen, loadNextTeamPage])

  const handleCreateSpace = React.useCallback(async () => {
    if (!canCreateTeamSpace) return
    const previousTeamIds = createSnapshotTeamIdsRef.current ?? new Set(
      spaceList
        .filter((item) => item.type === 2)
        .map((item) => item.id)
        .filter((id): id is number => typeof id === 'number')
    )
    createSnapshotTeamIdsRef.current = null

    const spaceRes = await refreshUserSpaceCache(queryClient)
    if (spaceRes.error) {
      message({
        description: t('common.loadFailed') || '获取空间列表失败',
        variant: 'warning',
      })
      return
    }

    const updatedSpaces = spaceRes.data?.content || []
    if (!updatedSpaces.length) {
      message({
        description: t('common.noData') || '暂无可用空间',
        variant: 'warning',
      })
      return
    }

    let targetSpace = updatedSpaces.find((item) => (
      item.type === 2 &&
      typeof item.id === 'number' &&
      !previousTeamIds.has(item.id)
    ))

    let loadedCount = updatedSpaces.filter((item) => item.type === 2).length
    let teamTotalCount = spaceRes.data?.page?.total ?? loadedCount
    let currentPage = Math.max(1, Math.ceil(loadedCount / TEAM_SPACE_PAGE_SIZE))

    while (!targetSpace && loadedCount < teamTotalCount) {
      const appendRes = await appendTeamSpacesPage(queryClient, currentPage + 1)
      const appendedSpaces = appendRes.cache.data?.content ?? []
      targetSpace = appendedSpaces.find((item) => (
        item.type === 2 &&
        typeof item.id === 'number' &&
        !previousTeamIds.has(item.id)
      ))
      loadedCount = appendRes.loadedTeamCount
      teamTotalCount = appendRes.teamTotal
      currentPage += 1
      if (appendRes.error) break
    }

    if (!targetSpace) {
      const latestCacheSpaces = getCachedSpaceResult(queryClient)?.data?.content ?? []
      const teamList = latestCacheSpaces.filter((item) => item.type === 2)
      targetSpace = teamList[teamList.length - 1]
    }

    if (!targetSpace?.id) return

    changeActiveSpace(targetSpace.id, true)
  }, [
    changeActiveSpace,
    canCreateTeamSpace,
    message,
    queryClient,
    spaceList,
    t,
  ])

  const handleOpenCreateDialog = React.useCallback(async () => {
    if (!canCreateTeamSpace) return
    setIsPreparingCreate(true)
    try {
      createSnapshotTeamIdsRef.current = await fetchAllTeamSpaceIds()
    } finally {
      setIsPreparingCreate(false)
    }
    setCreateDialogOpen(true)
  }, [canCreateTeamSpace])

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu open={isSwitcherOpen} onOpenChange={setIsSwitcherOpen}>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size='lg'
              className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground bg-primary/5 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-0'
            >
              {renderTeamAvatar(activeSpace?.id, activeSpace?.name, true)}
              <div className='grid flex-1 text-start text-sm leading-tight group-data-[collapsible=icon]:hidden'>
                <span className='truncate font-semibold'>
                  {activeSpace?.name}
                </span>
                <span className='truncate text-xs'>{activeSpace?.remark}</span>
              </div>
              <ArrowsLeftRightIcon size={16} className='group-data-[collapsible=icon]:hidden' />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className='w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-sm'
            align='start'
            side={isMobile ? 'bottom' : 'right'}
            sideOffset={4}
            forceMount
          >
            <div className='px-2 pb-2 pt-2'>
              <Input
                value={searchValue}
                onChange={(event) => setSearchValue(event.target.value)}
                placeholder={t('page.space.filterSpace')}
                close
                className='h-8'
              />
            </div>
            <ScrollArea ref={teamScrollAreaRef} className='h-90'>
              {isSearching ? (
                filteredSpaces.length ? (
                  <div className='flex flex-col gap-1 px-1 pb-2'>
                    {filteredSpaces.map((team) => (
                      <DropdownMenuItem
                        key={team.id}
                        onClick={() => changeActiveSpace(team.id!, true)}
                        className={cn(
                          activeSpace?.id === team.id ? 'bg-primary/10' : '',
                          'group/item gap-2 px-3 py-[6px]'
                        )}
                      >
                        {renderTeamAvatar(team.id, team.name)}
                        {team.name}
                      </DropdownMenuItem>
                    ))}
                  </div>
                ) : (
                  <GEmpty
                    className='py-6'
                    title={t('components.commandMenu.empty')}
                    icon={{ icon: Orbit }}
                  />
                )
              ) : (
                <>
                  <DropdownMenuLabel className='text-muted-foreground text-xs'>
                    {t('page.space.ownSpace')}
                  </DropdownMenuLabel>
                  {ownSpaces.length ? (
                    <div className='flex flex-col gap-1 px-1'>
                      {ownSpaces.map((team) => (
                        <DropdownMenuItem
                          key={team.id}
                          onClick={() => changeActiveSpace(team.id!, true)}
                          className={cn(
                            activeSpace?.id === team.id ? 'bg-primary/10' : '',
                            'group/item gap-2 px-3 py-[6px]'
                          )}
                        >
                          {renderTeamAvatar(team.id, team.name)}
                          {team.name}
                        </DropdownMenuItem>
                      ))}
                    </div>
                  ) : (
                    <GEmpty title={t('common.noData')} icon={{ icon: Orbit }} />
                  )}

                  <DropdownMenuSeparator />

                  <DropdownMenuLabel className='text-muted-foreground text-xs'>
                    {t('page.space.spaceTeam')}
                  </DropdownMenuLabel>
                  {teamSpaces.length ? (
                    <div className='flex flex-col gap-1 px-1'>
                      {teamSpaces.map((team) => (
                        <DropdownMenuItem
                          key={team.id}
                          onClick={() => changeActiveSpace(team.id!, true)}
                          className={cn(
                            activeSpace?.id === team.id ? 'bg-primary/10' : '',
                            'group/item gap-2 px-3 py-[6px]'
                          )}
                        >
                          {renderTeamAvatar(team.id, team.name)}
                          {team.name}
                        </DropdownMenuItem>
                      ))}
                      <div ref={loadMoreSentinelRef} className='h-1 w-full' />
                      {isLoadingTeamPage && (
                        <div className='px-3 py-1 text-xs text-muted-foreground'>
                          {t('common.loading')}
                        </div>
                      )}
                    </div>
                  ) : (
                    <GEmpty title={t('common.noData')} icon={{ icon: Orbit }} />
                  )}
                </>
              )}
            </ScrollArea>

            {canCreateTeamSpace && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className='gap-2 p-2'
                >
                  <Button
                    className="flex-1 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]"
                    disabled={isPreparingCreate}
                    onClick={() => { void handleOpenCreateDialog() }}
                  >
                    <Plus className='size-4' />
                    {isPreparingCreate ? t('common.loading') : t('page.space.createTeamSpace')}
                  </Button>
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
      {canCreateTeamSpace && (
        <CreateTeamSpace
          open={createDialogOpen}
          setOpen={setCreateDialogOpen}
          onSubmit={handleCreateSpace}
        />
      )}
    </SidebarMenu>
  )
}
