import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import SvgIcon from '@/components/common/svg-icon'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { SubscriptionActiveItem } from '../constants'

type SubscribedCardProps = {
  item: SubscriptionActiveItem
  onUnsubscribe?: (item: SubscriptionActiveItem) => Promise<void> | void
}

export default function SubscribedCard({ item, onUnsubscribe }: SubscribedCardProps) {
  const navigate = useNavigate()
  const [unsubscribing, setUnsubscribing] = useState(false)

  const handleUnsubscribe = async () => {
    if (unsubscribing) return
    setUnsubscribing(true)
    await Promise.resolve(onUnsubscribe?.(item)).finally(() => {
      setUnsubscribing(false)
    })
  }

  return (
    <Card className='overflow-hidden rounded-[8px] border-0 bg-white shadow-none'>
      <CardContent className='relative p-4'>
        <div className='pointer-events-none absolute bottom-[-18px] right-[-10px] h-[84px] w-[112px] rounded-full bg-[radial-gradient(circle,rgba(92,111,255,0.16)_0%,rgba(92,111,255,0)_72%)]' />

        <div className='relative space-y-4'>
          <div className='space-y-2'>
            <div className='flex items-center gap-2'>
              <span className='size-[7px] rounded-[1px] bg-[#5252FF]' />
              <h3 className='truncate text-[16px] font-medium leading-none text-[#22262B]'>
                {item.title}
              </h3>
              <span className='rounded-bl-none rounded-br-[8px] rounded-tl-[8px] rounded-tr-[8px] bg-[#EDEFFC] px-[10px] py-[2px] text-[12px] font-medium leading-none'>
                <span className='bg-[linear-gradient(90deg,#3388FF_0%,#B168FF_100%)] bg-clip-text text-transparent'>
                  已订阅
                </span>
              </span>
            </div>

            <p className='line-clamp-2 min-h-10 text-[13px] leading-5 text-text-regular'>
              {item.description}
            </p>

            <div className='grid grid-cols-3 gap-3 rounded-[4px] bg-[#F5F7F9] px-4 py-3'>
              <div>
                <div className='mb-1 flex items-center gap-1 text-[12px] leading-none text-text-regular'>
                  <SvgIcon name='subscribe1' className='size-5' />
                  <span>订阅时间</span>
                </div>
                <div className='text-[12px] font-[400] leading-none text-[#22262B]'>
                  {item.subscribedAt}
                </div>
              </div>

              <div>
                <div className='mb-1 flex items-center gap-1 text-[12px] leading-none text-text-regular'>
                  <SvgIcon name='clock' className='size-5' />
                  <span>上次执行</span>
                </div>
                <div className='text-[12px] font-[400] leading-none text-[#22262B]'>
                  {item.lastExecutedAt}
                </div>
              </div>

              <div>
                <div className='mb-1 flex items-center gap-1 text-[12px] leading-none text-text-regular'>
                  <SvgIcon name='refresh' className='size-5' />
                  <span>更新频率</span>
                </div>
                <div className='text-[12px] font-[400] leading-none text-[#22262B]'>
                  {item.refreshCycle}
                </div>
              </div>
            </div>
          </div>

          <div className='flex items-center justify-end gap-2'>
            <Button
              disabled={unsubscribing}
              variant='outline'
              className='h-8 rounded-[4px] border-[#E1E3EF] px-4 text-[14px] font-medium text-[#22262B] shadow-none hover:bg-white'
              onClick={() => {
                $dialog.show({
                  title: '取消订阅',
                  content: `确定要取消订阅「${item.title}」吗？`,
                  onOK: async () => {
                    await handleUnsubscribe()
                  },
                })
              }}
            >
              取消订阅
            </Button>

            <Button
              className='h-8 rounded-[4px] bg-[#165DFF] px-4 text-[14px] font-medium text-white shadow-none hover:bg-[#165DFF]/90'
              onClick={() => {
                navigate(`/app/subscribe/details?id=${encodeURIComponent(item.id)}`)
              }}
            >
              <BarChart3 className='size-4' />
              查看结果
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
