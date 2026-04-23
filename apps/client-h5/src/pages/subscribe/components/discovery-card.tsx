import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { SubscriptionDiscoverItem } from '../constants'

type DiscoveryCardProps = {
  item: SubscriptionDiscoverItem
  onSubscribe?: (item: SubscriptionDiscoverItem) => Promise<void> | void
}

export default function DiscoveryCard({ item, onSubscribe }: DiscoveryCardProps) {
  const navigate = useNavigate()
  const [subscribing, setSubscribing] = useState(false)

  const handleOpenDetails = () => {
    navigate(`/app/subscribe/details?id=${encodeURIComponent(item.id)}`)
  }

  const handleSubscribe = async () => {
    if (subscribing) return
    setSubscribing(true)
    await Promise.resolve(onSubscribe?.(item)).finally(() => {
      setSubscribing(false)
    })
  }

  return (
    <Card
      role='button'
      tabIndex={0}
      onClick={handleOpenDetails}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' && event.key !== ' ') {
          return
        }

        event.preventDefault()
        handleOpenDetails()
      }}
      className='overflow-hidden rounded-[8px] border-0 bg-white shadow-none'
    >
      <CardContent className='relative p-4'>
        <div className='pointer-events-none absolute bottom-[-18px] right-[-10px] h-[84px] w-[112px] rounded-full bg-[radial-gradient(circle,rgba(92,111,255,0.16)_0%,rgba(92,111,255,0)_72%)]' />

        <div className='relative space-y-4'>
          <div className='space-y-2'>
            <div className='flex items-center gap-2'>
              <span className='size-[7px] rounded-[1px] bg-[#5252FF]' />
              <h3 className='truncate text-[16px] font-medium leading-none text-[#22262B]'>
                {item.title}
              </h3>
              {item.highlighted ? (
                <span className='rounded-bl-none rounded-br-[8px] rounded-tl-[8px] rounded-tr-[8px] bg-[#EDEFFC] px-[10px] py-[2px] text-[12px] font-medium leading-none'>
                  <span className='bg-[linear-gradient(90deg,#3388FF_0%,#B168FF_100%)] bg-clip-text text-transparent'>
                    已订阅
                  </span>
                </span>
              ) : null}
            </div>

            <p className='line-clamp-2 min-h-10 text-[13px] leading-5 text-text-regular'>
              {item.description}
            </p>
          </div>

          <div className='flex items-center justify-between gap-3'>
            <div className='text-[12px] leading-none text-[#9399A1]'>
              已订阅{item.subscribedCount}
            </div>

            <Button
              disabled={subscribing}
              className='h-8 rounded-[4px] bg-[#165DFF] px-4 text-[14px] font-medium text-white shadow-none hover:bg-[#165DFF]/90'
              onClick={(event) => {
                event.stopPropagation()
                void handleSubscribe()
              }}
            >
              <Plus className='size-4' />
              订阅
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
