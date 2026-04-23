import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import BreadcrumbComp from '@/components/breadcrumb'
import PurpleButton from '@/components/common/purple-button'
import SvgIcon from '@/components/common/svg-icon'
import type { SubscribeDetailData } from '../constants'

type DetailOverviewProps = {
  detail: SubscribeDetailData
  detailId?: string
  onSubscriptionChange?: (nextSubscribed: boolean) => Promise<void> | void
}

export default function DetailOverview({
  detail,
  detailId,
  onSubscriptionChange,
}: DetailOverviewProps) {
  const { t } = useTranslation()
  const title = detail.displayTitle || detail.taskName
  const description = detail.description || '-'
  const subscriptionTime = detail.subscriptionTime || '-'
  const lastExecuteTime = detail.lastExecuteTime || '-'
  const updateFrequency = detail.updateFrequency || '-'
  const isSubscribed = Boolean(detail.isSubscribed)
  const [submitting, setSubmitting] = useState(false)

  const handleSubscriptionChange = async () => {
    if (submitting) return
    setSubmitting(true)
    await Promise.resolve(onSubscriptionChange?.(!isSubscribed)).finally(() => {
      setSubmitting(false)
    })
  }

  return (
    <section className='mb-6 relative z-11'>
      <BreadcrumbComp
        className='mb-4'
        list={[
          {
            name: t('menu.SQLSubscibe'),
            to: '/subscribe',
          },
          {
            name: t('subscribe.detail'),
            to: detailId
              ? `/subscribe/details?id=${encodeURIComponent(detailId)}`
              : '/subscribe/details',
          },
        ]}
      />

      <div className='flex flex-col gap-4 md:flex-row md:items-start md:justify-between'>
        <div className='min-w-0 flex-1'>
          <div className='mb-2 flex flex-wrap items-center gap-3'>
            <div className='flex items-center gap-2'>
              <span className='size-[7px] shrink-0 bg-[#5252FF]' />
              <h1 className='text-[20px] font-[500] truncate'>
                {title}
              </h1>
            </div>

            <div className='bg-[#EDEFFC] dark:bg-muted rounded-t-[8px] rounded-r-[8px] px-[10px] py-[2px] font-[500] text-xs'>
              <span className='bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] bg-clip-text text-transparent'>
                {t('subscribe.subscribedCount')}
                {detail.subscriptionCount}
              </span>
            </div>
          </div>

          <p className='text-text-regular mb-3 text-[13px] line-clamp-2'>
            {description}
          </p>

          <div className='text-text-regular flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] leading-5'>
            <span className='inline-flex items-center gap-1  px-1 py-[2px] bg-[#F5F6FB] dark:bg-[#2D2D2D]'>
              <SvgIcon name='subscribe1' className='size-5' />
              {t('subscribe.subscribedAt')}
              {subscriptionTime}
            </span>
            <span className='inline-flex items-center gap-1 px-1 py-[2px] bg-[#F5F6FB] dark:bg-[#2D2D2D]'>
              {/* <Clock3 className='size-4' /> */}
              <SvgIcon name='clock' className='size-4'></SvgIcon>
              {t('subscribe.lastExecutedAt')}
              {lastExecuteTime}
            </span>
            <span className='inline-flex items-center gap-1 px-1 py-[2px] bg-[#F5F6FB] dark:bg-[#2D2D2D]'>
              {/* <RefreshCcw className='size-4' /> */}
              <SvgIcon name='refresh' className='size-4'></SvgIcon>
              {t('subscribe.refreshCycle')}
              {updateFrequency}
            </span>
          </div>
        </div>

        <PurpleButton
          isActive={!isSubscribed}
          gradation={!isSubscribed}
          disabled={submitting}
          className='h-8 shrink-0 gap-1 rounded-[6px] px-4 py-2 font-[600] hover:opacity-95'
          onClick={() => {
            void handleSubscriptionChange()
          }}
        >
          {isSubscribed ? <X className='size-4' /> : <Plus className='size-4' />}
          {isSubscribed
            ? t('subscribe.cancelSubscription')
            : t('subscribe.subscribe')}
        </PurpleButton>
      </div>
    </section>
  )
}
