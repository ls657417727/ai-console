import {
  type ChangeEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  portalUserCenterCollectAgentsGet,
  portalUserCenterCollectChatsGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import {
  Button,
  Input,
  Spinner,
  cn,
} from '@gce/ui'
import { History, MessageSquareText, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatNumber, getImageUrlById } from '@/lib/utils'
import { useRequest } from '@/hooks/use-request'
import DialogComp from '@/components/common/dialog'
import ResizeContainer from '@/components/common/resize-container'
import { fetchWorkspaceConversationInfo } from '@/features/workspace/api'
import { useWorkspaceConversationNavigation } from '@/features/workspace/hooks/use-workspace-conversation'
import {
  USER_CENTER_FAVORITE_EMPTY_TEXT,
  USER_CENTER_FAVORITE_TAB_OPTIONS,
} from '../enums'
import type {
  UserCenterFavoriteAgentItem,
  UserCenterFavoriteChatGroup,
  UserCenterFavoriteDialogProps,
  UserCenterFavoriteTab,
} from '../type'
import {
  filterFavoriteAgentItemsByKeyword,
  filterFavoriteChatItemsByKeyword,
  groupFavoriteChatItemsByDate,
  normalizeFavoriteAgentItems,
  normalizeFavoriteChatItems,
} from '../utils'

/** 解析时间字符串并返回可用日期对象。 */
function toValidDate(value?: string): Date | null {
  const date = value ? new Date(value) : new Date(NaN)
  return Number.isNaN(date.getTime()) ? null : date
}

/** 将时间格式化为 HH:mm 文本。 */
function formatTime(value?: string): string {
  const date = toValidDate(value)
  if (!date) return '--:--'
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

/** 渲染收藏弹窗中的智能体卡片。 */
function FavoriteAgentCard({
  item,
  logoUrl,
  onClick,
}: {
  item: UserCenterFavoriteAgentItem
  logoUrl: string
  onClick?: (item: UserCenterFavoriteAgentItem) => void
}) {
  const { t } = useTranslation()
  return (
    <article
      className='group border-border/70 bg-background hover:border-primary/40 hover:bg-accent/30 cursor-pointer rounded-2xl border px-4 py-3 transition'
      onClick={() => onClick?.(item)}
    >
      <div className='flex gap-3'>
        <span className='bg-muted text-muted-foreground inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full'>
          {logoUrl ? (
            <img
              className='h-full w-full object-cover'
              src={logoUrl}
              alt={item.name}
            />
          ) : (
            <span className='text-sm font-semibold'>
              {Array.from(item.name)[0] ||
                t('page.userCenter.defaultAgentInitial')}
            </span>
          )}
        </span>

        <div className='min-w-0 flex-1'>
          <p className='text-foreground truncate text-base'>{item.name}</p>
          <p className='text-muted-foreground h-[38px] mt-0.5 line-clamp-2 text-sm'>
            {item.description || '--'}
          </p>
          <p className='text-muted-foreground mt-1 text-xs'>
            {t('page.userCenter.visitCount')}: {formatNumber(item.visitCount)}{' '}
              <span className='mx-1'></span>
            {t('page.userCenter.creator')}: {item.creatorName}
          </p>
        </div>
      </div>
    </article>
  )
}

/** 渲染收藏弹窗中的会话分组列表。 */
function FavoriteChatTimeline({
  groups,
  onChatClick,
}: {
  groups: UserCenterFavoriteChatGroup[]
  onChatClick?: (chatId: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div className='h-full overflow-y-auto'>
      <div className='space-y-6'>
        {groups.map((group) => (
          <section key={group.dateKey}>
            <div className='mb-3 flex items-center gap-2'>
              <span className='bg-muted text-foreground inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium'>
                <History className='size-3.5' />
                {t('page.userCenter.monthDay', {
                  month: group.month,
                  day: group.day,
                })}
              </span>
              <span className='text-muted-foreground text-xs'>
                {`${group.year}/${group.month}/${group.day}`}
              </span>
            </div>

            <div className='space-y-2'>
              {group.items.map((item) => (
                <article
                  key={item.id}
                  className='border-border/70 bg-background hover:border-primary/40 hover:bg-accent/30 flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition'
                  onClick={() => onChatClick?.(item.chatId)}
                >
                  <span className='bg-muted text-muted-foreground inline-flex size-9 shrink-0 items-center justify-center rounded-full'>
                    <MessageSquareText className='size-4' />
                  </span>
                  <div className='min-w-0 flex-1'>
                    <p className='text-foreground line-clamp-1 text-sm'>
                      {item.content}
                    </p>
                    <p className='text-muted-foreground mt-0.5 text-xs'>
                      {t('page.userCenter.collectedAt')}:{' '}
                      {formatTime(item.collectTime)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

/** 渲染用户中心收藏弹窗。 */
export function FavoriteDialog({
  open,
  onOpenChange,
}: UserCenterFavoriteDialogProps) {
  const navigate = useNavigate()
  const openConversation = useWorkspaceConversationNavigation()
  const [activeTab, setActiveTab] = useState<UserCenterFavoriteTab>('agent')
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [logoUrlMap, setLogoUrlMap] = useState<Record<number, string>>({})
  const { t } = useTranslation()

  const { data: collectedAgentData, loading: agentLoading } = useRequest({
    api: portalUserCenterCollectAgentsGet,
    params: useMemo(() => ({ keyword }), [keyword]),
  })

  const { data: collectedChatData, loading: chatLoading } = useRequest({
    api: portalUserCenterCollectChatsGet,
    params: useMemo(() => ({ keyword }), [keyword]),
  })

  const agentItems = useMemo(
    () => collectedAgentData?.items ?? [],
    [collectedAgentData]
  )

  const chatItems = useMemo(
    () => normalizeFavoriteChatItems(collectedChatData?.items),
    [collectedChatData]
  )

  const filteredAgentItems = useMemo(
    () => filterFavoriteAgentItemsByKeyword(agentItems as any, keyword),
    [agentItems, keyword]
  )

  const filteredChatItems = useMemo(
    () => filterFavoriteChatItemsByKeyword(chatItems, keyword),
    [chatItems, keyword]
  )

  const chatGroups = useMemo(
    () => groupFavoriteChatItemsByDate(filteredChatItems),
    [filteredChatItems]
  )

  const currentTabOption = useMemo(
    () =>
      USER_CENTER_FAVORITE_TAB_OPTIONS.find((item) => item.key === activeTab) ||
      USER_CENTER_FAVORITE_TAB_OPTIONS[0],
    [activeTab]
  )

  useEffect(() => {
    if (!open) return
    setActiveTab('agent')
    setKeywordInput('')
    setKeyword('')
  }, [open])

  useEffect(() => {
    if (!open || agentItems.length === 0) return

    const pendingItems = agentItems.filter(
      (item) => item.logo && !logoUrlMap[item.id]
    )
    if (pendingItems.length === 0) return

    let canceled = false

    /** 加载收藏智能体头像并写入本地映射。 */
    const loadLogo = async () => {
      const logoEntries = await Promise.all(
        pendingItems.map(async (item) => {
          const imageUrl = await getImageUrlById(item.logo)
          return [item.id, imageUrl] as const
        })
      )

      if (canceled) return

      setLogoUrlMap((prev) => {
        const nextMap = { ...prev }
        logoEntries.forEach(([id, imageUrl]) => {
          if (imageUrl) {
            nextMap[id] = imageUrl
          }
        })
        return nextMap
      })
    }

    void loadLogo()

    return () => {
      canceled = true
    }
  }, [agentItems, logoUrlMap, open])

  /** 根据当前输入关键词执行查询。 */
  function handleSearch(): void {
    setKeyword(keywordInput.trim())
  }

  /** 处理搜索输入框 Enter 键触发查询。 */
  function handleSearchInputKeyDown(
    event: KeyboardEvent<HTMLInputElement>
  ): void {
    if (event.key !== 'Enter') return
    handleSearch()
  }

  /** 切换收藏内容标签页。 */
  function handleChangeTab(tab: UserCenterFavoriteTab): void {
    setActiveTab(tab)
    setKeywordInput('')
    setKeyword('')
  }

  const handleAgentCardClick = useCallback(
    (item: UserCenterFavoriteAgentItem) => {
      if (!item.id || !item.flowType) return
      void navigate({
        to: '/agent-chat',
        search: {
          agentId: String(item.id),
          type: item.flowType,
        },
      })
      onOpenChange(false)
    },
    [navigate, onOpenChange]
  )

  const handleChatCardClick = useCallback(
    async (chatId: string) => {
      if (!chatId) return
      const conversation = await fetchWorkspaceConversationInfo(chatId)
      if (!conversation) return
      openConversation(conversation)
      onOpenChange(false)
    },
    [onOpenChange, openConversation]
  )

  return (
    <DialogComp
      open={open}
      setOpen={onOpenChange}
      title={t('page.userCenter.myFavoriteCount')}
      footer={false}
      className='h-[80vh] w-[90vw] max-w-[1180px] overflow-hidden'
      boxClassName='flex h-full min-h-0 flex-col overflow-hidden p-0'
    >
          <div className='bg-card/90 border-b px-5 py-4 backdrop-blur md:px-6'>
            <div className='flex flex-wrap items-center gap-3'>
              <div className='bg-muted inline-flex rounded-xl p-1'>
                {USER_CENTER_FAVORITE_TAB_OPTIONS.map((item) => (
                  <button
                    key={item.key}
                    type='button'
                    className={cn(
                      'rounded-lg px-4 py-1.5 text-sm transition',
                      activeTab === item.key
                        ? 'bg-background text-foreground font-medium shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                    onClick={() => handleChangeTab(item.key)}
                  >
                    {t(item.labelKey)}
                  </button>
                ))}
              </div>

              <div className='bg-background ml-auto flex h-9 w-full max-w-xs items-center gap-2 rounded-lg border px-3'>
                <Search className='text-muted-foreground size-4' />
                <Input
                  className='h-8 border-none bg-transparent px-0 text-sm shadow-none focus-visible:ring-0'
                  value={keywordInput}
                  placeholder={t(currentTabOption.placeholderKey)}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    setKeywordInput(event.target.value)
                  }
                  onKeyDown={handleSearchInputKeyDown}
                />
              </div>
              <Button className='h-9 px-4 text-sm' onClick={handleSearch}>
                {t('page.userCenter.searchButton')}
              </Button>
            </div>
          </div>

          <div className='min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-6'>
            {activeTab === 'agent' ? (
              <>
                {agentLoading && agentItems.length === 0 ? (
                  <div className='text-muted-foreground flex h-40 items-center justify-center'>
                    <Spinner className='mr-2 size-4' />
                    {t('page.userCenter.favoriteAgentLoading')}
                  </div>
                ) : filteredAgentItems.length > 0 ? (
                  <ResizeContainer
                    className='min-h-0'
                    minItemWidth={320}
                    gap={12}
                  >
                    {filteredAgentItems.map((item) => (
                      <FavoriteAgentCard
                        key={item.id}
                        item={item}
                        logoUrl={logoUrlMap[item.id] || ''}
                        onClick={handleAgentCardClick}
                      />
                    ))}
                  </ResizeContainer>
                ) : (
                  <div className='text-muted-foreground flex h-40 items-center justify-center text-sm'>
                    {t(USER_CENTER_FAVORITE_EMPTY_TEXT.agent)}
                  </div>
                )}
              </>
            ) : (
              <>
                {chatLoading && chatItems.length === 0 ? (
                  <div className='text-muted-foreground flex h-40 items-center justify-center'>
                    <Spinner className='mr-2 size-4' />
                    {t('page.userCenter.favoriteChatLoading')}
                  </div>
                ) : chatGroups.length > 0 ? (
                  <FavoriteChatTimeline
                    groups={chatGroups}
                    onChatClick={handleChatCardClick}
                  />
                ) : (
                  <div className='text-muted-foreground flex h-40 items-center justify-center text-sm'>
                    {t(USER_CENTER_FAVORITE_EMPTY_TEXT.chat)}
                  </div>
                )}
              </>
            )}
          </div>
    </DialogComp>
  )
}
