import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import PurpleButton from '@/components/common/purple-button'
import {
  SUBSCRIBE_CARD_SURFACE_CLASSNAME,
  type SubscriptionDiscoverItem,
} from '../constants'
import CardBgPng from '@/assets/imgs/subscribe-card-bg.png'

type DiscoveryCardProps = {
  item: SubscriptionDiscoverItem
  onSubscribe?: (item: SubscriptionDiscoverItem) => Promise<void> | void
}

export default function DiscoveryCard({ item, onSubscribe }: DiscoveryCardProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const title = item.displayTitle || item.taskName
  const description = item.description || '-'
  const [subscribing, setSubscribing] = useState(false)

  const handleOpenDetails = () => {
    void navigate({
      to: '/subscribe/details',
      search: {
        id: String(item.id),
      },
    })
  }

  const handleSubscribe = async () => {
    if (subscribing) return
    setSubscribing(true)
    await Promise.resolve(onSubscribe?.(item)).finally(() => {
      setSubscribing(false)
    })
  }

  return (
    <article
      role='button'
      tabIndex={0}
      onClick={handleOpenDetails}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        handleOpenDetails()
      }}
      className={cn(
        SUBSCRIBE_CARD_SURFACE_CLASSNAME,
        'group focus-visible:ring-primary/30 cursor-pointer focus-visible:ring-2 focus-visible:outline-none'
      )}
    >
      <img
        src={CardBgPng}
        className='pointer-events-none absolute right-3 bottom-2 w-1/3 object-cover opacity-35 dark:text-white/10'
      />

      <div className='relative flex min-h-[120px] flex-col justify-between'>
        <div>
          <div className='mb-2 flex items-center gap-2'>
            <span className='size-[7px] shrink-0 bg-[#5252FF]' />
            <h3 className='truncate text-[16px] leading-6 font-[600]'>
              {title}
            </h3>
          </div>

          <p className='text-text-regular line-clamp-2 text-[13px] leading-6'>
            {description}
          </p>
        </div>

        <div className='mt-4 flex flex-col gap-3 opacity-100 transition-all duration-100 group-hover:opacity-0'>
          <span className='text-text-regular text-[12px]'>
            {t('subscribe.subscribedCount')}
            {item.subscriptionCount}
          </span>
        </div>

        <div className='absolute bottom-0 left-0 w-full translate-y-4 opacity-0 duration-300 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100'>
          <PurpleButton
            isActive
            disabled={subscribing}
            className={cn('h-9 w-full gap-2 font-[600]')}
            onClick={(event) => {
              event.stopPropagation()
              void handleSubscribe()
            }}
          >
            <Plus className='size-4' />
            {t('subscribe.subscribe')}
          </PurpleButton>
        </div>
      </div>
    </article>
  )
}
