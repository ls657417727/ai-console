import { useState } from 'react'
import { Button } from '@gce/ui'
import { useNavigate } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import PurpleButton from '@/components/common/purple-button'
import SvgIcon from '@/components/common/svg-icon'
import CardBgPng from '@/assets/imgs/subscribe-card-bg.png'
import {
  SUBSCRIBE_CARD_SURFACE_CLASSNAME,
  type SubscriptionActiveItem,
} from '../constants'
import { useConfirm } from '@/hooks/use-confirm'

type SubscribedCardProps = {
  item: SubscriptionActiveItem
  onUnsubscribe?: (item: SubscriptionActiveItem) => Promise<void> | void
}

export default function SubscribedCard({ item, onUnsubscribe }: SubscribedCardProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { confirm } = useConfirm()
  const title = item.displayTitle || item.taskName
  const description = item.description || '-'
  const subscriptionTime = item.subscriptionTime || '-'
  const lastExecuteTime = item.lastExecuteTime || '-'
  const updateFrequency = item.updateFrequency || '-'
  const [unsubscribing, setUnsubscribing] = useState(false)

  const handleUnsubscribe = async () => {
    if (unsubscribing) return
    setUnsubscribing(true)
    await Promise.resolve(onUnsubscribe?.(item)).finally(() => {
      setUnsubscribing(false)
    })
  }

  return (
    <article className={SUBSCRIBE_CARD_SURFACE_CLASSNAME}>
      <img
        src={CardBgPng}
        className='pointer-events-none absolute right-3 bottom-2 w-1/10 object-cover opacity-35 dark:text-white/10'
      />

      <div className='relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between'>
        <div className='min-w-0 flex-1'>
          <div className='mb-2 flex flex-wrap items-center gap-3'>
            <div className='flex items-center gap-2'>
              <span className='size-[7px] shrink-0 bg-[#5252FF]' />
              <h3 className='text-[16px] leading-6 font-[600]'>{title}</h3>
            </div>

            <div className='bg-background rounded-tl-[8px] rounded-tr-[8px] rounded-br-[8px] rounded-bl-none px-[10px] py-[2px]'>
              <div className='bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] bg-clip-text text-xs text-transparent'>
                {t('subscribe.subscribed')}
              </div>
            </div>
          </div>

          <p className='text-text-regular mb-4 text-[13px] leading-6'>
            {description}
          </p>

          <div className='text-text-regular flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px]'>
            <span className='inline-flex items-center gap-1'>
              <SvgIcon name='subscribe1' className='size-5' />
              {t('subscribe.subscribedAt')}
              {subscriptionTime}
            </span>
            <span className='inline-flex items-center gap-1'>
              <SvgIcon name='clock' className='size-[16px]' />
              {t('subscribe.lastExecutedAt')}
              {lastExecuteTime}
            </span>
            <span className='inline-flex items-center gap-1'>
              <SvgIcon name='refresh' className='size-[16px]' />
              {t('subscribe.refreshCycle')}
              {updateFrequency}
            </span>
          </div>
        </div>

        <div className='relative flex shrink-0 items-center gap-2'>
          <Button
            type='button'
            variant='outline'
            disabled={unsubscribing}
            className='h-8 rounded-[6px] border-[#D7DDEA] bg-background px-4 text-[14px] font-[500] shadow-none hover:bg-layout dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/8'
            onClick={() => {
              confirm({
                title: t('subscribe.cancelSubscription'),
                desc:t('subscribe.cancelSubscriptionConfirm'),
                onOk: async () => {
                  await handleUnsubscribe()
                }
              }
              )
            }}
          >
            <X className='size-4' />
            {t('subscribe.cancelSubscription')}
          </Button>

          <PurpleButton
            isActive
            className='h-8 gap-2 rounded-[6px] border border-transparent px-4 font-[600] hover:border-primary hover:opacity-95'
            onClick={() => {
              void navigate({
                to: '/subscribe/details',
                search: {
                  id: String(item.id),
                },
              })
            }}
          >
            <SvgIcon name='statistics' className='size-5' />
            {t('subscribe.viewResults')}
          </PurpleButton>
        </div>
      </div>
    </article >
  )
}
