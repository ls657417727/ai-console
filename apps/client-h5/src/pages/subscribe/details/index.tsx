import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Clock3 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '@/context/auth-provider'
import { toast } from '@/components/ui/sonner'
import ActivityTrendChart from './components/activity-trend-chart'
import DetailDateFilter from './components/detail-date-filter'
import DetailOverview from './components/detail-overview'
import TopAppUsageChart from './components/top-app-usage-chart'
import TopPopularAppsChart from './components/top-popular-apps-chart'
import { resolveSubscribeDetail } from './constants'
import {
  fetchSubscribeDetail,
  subscribeScheduledTask,
  unsubscribeScheduledTask,
} from '../services'

export default function SubscribeDetailsPage() {
  const [searchParams] = useSearchParams()
  const { ownSpaceInfo } = useAuth()
  const detailId = searchParams.get('id')?.trim() || undefined
  const spaceId = ownSpaceInfo?.id || 0
  const detailQuery = useQuery({
    queryKey: ['subscribe-detail', spaceId, detailId],
    queryFn: () =>
      fetchSubscribeDetail({
        spaceId,
        id: detailId || '',
      }),
    enabled: Boolean(spaceId && detailId),
  })
  const fallbackDetail = useMemo(() => resolveSubscribeDetail(detailId), [detailId])
  const detail = detailQuery.data || fallbackDetail

  const handleSubscriptionChange = async (nextSubscribed: boolean) => {
    if (!spaceId || !detailId) return

    const success = nextSubscribed
      ? await subscribeScheduledTask({ spaceId, id: detailId })
      : await unsubscribeScheduledTask({ spaceId, id: detailId })
    if (!success) return

    toast.success(nextSubscribed ? '订阅成功' : '取消订阅成功')
    await detailQuery.refetch()
  }

  return (
    <div className='min-h-full bg-[#F0F3F8] pb-8'>
      <section className='rounded-b-[8px] bg-white px-4 py-3'>
        <div className='mx-auto flex w-full max-w-xl flex-col gap-4'>
          <DetailOverview
            detail={detail}
            onSubscriptionChange={handleSubscriptionChange}
          />
        </div>
      </section>

      <div className='mx-auto flex w-full max-w-xl flex-col gap-[10px] px-4 pt-4'>
        <section className='space-y-[10px]'>
          <div className='flex items-center gap-2'>
            <h2 className='bg-[linear-gradient(90deg,#3388FF_0%,#B168FF_100%)] bg-clip-text text-[16px] font-medium text-transparent'>
              {detail.resultTitle}
            </h2>
            <div className='inline-flex items-center gap-1 rounded-[4px] bg-white/60 px-2 py-[2px] text-[12px] text-[#22262B]'>
              <Clock3 className='size-3.5 text-[#5F6873]' />
              <span>{detail.resultTime}</span>
            </div>
          </div>

          <DetailDateFilter />
        </section>

        <TopAppUsageChart />
        <TopPopularAppsChart />
        <ActivityTrendChart />
      </div>
    </div>
  )
}
