import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { startTransition, useEffect, useState } from 'react'
import {
  mobileApiPortalUserCenterCommonGet,
  mobileApiPortalUserCenterUsageRecordsGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import type { AgentItem } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import usedHistory from '@/assets/imgs/mine/use-history.png'
import {
  MOBILE_HEADER_SEARCH_EVENT,
  type MobileHeaderSearchDetail,
} from '@/layout/mobile-header-events'
import { AgentCardList } from '@/pages/agent/shared'
import { getHomeAgentPath } from '@/pages/home/shared'
import { SearchOverlay } from './components/search-overlay'

const TABS = [
  { key: 'common', label: 'my.frequentUsed' },
  { key: 'records', label: 'my.usageRecords' },
] as const

type TabKey = (typeof TABS)[number]['key']

function resolveTabFromLocation(pathname: string, search: string): TabKey {
  const queryTab = new URLSearchParams(search).get('tab')?.toLowerCase()

  if (queryTab === 'common' || queryTab === 'frequent') {
    return 'common'
  }

  if (queryTab === 'records' || queryTab === 'usage') {
    return 'records'
  }

  if (pathname.includes('/my/records')) {
    return 'records'
  }

  return 'common'
}

export default function UsedRecordPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<TabKey>(() =>
    resolveTabFromLocation(location.pathname, location.search)
  )
  const [searchOpen, setSearchOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const trimmedKeyword = debouncedKeyword.trim()

  useEffect(() => {
    const nextTab = resolveTabFromLocation(location.pathname, location.search)
    startTransition(() => {
      setActiveTab(nextTab)
    })
  }, [location.pathname, location.search])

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

  const commonAgentsQuery = useQuery({
    enabled: activeTab === 'common',
    queryFn: async () => {
      const { data, error } = await mobileApiPortalUserCenterCommonGet({
        keyword: trimmedKeyword || undefined,
      })

      if (error) {
        throw error
      }

      return data?.commonAgents ?? []
    },
    queryKey: ['my-used-record-common-agents', trimmedKeyword],
  })

  const usageRecordsQuery = useQuery({
    enabled: activeTab === 'records',
    queryFn: async () => {
      const { data, error } = await mobileApiPortalUserCenterUsageRecordsGet({
        keyword: trimmedKeyword || undefined,
      })

      if (error) {
        throw error
      }

      return data?.commonAgents ?? []
    },
    queryKey: ['my-used-record-usage-records', trimmedKeyword],
  })

  const commonAgents = commonAgentsQuery.data ?? []
  const usageRecords = usageRecordsQuery.data ?? []
  const currentAgents: AgentItem[] =
    activeTab === 'common'
      ? commonAgents
      : usageRecords

  const isLoading =
    activeTab === 'common'
      ? commonAgentsQuery.isLoading
      : usageRecordsQuery.isLoading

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
        <img className='w-[120px]' src={usedHistory}></img>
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
        <AgentCardList
          agents={currentAgents}
          emptyText={t('agent.empty')}
          isLoading={isLoading}
        />
      </div>
    </div>
  )
}
