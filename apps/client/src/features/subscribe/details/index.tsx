import { useEffect, useRef, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@gce/ui'
import { Clock3, Maximize2, Minimize2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ViewLayout } from '@/components/layout/view-layout'
import EmptyComp from '@/components/common/empty-comp'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import {
  portalScheduledTaskCenterDetailGet,
  portalScheduledTaskCenterSubscribePost,
  portalScheduledTaskCenterUnsubscribePost,
} from '@/servers'
import ActivityTrendChart from './components/activity-trend-chart'
import DetailDateFilter from './components/detail-date-filter'
import DetailOverview from './components/detail-overview'
import TopAppUsageChart from './components/top-app-usage-chart'
import TopPopularAppsChart from './components/top-popular-apps-chart'
import TopRightBgSubscribe from '../components/top-right-bg'

export default function SubscribeDetails() {
  const { t } = useTranslation()
  const { ownSpace } = useAuth()
  const { message } = useToast()
  const search = useSearch({ strict: false }) as { id?: unknown }
  const detailId = typeof search.id === 'string' ? search.id : undefined
  const taskId = detailId ? Number(detailId) : undefined
  const {
    data: detailData,
    refetch,
  } = useQuery({
    queryKey: ['subscribeDetail', ownSpace?.id, taskId],
    queryFn: async () => {
      const res = await portalScheduledTaskCenterDetailGet({
        space_id: ownSpace!.id,
        task_id: taskId!,
      })
      if (res.error) throw res.error
      return res
    },
    enabled: !!ownSpace?.id && !!taskId,
  })
  const detail = detailData?.data
  const [isFullscreen, setIsFullscreen] = useState(false)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const resultTitle =
    detail?.querySnapshot?.displayTitle || detail?.displayTitle || detail?.taskName || '-'
  const resultTime =
    detail?.latestExecution?.finishedAt || detail?.lastExecuteTime || '-'

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === panelRef.current)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  const handleToggleFullscreen = async () => {
    const panelElement = panelRef.current
    if (!panelElement) return

    if (document.fullscreenElement === panelElement) {
      await document.exitFullscreen()
      return
    }

    await panelElement.requestFullscreen()
  }

  const handleSubscriptionChange = async (nextSubscribed: boolean) => {
    if (!ownSpace?.id || !taskId) return

    const api = nextSubscribed
      ? portalScheduledTaskCenterSubscribePost
      : portalScheduledTaskCenterUnsubscribePost
    const { error } = await api({
      spaceId: ownSpace.id,
      taskId,
    })
    if (error) return

    message({
      variant: 'success',
      description: nextSubscribed
        ? t('subscribe.subscribeSuccess')
        : t('subscribe.unsubscribeSuccess'),
    })
    await refetch()
  }

  return (
    <ViewLayout
      // className='bg-background mx-[-32px] my-[-24px] px-[32px] py-[24px]'
      className='bg-background px-[32px] py-[24px]'
      header={
        <div className='mx-auto'>
          {detail ? (
            <DetailOverview
              detail={detail}
              detailId={detailId}
              onSubscriptionChange={handleSubscriptionChange}
            />
          ) : (
            <div className='mb-6'>
              <EmptyComp />
            </div>
          )}
          <TopRightBgSubscribe />
        </div>
      }
      scrollable={false}
    >
      <div
        ref={panelRef}
        className='relative overflow-hidden h-full rounded-[12px] bg-[linear-gradient(180deg,#FDFEFF_0%,#F3F9FF_100%)] dark:bg-[linear-gradient(180deg,#151A22_0%,#10151D_100%)]'
      >
        <section className='relative mx-auto rounded-lg h-full overflow-hidden flex flex-col gap-0 bg-[linear-gradient(180deg,#EEF5FF_0%,#EAF3FF_100%)] p-4 shadow-[0_12px_32px_rgba(79,117,255,0.06)] dark:border-white/8 dark:bg-[linear-gradient(180deg,rgba(28,35,48,0.94)_0%,rgba(19,25,36,0.98)_100%)]'>
          <div className='z-10 -mx-4 flex flex-col gap-3 bg-[linear-gradient(180deg,rgba(238,245,255,0.98)_0%,rgba(234,243,255,0.94)_100%)] px-4 pb-4 supports-[backdrop-filter]:backdrop-blur-sm lg:flex-row lg:items-center lg:justify-between dark:bg-[linear-gradient(180deg,rgba(28,35,48,0.98)_0%,rgba(19,25,36,0.94)_100%)]'>
            <div className='flex min-w-0 flex-wrap items-center gap-3'>
              <h2 className='bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] bg-clip-text text-[18px] font-[500] text-transparent'>
                {resultTitle}
              </h2>
              <span className='text-text-regular bg-background/90 rounded-[4px] px-2 inline-flex items-center gap-1 text-[12px] leading-5'>
                <Clock3 className='size-[14px]' />
                {resultTime}
              </span>
            </div>

            <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
              <DetailDateFilter />

              <Button
                type='button'
                variant='outline'
                className='size-8 rounded-[6px] border-[#D9E3F8] bg-white/70 px-0 shadow-none hover:bg-white dark:border-white/10 dark:bg-white/6 dark:hover:bg-white/10'
                onClick={() => {
                  void handleToggleFullscreen()
                }}
                title={
                  isFullscreen
                    ? t('subscribe.exitFullscreen')
                    : t('subscribe.enterFullscreen')
                }
              >
                {isFullscreen ? (
                  <Minimize2 className='size-4' />
                ) : (
                  <Maximize2 className='size-4' />
                )}
              </Button>
            </div>
          </div>
          <div className=' overflow-auto flex-1 pr-1'>
            <div className='grid gap-4 xl:grid-cols-2'>
              <TopAppUsageChart />
              <TopPopularAppsChart />
            </div>

            <div className='mt-4'>
              <ActivityTrendChart />
            </div>
          </div>

        </section>
      </div>
    </ViewLayout>
  )
}
