import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { startTransition, useEffect, useState } from 'react'
import {
  mobileApiPortalUserCenterCollectAgentsGet,
  mobileApiPortalUserCenterCollectChatsGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import type {
  AgentCollectItem,
  ChatCollectItem,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { AgentEmptyState } from '@/components/agent-empty-state'
import { getImageUrlById } from '@/lib/utils'
import {
  MOBILE_HEADER_SEARCH_EVENT,
  type MobileHeaderSearchDetail,
} from '@/layout/mobile-header-events'
import { getHomeAgentPath, getHomeConversationPath } from '@/pages/home/shared'
import ChatCollect from '@/assets/svgs/mine/chat-collect.svg'
import MyCollection from '@/assets/imgs/mine/my-collection.png'
import defaultAgentPng from '@/assets/imgs/home/default-agent.png'
import { SearchOverlay } from './components/search-overlay'
const TABS = [
  { key: 'agent', label: 'my.collection.agents' },
  { key: 'chat', label: 'my.collection.chats' },
] as const

type TabKey = (typeof TABS)[number]['key']

function AgentAvatar({ logo, name }: { logo?: string; name: string }) {
  const [logoUrl, setLogoUrl] = useState(defaultAgentPng)

  useEffect(() => {
    let cancelled = false
    setLogoUrl(defaultAgentPng)

    if (!logo?.trim()) {
      return
    }

    void getImageUrlById(logo).then((resolvedUrl) => {
      if (cancelled || !resolvedUrl) return
      setLogoUrl(resolvedUrl)
    })

    return () => {
      cancelled = true
    }
  }, [logo])

  const initial = name.trim().charAt(0).toUpperCase() || 'A'

  return (
    <Avatar className='h-14 w-14 shrink-0 rounded-full'>
      <AvatarImage alt={name} src={logoUrl} />
      <AvatarFallback className='bg-[linear-gradient(135deg,#d8e8ff_0%,#eef3ff_100%)] text-[#4b5a75]'>
        {initial}
      </AvatarFallback>
    </Avatar>
  )
}

function AgentCollectCard({ item, isLast }: { item: AgentCollectItem; isLast?: boolean }) {
  const navigate = useNavigate()
  const { t } = useTranslation()

  return (
    <button
      className={cn(
        'flex w-full items-start gap-4 py-5 text-left transition active:opacity-85',
        !isLast && 'border-b border-[#edf0f5]'
      )}
      onClick={() => {
        navigate(getHomeAgentPath(item.id, item.flowType))
      }}
      type='button'
    >
      <AgentAvatar logo={item.logo} name={item.name} />
      <div className='flex min-w-0 flex-col gap-2'>
        <div className='flex flex-col gap-1'>
          <div className='line-clamp-1 truncate text-base font-semibold text-[#22262B]'>
            {item.name}
          </div>
          <p className='line-clamp-2 h-8 text-xs leading-4 text-[#22262B]'>
            {item.description || t('my.collection.noData')}
          </p>
        </div>
        <div className='flex items-center gap-8 text-xs text-[#5F6873]'>
          <span>
            {item.visitCount ?? 0}
          </span>
          <span>{item.creator || t('my.collection.noData')}</span>
        </div>
      </div>
    </button>
  )
}


function ChatCollectCard({ item, isLast }: { item: ChatCollectItem; isLast?: boolean }) {
  const navigate = useNavigate()

  return (
    <div
      className={cn(
        'flex w-full items-center justify-between text-sm gap-4 py-5 text-left transition active:opacity-85',
        !isLast && 'border-b border-[#edf0f5]'
      )}
      onClick={() => {
        navigate(getHomeConversationPath(item.chatId))
      }}
    >
      <div className='flex items-center gap-3'>
        <img src={ChatCollect}></img>
        <div className='line-clamp-1 min-w-0 max-w-[48vw] truncate'>
          {item.content}
        </div>
      </div>
      <div className='flex-shrink-0'>
        {item.collectTime}
      </div>
    </div>
  )
}

function AgentCollectList({ agents }: { agents: AgentCollectItem[] }) {
  return (
    <div>
      {agents.map((item, index) => (
        <AgentCollectCard item={item} key={item.id} isLast={index === agents.length - 1} />
      ))}
    </div>
  )
}

function ChatCollectList({ chats }: { chats: ChatCollectItem[] }) {
  return (
    <div>
      {chats.map((item, index) => (
        <ChatCollectCard item={item} key={item.id} isLast={index === chats.length - 1} />
      ))}
    </div>
  )
}

function AgentListSkeleton() {
  return (
    <div>
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          className={cn(
            'flex items-start gap-4 py-5',
            index !== 3 && 'border-b border-[#edf0f5]'
          )}
          key={`skeleton-${index}`}
        >
          <div className='h-14 w-14 shrink-0 animate-pulse rounded-full bg-[#edf1f7]' />
          <div className='min-w-0 flex-1 py-1'>
            <div className='space-y-2'>
              <div className='h-5 w-32 animate-pulse rounded-full bg-[#edf1f7]' />
              <div className='space-y-1.5'>
                <div className='h-3.5 w-full animate-pulse rounded-full bg-[#edf1f7]' />
                <div className='h-3.5 w-4/5 animate-pulse rounded-full bg-[#edf1f7]' />
              </div>
            </div>
            <div className='mt-3 flex items-center gap-8'>
              <div className='h-3.5 w-20 animate-pulse rounded-full bg-[#edf1f7]' />
              <div className='h-3.5 w-24 animate-pulse rounded-full bg-[#edf1f7]' />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function ChatListSkeleton() {
  return (
    <div>
      {Array.from({ length: 4 }).map((_, index) => (
        <div className={cn(
          'flex items-start gap-4 py-5',
          index !== 3 && 'border-b border-[#edf0f5]'
        )}
          key={`skeleton-${index}`}
        >
          <div className='h-14 w-14 shrink-0 animate-pulse rounded-full bg-[#edf1f7]' />
          <div className='min-w-0 flex-1 py-1'>
            <div className='space-y-2'>
              <div className='h-5 w-40 animate-pulse rounded-full bg-[#edf1f7]' />
              <div className='space-y-1.5'>
                <div className='h-3.5 w-full animate-pulse rounded-full bg-[#edf1f7]' />
              </div>
            </div>
            <div className='mt-3 flex items-center gap-8'>
              <div className='h-3.5 w-32 animate-pulse rounded-full bg-[#edf1f7]' />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default function MyCollectionPage() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabKey>('agent')
  const [searchOpen, setSearchOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const trimmedKeyword = debouncedKeyword.trim()

  useEffect(() => {
    const nextKeyword = keyword.trim()

    if (!nextKeyword) {
      setDebouncedKeyword('')
      return
    }

    const timer = window.setTimeout(() => {
      setDebouncedKeyword(nextKeyword)
    }, 300)

    return () => {
      window.clearTimeout(timer)
    }
  }, [keyword])

  useEffect(() => {
    const handleOpenSearch = (event: Event) => {
      const customEvent = event as CustomEvent<MobileHeaderSearchDetail>
      customEvent.detail.handled = true
      setSearchOpen(true)
    }

    window.addEventListener(MOBILE_HEADER_SEARCH_EVENT, handleOpenSearch)

    return () => {
      window.removeEventListener(MOBILE_HEADER_SEARCH_EVENT, handleOpenSearch)
    }
  }, [])

  function handleSearchClose() {
    setSearchOpen(false)
    setKeyword('')
    setDebouncedKeyword('')
  }

  function submitSearch() {
    setDebouncedKeyword(keyword.trim())
  }

  const agentsQuery = useQuery({
    enabled: activeTab === 'agent',
    queryFn: async () => {
      const { data, error } = await mobileApiPortalUserCenterCollectAgentsGet({
        params: trimmedKeyword
          ? {
            keyword: trimmedKeyword,
          }
          : undefined,
      })

      if (error) {
        throw error
      }

      return data?.items ?? []
    },
    queryKey: ['my-collection-agents', trimmedKeyword],
  })

  const chatsQuery = useQuery({
    enabled: activeTab === 'chat',
    queryFn: async () => {
      const { data, error } = await mobileApiPortalUserCenterCollectChatsGet({
        keyword: trimmedKeyword,
      })

      if (error) {
        throw error
      }

      return data?.items ?? []
    },
    queryKey: ['my-collection-chats', trimmedKeyword],
  })

  const agents = agentsQuery.data ?? []
  const chats = chatsQuery.data ?? []

  const isLoading = activeTab === 'agent' ? agentsQuery.isLoading : chatsQuery.isLoading

  return (
    <div className='relative min-h-full bg-[linear-gradient(180deg,#f5f6fc_0%,#eef1f8_100%)] text-[#20242d]'>
      <SearchOverlay
        cancelText={t('agent.search.cancel')}
        onChange={setKeyword}
        onClose={handleSearchClose}
        onSubmit={submitSearch}
        open={searchOpen}
        placeholder={t('agent.search.placeholder')}
        value={keyword}
      />
      <div className='absolute top-0 right-0'>
        <img className='w-[120px]' src={MyCollection}></img>
      </div>
      <div className='relative overflow-hidden px-4 pt-[calc(var(--mobile-header-offset,0px)+1rem)] pb-2'>
        <Tabs
          className='relative'
          onValueChange={(value) => {
            startTransition(() => {
              setActiveTab(value as TabKey)
            })
          }}
          value={activeTab}
        >
          <div className='no-scrollbar overflow-x-auto'>
            <TabsList className='h-auto min-w-max items-start gap-6 rounded-none bg-transparent p-0 text-inherit'>
              {TABS.map((tab) => {
                const active = activeTab === tab.key
                return (
                  <TabsTrigger
                    className={cn(
                      'relative h-auto shrink-0 rounded-none bg-transparent px-0 py-0 text-sm shadow-none ring-0 ring-offset-0 transition-colors',
                      'focus-visible:ring-0 focus-visible:ring-offset-0',
                      'data-[state=active]:bg-transparent data-[state=active]:shadow-none',
                      active
                        ? 'font-bold text-[#22262B]'
                        : 'font-medium text-[#5F6873]'
                    )}
                    key={tab.key}
                    value={tab.key}
                  >
                    <span className='flex flex-col items-center gap-2'>
                      <span>{t(tab.label)}</span>
                      <span
                        className={cn(
                          'h-[2px] w-4 rounded-full bg-[#22262B] transition-opacity',
                          active ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                    </span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </div>
        </Tabs>
      </div>

      <div className='relative min-h-[calc(100svh-112px)] rounded-t-[32px] bg-white px-4 pt-4  shadow-[0_-18px_48px_rgba(15,23,42,0.05)]'>
        {isLoading ? (
          activeTab === 'agent' ? <AgentListSkeleton /> : <ChatListSkeleton />
        ) : activeTab === 'agent' ? (
          agents.length === 0 ? (
            <AgentEmptyState description={t('my.collection.empty', { defaultValue: '暂无收藏' })} />
          ) : (
            <AgentCollectList agents={agents} />
          )
        ) : chats.length === 0 ? (
          <AgentEmptyState description={t('my.collection.empty', { defaultValue: '暂无收藏' })} />
        ) : (
          <ChatCollectList chats={chats} />
        )}
      </div>
    </div>
  )
}
