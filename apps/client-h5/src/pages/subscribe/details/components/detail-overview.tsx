import { useState } from 'react'
import { CalendarDays, Clock3, Plus, RefreshCw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { SubscribeDetailData } from '../constants'

type DetailOverviewProps = {
  detail: SubscribeDetailData
  onSubscriptionChange?: (nextSubscribed: boolean) => Promise<void> | void
}

export default function DetailOverview({
  detail,
  onSubscriptionChange,
}: DetailOverviewProps) {
  const isSubscribed = detail.isSubscribed !== false
  const [submitting, setSubmitting] = useState(false)

  const handleSubscriptionChange = async () => {
    if (submitting) return
    setSubmitting(true)
    await Promise.resolve(onSubscriptionChange?.(!isSubscribed)).finally(() => {
      setSubmitting(false)
    })
  }

  return (
    <section className='space-y-3'>
      <div className='flex items-start justify-between gap-3'>
        <div className='min-w-0 flex-1 space-y-2'>
          <div className='flex items-center gap-2'>
            <span className='size-[7px] rounded-[1px] bg-[#5252FF]' />
            <h1 className='truncate text-[16px] font-medium text-[#22262B]'>
              {detail.title}
            </h1>
            <span className='rounded-bl-none rounded-br-[8px] rounded-tl-[8px] rounded-tr-[8px] bg-[#EDEFFC] px-[10px] py-[2px] text-[12px] font-medium leading-none'>
              <span className='bg-[linear-gradient(90deg,#3388FF_0%,#B168FF_100%)] bg-clip-text text-transparent'>
                {detail.tagText.replace(/\s+/g, '')}
              </span>
            </span>
          </div>

          <p className='text-[13px] leading-6 text-[#5F6873]'>
            {detail.description}
          </p>
        </div>

        <Button
          disabled={submitting}
          variant={isSubscribed ? 'outline' : 'default'}
          className='h-8 rounded-[4px] border-[#E1E3EF] px-4 text-[14px] font-medium shadow-none'
          onClick={() => {
            void handleSubscriptionChange()
          }}
        >
          {isSubscribed ? <X className='size-4' /> : <Plus className='size-4' />}
          {isSubscribed ? '取消订阅' : '订阅'}
        </Button>
      </div>

      <div className='grid grid-cols-3 gap-3 rounded-[4px] bg-[#F5F7F9] px-4 py-3'>
        <div className='space-y-1'>
          <div className='flex items-center gap-1 text-[12px] leading-none text-[#9399A1]'>
            <CalendarDays className='size-3.5' />
            <span>订阅时间</span>
          </div>
          <div className='text-[12px] leading-none text-[#22262B]'>
            {detail.subscribedAt}
          </div>
        </div>

        <div className='space-y-1'>
          <div className='flex items-center gap-1 text-[12px] leading-none text-[#9399A1]'>
            <Clock3 className='size-3.5' />
            <span>上次执行</span>
          </div>
          <div className='text-[12px] leading-none text-[#22262B]'>
            {detail.lastExecutedAt}
          </div>
        </div>

        <div className='space-y-1'>
          <div className='flex items-center gap-1 text-[12px] leading-none text-[#9399A1]'>
            <RefreshCw className='size-3.5' />
            <span>更新频率</span>
          </div>
          <div className='text-[12px] leading-none text-[#22262B]'>
            {detail.refreshCycle}
          </div>
        </div>
      </div>
    </section>
  )
}
