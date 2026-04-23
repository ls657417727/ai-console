import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { routerBack } from '@/lib/history'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { toast } from '@/components/ui/sonner'
import discoverActiveIcon from './imgs/discover-jianbian.png'
import discoverIcon from './imgs/discover.png'
import subscribeActiveIcon from './imgs/subscribe-jianbian.png'
import subscribeIcon from './imgs/subscribe.png'
import DiscoveryCard from './components/discovery-card'
import SubscribeEmpty from './components/subscribe-empty'
import SubscribeSearch from './components/subscribe-search'
import SubscribedCard from './components/subscribed-card'
import type {
  SubscriptionActiveItem,
  SubscriptionDiscoverItem,
} from './constants'
import {
  fetchSubscribeList,
  subscribeScheduledTask,
  unsubscribeScheduledTask,
} from './services'

type SubscribeTabKey = 'discover' | 'subscribed'

export default function SubscribePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { ownSpaceInfo } = useAuth()
  const [activeTab, setActiveTab] = useState<SubscribeTabKey>('discover')
  const [keyword, setKeyword] = useState('')
  const spaceId = ownSpaceInfo?.id || 0

  const discoverQuery = useQuery<SubscriptionDiscoverItem[]>({
    queryKey: ['subscribe-list', 'discover', spaceId, keyword],
    queryFn: async () =>
      (await fetchSubscribeList({
        spaceId,
        tab: 'discover',
        keyword,
      })) as SubscriptionDiscoverItem[],
    enabled: Boolean(spaceId),
  })

  const subscribedQuery = useQuery<SubscriptionActiveItem[]>({
    queryKey: ['subscribe-list', 'subscribed', spaceId, keyword],
    queryFn: async () =>
      (await fetchSubscribeList({
        spaceId,
        tab: 'subscribed',
        keyword,
      })) as SubscriptionActiveItem[],
    enabled: Boolean(spaceId),
  })

  const discoverList = discoverQuery.data || []
  const subscribedList = subscribedQuery.data || []

  const refreshSubscribeList = () => {
    void queryClient.invalidateQueries({ queryKey: ['subscribe-list'] })
  }

  const handleSubscribe = async (item: SubscriptionDiscoverItem) => {
    if (!spaceId) return

    const success = await subscribeScheduledTask({
      spaceId,
      id: item.id,
    })
    if (!success) return

    toast.success('订阅成功')
    refreshSubscribeList()
  }

  const handleUnsubscribe = async (item: SubscriptionActiveItem) => {
    if (!spaceId) return

    const success = await unsubscribeScheduledTask({
      spaceId,
      id: item.id,
    })
    if (!success) return

    toast.success('取消订阅成功')
    refreshSubscribeList()
  }

  const tabs = [
    {
      key: 'discover' as const,
      label: '发现',
      activeIcon: discoverActiveIcon,
      icon: discoverIcon,
    },
    {
      key: 'subscribed' as const,
      label: '已订阅',
      activeIcon: subscribeActiveIcon,
      icon: subscribeIcon,
    },
  ]

  return (
    <div className='flex h-[100svh] flex-col gap-4 bg-background'>
      <div className='flex items-center gap-2 shrink-0 px-3 pb-2 pt-3 bg-background'>
        <div className='flex justify-start'>
          <button
            aria-label='back'
            className='inline-flex items-center justify-center rounded-full text-foreground'
            onClick={() => {
              routerBack(navigate, '/app/home')
            }}
            type='button'
          >
            <ChevronLeft className='size-6' />
          </button>
        </div>

        <div className='flex min-w-0 flex-1 items-center gap-3 overflow-hidden px-1'>
          {/* <div className='flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#EEF3FF]'>
            <BarChart3 className='size-4 text-[#4F5FFF]' />
          </div> */}

          <div className='min-w-0 text-center w-full'>
            <p className='truncate text-base font-semibold text-text-primary'>
              AI问数订阅
            </p>
            {/* <p className='truncate text-xs text-text-regular'>
              订阅你关心的分析任务
            </p> */}
          </div>
        </div>

        <div className='flex items-center justify-end gap-3 size-9'>
          {/* <MoreActions
            flowId={1}
            flowType={1}
            status={2}
            title='AI问数订阅中心'
            showCollect
            showHistoryAction={false}
            showShareAction={false}
            staticOnly
          /> */}
        </div>
      </div>
      <div className='mx-auto flex w-full flex-1 flex-col overflow-auto  pb-4 bg-[#F0F3F8] px-4'>
        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            setActiveTab(value as SubscribeTabKey)
          }}
          className='flex flex-1 flex-col gap-y-[13px]'
        >
          <div className='sticky top-0 z-[1] shrink-0  bg-background pb-[13px] mx-[-16px] backdrop-blur-sm'>
            <TabsList className='mx-auto flex h-auto w-full items-center justify-center gap-16 rounded-none bg-transparent px-0 py-0 shadow-none'>
              {tabs.map((tab) => {
                const active = activeTab === tab.key

                return (
                  <TabsTrigger
                    key={tab.key}
                    value={tab.key}
                    className={cn(
                      'relative h-auto rounded-none bg-transparent px-0 pb-2 pt-0 text-sm shadow-none ring-0 ring-offset-0 transition-none',
                      'focus-visible:ring-0 focus-visible:ring-offset-0',
                      'data-[state=active]:bg-transparent data-[state=active]:shadow-none'
                    )}
                  >
                    <span className='flex items-center gap-1'>
                      <img
                        alt=''
                        aria-hidden='true'
                        className='size-6 shrink-0 object-contain'
                        src={active ? tab.activeIcon : tab.icon}
                      />
                      <span
                        className={cn(
                          'text-[14px] font-medium leading-none',
                          active
                            ? 'bg-[linear-gradient(90deg,#3388FF_0%,#B168FF_100%)] bg-clip-text text-transparent'
                            : 'text-[#5F6873]'
                        )}
                      >
                        {tab.label}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'absolute bottom-0 left-1/2 h-[2px] -translate-x-1/2 rounded-full transition-all',
                        active
                          ? 'w-full bg-[linear-gradient(90deg,#3388FF_0%,#B168FF_100%)]'
                          : 'w-0 bg-transparent'
                      )}
                    />
                  </TabsTrigger>
                )
              })}
            </TabsList>

          </div>

          <SubscribeSearch keyword={keyword} onChange={setKeyword} />

          <TabsContent value='discover' className='mt-0 space-y-[13px]'>
            {discoverList.length > 0 ? (
              discoverList.map((item) => (
                <DiscoveryCard key={item.id} item={item} onSubscribe={handleSubscribe} />
              ))
            ) : (
              <SubscribeEmpty
                title='没有找到匹配的订阅'
                description='换个关键词试试，或者先看看其他推荐分析任务。'
              />
            )}
          </TabsContent>

          <TabsContent value='subscribed' className='mt-0 space-y-[13px]'>
            {subscribedList.length > 0 ? (
              subscribedList.map((item) => (
                <SubscribedCard key={item.id} item={item} onUnsubscribe={handleUnsubscribe} />
              ))
            ) : (
              <SubscribeEmpty
                title='暂无已订阅内容'
                description='你还没有订阅任何分析任务，先去发现页看看吧。'
              />
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
