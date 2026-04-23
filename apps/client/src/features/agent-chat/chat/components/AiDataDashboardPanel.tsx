import { Button } from '@gce/ui'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { ChatChartCard } from '@/components/chat-chart'
import type { StandardMessage } from '../types'
import EmptyComp from '@/components/common/empty-comp'
import SvgIcon from '@/components/common/svg-icon'
import { useTranslation } from 'react-i18next'

export default memo(function AiDataDashboardPanel({
  messages,
  className,
}: {
  messages: StandardMessage[]
  className?: string
}) {
  const [expanded, setExpanded] = useState(false)
  const panelRef = useRef<HTMLElement | null>(null)
  const {t} = useTranslation()
  const latestChart = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index]
      // if (message?.chart && message.chart.type === 'dashboard') { //dashboard
      if (message?.chart) { //dashboard
        return message.chart
      }
    }

    return null
  }, [messages])
  const shouldHideChartDetails =
    latestChart?.type === 'dashboard' ||
    (Array.isArray(latestChart?.widgets) && latestChart.widgets.length > 0)

  useEffect(() => {
    const handleFullscreenChange = () => {
      setExpanded(document.fullscreenElement === panelRef.current)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  // handleToggleFullscreen: 使用浏览器 Fullscreen API 切换仪表盘全屏展示。
  const handleToggleFullscreen = async () => {
    const panelElement = panelRef.current
    if (!panelElement || typeof panelElement.requestFullscreen !== 'function') {
      return
    }

    if (document.fullscreenElement === panelElement) {
      await document.exitFullscreen()
      return
    }

    await panelElement.requestFullscreen()
  }

  return (
    <section
      ref={panelRef}
      className={cn(
        'min-h-[320px] rounded-lg p-4 lg:min-h-0 dark:bg-[linear-gradient(0deg,#222_0%,#222_25%,#333_100%)]  bg-[linear-gradient(180deg,rgba(235,244,255,0.70)_0.04%,#E9F2FF_75.32%)]',
        expanded && 'h-full min-h-0 overflow-auto bg-background rounded-none',
        className
      )}
    >
      <div className='mb-4 flex items-center justify-between gap-3'>
        <div className='flex items-center gap-2 text-sm font-medium text-foreground'>
          {/* <LayoutDashboard className='size-4' /> */}
          <span className='text-[18px] bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] bg-clip-text text-xs text-transparent'>
            {t('common.dashboard')}
          </span>
        </div>
        <Button
          type='button'
          variant='ghost'
          className='text-xs hover:bg-transtansparent p-0'
          onClick={() => {
            void handleToggleFullscreen()
          }}
        >
          {expanded ? (
            <SvgIcon name='no-fullscreen' className='size-5' ></SvgIcon>
          ) : (
            <SvgIcon name='fullscreen' className='size-5' ></SvgIcon>
          )}
          {/* {expanded ? '退出全屏' : '全屏展示'} */}
        </Button>
      </div>

      {latestChart ? (
        <ChatChartCard chart={latestChart} hideDetails={shouldHideChartDetails} />
      ) : (
        <div className='text-muted-foreground flex min-h-[280px] items-center justify-center rounded-lg bg-card/60 text-sm'>
          <EmptyComp title={t('page.agent.dashboard.noData')}></EmptyComp>
        </div>
      )}
    </section>
  )
})
