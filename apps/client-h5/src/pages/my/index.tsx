import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Settings } from 'lucide-react'
import type { DailyStats } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  mobileApiPortalUserCenterAnalyticsGet,
  mobileApiPortalUserCenterStatsGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import dayjs from 'dayjs'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import collectBg from '@/assets/imgs/mine/collect-background.png'
import mineLogo from '@/assets/imgs/mine/mine-logo.png'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useMobileHeaderRightSlot } from '@/layout/mobile-header-slot'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'

interface StatCardProps {
  count: number
  label: string
  onClick?: () => void
  style?: React.CSSProperties
}

function StatCard({
  count,
  label,
  onClick,
  style: customStyle,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'flex flex-1 cursor-pointer flex-col items-center justify-center bg-cover bg-center bg-no-repeat py-4',
        onClick && 'active:scale-95'
      )}
      onClick={onClick}
      style={{
        width: '106.33px',
        height: '84px',
        backgroundColor: '#EFF4FA',
        backgroundImage: `url(${collectBg})`,
        border: '1px solid #E1ECF8',
        borderRadius: '12px',
        ...customStyle,
      }}
    >
      <span className='text-2xl font-bold text-gray-900'>{count}</span>
      <span className='mt-1 text-sm text-gray-500'>{label}</span>
    </div>
  )
}

function ProfileInfoSkeleton() {
  return (
    <div className='flex items-start gap-4'>
      <div className='h-[56px] w-[56px] shrink-0 animate-pulse rounded-full bg-[#e6edf8]' />
      <div className='flex flex-1 flex-col gap-2 pt-1'>
        <div className='h-6 w-32 animate-pulse rounded-md bg-[#e6edf8]' />
        <div className='h-4 w-40 animate-pulse rounded-full bg-[#e6edf8]' />
        <div className='flex items-center gap-4'>
          <div className='h-4 w-24 animate-pulse rounded-full bg-[#e6edf8]' />
          <div className='h-4 w-28 animate-pulse rounded-full bg-[#e6edf8]' />
        </div>
      </div>
    </div>
  )
}

function StatCardSkeleton() {
  return (
    <div className='flex h-[84px] flex-1 flex-col items-center justify-center rounded-[12px] border border-[#E1ECF8] bg-[#EFF4FA]'>
      <div className='h-8 w-14 animate-pulse rounded-md bg-[#dce7f5]' />
      <div className='mt-2 h-4 w-16 animate-pulse rounded-full bg-[#dce7f5]' />
    </div>
  )
}

function AnalyticsReportSkeleton() {
  return (
    <>
      <div className='flex items-center justify-between gap-3'>
        <div className='h-7 w-32 animate-pulse rounded-md bg-[#edf2fb]' />
        <div className='flex gap-3'>
          <div className='h-8 w-[88px] animate-pulse rounded-sm bg-[#edf2fb]' />
          <div className='h-8 w-[88px] animate-pulse rounded-sm bg-[#edf2fb]' />
        </div>
      </div>

      <div className='mt-6'>
        <div className='h-5 w-28 animate-pulse rounded-md bg-[#edf2fb]' />
        <div className='mt-2 h-4 w-16 animate-pulse rounded-full bg-[#edf2fb]' />
        <div className='mt-4 h-[220px] animate-pulse rounded-[20px] bg-[#F4F7FC]' />
      </div>

      <div className='mt-5 grid h-full grid-cols-2 gap-3'>
        {Array.from({ length: 2 }).map((_, index) => (
          <div
            key={`analytics-summary-skeleton-${index}`}
            className='flex flex-col items-center justify-center gap-2 rounded-md bg-[#F5F7FE] p-2 px-4'
          >
            <div className='h-8 w-16 animate-pulse rounded-md bg-[#e6edfb]' />
            <div className='h-5 w-24 animate-pulse rounded-full bg-[#e6edfb]' />
          </div>
        ))}
      </div>
    </>
  )
}

const REPORT_RANGES = [
  {
    days: 7 as const,
    label: 'my.analytics.recent7Days',
    defaultValue: '最近7天',
  },
  {
    days: 30 as const,
    label: 'my.analytics.recent30Days',
    defaultValue: '最近30天',
  },
]

type ChartPoint = {
  date: string
  label: string
  value: number
}

type AnalyticsChartProps = {
  data?: DailyStats[]
  metricLabel: string
  days: 7 | 30
}

function formatMetricValue(value?: number | null): string {
  const numericValue = Number(value)

  if (!Number.isFinite(numericValue)) {
    return '0'
  }

  return new Intl.NumberFormat('zh-CN', {
    maximumFractionDigits: Number.isInteger(numericValue) ? 0 : 1,
  }).format(numericValue)
}

function mapStatsToChartPoints(stats?: DailyStats[]): ChartPoint[] {
  if (!Array.isArray(stats) || stats.length === 0) {
    return []
  }

  return [...stats]
    .sort(
      (left, right) => dayjs(left.date).valueOf() - dayjs(right.date).valueOf()
    )
    .map((item) => {
      const parsedDate = dayjs(item.date)

      return {
        date: parsedDate.isValid()
          ? parsedDate.format('YYYY-MM-DD')
          : item.date,
        label: parsedDate.isValid() ? parsedDate.format('M/D') : item.date,
        value: Number(item.value) || 0,
      }
    })
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) {
    return ''
  }

  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`
  }

  let path = `M ${points[0].x} ${points[0].y}`

  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index]
    const next = points[index + 1]
    const controlX = (current.x + next.x) / 2

    path += ` C ${controlX} ${current.y}, ${controlX} ${next.y}, ${next.x} ${next.y}`
  }

  return path
}

function AnalyticsChart({ data, metricLabel, days }: AnalyticsChartProps) {
  const { t } = useTranslation()
  const points = useMemo(() => mapStatsToChartPoints(data), [data])
  const [activeIndex, setActiveIndex] = useState(0)
  const [screenWidth, setScreenWidth] = useState(() => {
    if (typeof window === 'undefined') {
      return 375
    }

    return window.innerWidth
  })
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setActiveIndex(points.length > 0 ? points.length - 1 : 0)
  }, [points])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const handleResize = () => {
      setScreenWidth(window.innerWidth)
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  useEffect(() => {
    if (days !== 30 || !scrollRef.current) {
      return
    }

    const container = scrollRef.current
    container.scrollLeft = container.scrollWidth - container.clientWidth
  }, [days, points.length])

  const baseChartWidth = Math.max(screenWidth - 32, 240)
  const chartHeight = 220
  const paddingTop = 20
  const paddingPlotLeft = 12
  const paddingRight = 14
  const paddingBottom = 28
  const paddingLeft = 40
  const visibleDays = days === 30 ? 7.5 : Math.max(points.length, 1)
  const plotWidth = Math.max(
    baseChartWidth - paddingLeft,
    paddingPlotLeft +
    Math.max(points.length - 1, 1) *
    ((baseChartWidth - paddingLeft - paddingRight) /
      Math.max(visibleDays - 1, 1))
  )
  const graphWidth = plotWidth - paddingPlotLeft - paddingRight
  const graphHeight = chartHeight - paddingTop - paddingBottom
  const maxValue = Math.max(...points.map((item) => item.value), 0)
  const normalizedMax = maxValue > 0 ? Math.ceil(maxValue / 5) * 5 : 5
  const yTicks = Array.from({ length: 6 }, (_, index) =>
    Math.round((normalizedMax / 5) * (5 - index))
  )

  const plotPoints = points.map((point, index) => {
    const x =
      points.length === 1
        ? paddingPlotLeft + graphWidth / 2
        : paddingPlotLeft +
        (graphWidth / Math.max(points.length - 1, 1)) * index
    const y =
      paddingTop + graphHeight - (point.value / normalizedMax) * graphHeight

    return {
      ...point,
      x,
      y,
    }
  })

  const activePoint = plotPoints[activeIndex]
  const linePath = buildSmoothPath(plotPoints)
  const plotAreaPath = linePath
    ? `${linePath} L ${plotPoints[plotPoints.length - 1]?.x ?? 0} ${paddingTop + graphHeight} L ${plotPoints[0]?.x ?? 0} ${paddingTop + graphHeight} Z`
    : ''
  const tooltipWidth = 150
  const tooltipLeft = activePoint
    ? Math.max(
      Math.min(activePoint.x - tooltipWidth / 2, plotWidth - tooltipWidth),
      0
    )
    : 0

  if (points.length === 0) {
    return (
      <div className='flex h-[220px] items-center justify-center rounded-[20px] bg-[#F7F9FD] text-sm text-[#98A2B3]'>
        {t('my.analytics.empty', { defaultValue: '暂无分析数据' })}
      </div>
    )
  }

  return (
    <div className='relative h-[220px] w-full overflow-hidden'>
      <div className='flex h-full'>
        <svg
          className='h-full w-[40px] shrink-0'
          viewBox={`0 0 ${paddingLeft} ${chartHeight}`}
          preserveAspectRatio='none'
        >
          {yTicks.map((tick) => {
            const y =
              paddingTop + graphHeight - (tick / normalizedMax) * graphHeight

            return (
              <text
                key={tick}
                x={paddingLeft - 6}
                y={y + 4}
                fill='#6B7280'
                fontSize='10'
                textAnchor='end'
              >
                {tick}
              </text>
            )
          })}
        </svg>

        <div
          ref={scrollRef}
          className={cn(
            'relative h-full flex-1',
            days === 30
              ? 'overflow-x-auto overflow-y-hidden'
              : 'overflow-hidden'
          )}
        >
          <svg
            className='h-full'
            style={{ width: `${plotWidth}px`, minWidth: '100%' }}
            viewBox={`0 0 ${plotWidth} ${chartHeight}`}
          >
            <defs>
              <linearGradient
                id='analyticsAreaGradient'
                x1='0'
                x2='0'
                y1='0'
                y2='1'
              >
                <stop offset='0%' stopColor='#2F80ED' stopOpacity='0.28' />
                <stop offset='100%' stopColor='#2F80ED' stopOpacity='0.04' />
              </linearGradient>
            </defs>

            {yTicks.map((tick) => {
              const y =
                paddingTop + graphHeight - (tick / normalizedMax) * graphHeight

              return (
                <line
                  key={tick}
                  x1={0}
                  x2={plotWidth}
                  y1={y}
                  y2={y}
                  stroke='#D8E3F0'
                  strokeDasharray='5 5'
                />
              )
            })}

            <line
              x1={0}
              x2={plotWidth}
              y1={paddingTop + graphHeight}
              y2={paddingTop + graphHeight}
              stroke='#D8E3F0'
              strokeWidth='1'
            />

            {activePoint ? (
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={paddingTop}
                y2={paddingTop + graphHeight}
                stroke='#D1D5DB'
                strokeDasharray='5 5'
              />
            ) : null}

            <path d={plotAreaPath} fill='url(#analyticsAreaGradient)' />
            <path
              d={linePath}
              fill='none'
              stroke='#2F78E6'
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeWidth='3'
            />

            {plotPoints.map((point, index) => {
              const previousPoint = plotPoints[index - 1]
              const nextPoint = plotPoints[index + 1]
              const leftBoundary = previousPoint
                ? (previousPoint.x + point.x) / 2
                : 0
              const rightBoundary = nextPoint
                ? (point.x + nextPoint.x) / 2
                : plotWidth

              return (
                <rect
                  key={`${point.date}-hit`}
                  x={leftBoundary}
                  y={paddingTop}
                  width={Math.max(rightBoundary - leftBoundary, 24)}
                  height={graphHeight}
                  fill='transparent'
                  onClick={() => setActiveIndex(index)}
                />
              )
            })}

            {plotPoints.map((point, index) => {
              const isActive = index === activeIndex

              return (
                <g key={point.date} className='pointer-events-none'>
                  <circle
                    cx={point.x}
                    cy={point.y}
                    fill={isActive ? '#FFFFFF' : '#2F78E6'}
                    r={isActive ? 5 : 3}
                    stroke='#2F78E6'
                    strokeWidth={isActive ? 3 : 0}
                  />
                </g>
              )
            })}

            {plotPoints.map((point) => (
              <text
                key={`${point.date}-label`}
                x={point.x}
                y={chartHeight - 6}
                fill='#6B7280'
                fontSize='10'
                textAnchor='middle'
              >
                {point.label}
              </text>
            ))}
          </svg>

          {activePoint ? (
            <div
              className='pointer-events-none absolute top-[68px] rounded-xs border border-white/80 bg-white/95 p-2 shadow backdrop-blur-sm'
              style={{ left: `${tooltipLeft}px`, width: `${tooltipWidth}px` }}
            >
              <div className='text-[14px] text-[#6B7280]'>
                {activePoint.date}
              </div>
              <div className='mt-2 flex items-center gap-2 text-[14px] font-semibold text-[#1F2937]'>
                <span className='h-2.5 w-2.5 rounded-full border-2 border-[#2F78E6] bg-white' />
                <span>
                  {metricLabel}：{formatMetricValue(activePoint.value)}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export default function MyPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const auth = useAuth()
  const [activeDays, setActiveDays] = useState<7 | 30>(7)
  const statsQuery = useQuery({
    queryFn: async () => {
      const { data, error } = await mobileApiPortalUserCenterStatsGet()

      if (error) {
        throw error
      }

      return data
    },
    queryKey: ['user-center-stats'],
  })

  const stats = statsQuery.data
  const isProfileLoading = !auth.userInfo
  const isStatsLoading = statsQuery.isLoading
  const analyticsQuery = useQuery({
    queryFn: async () => {
      const { data, error } = await mobileApiPortalUserCenterAnalyticsGet({
        days: activeDays,
      })

      if (error) {
        throw error
      }

      return data
    },
    queryKey: ['user-center-analytics', activeDays],
  })
  const analytics = analyticsQuery.data
  const isAnalyticsLoading = analyticsQuery.isLoading
  const displayName =
    auth.userInfo?.name?.trim() ||
    auth.userInfo?.username?.trim() ||
    t('my.profile.defaultName', { defaultValue: '未登录用户' })
  const profileSubtitle =
    [
      auth.userInfo?.position?.trim(),
      auth.userInfo?.orgInfoList?.[0]?.name?.trim(),
    ]
      .filter(Boolean)
      .join(' | ') ||
    t('my.profile.defaultSubtitle', { defaultValue: '暂无岗位' })
  const employeeNo = auth.userInfo?.sourceUserId?.trim() || '-'
  const joinedAt = auth.userInfo?.createTime
    ? dayjs(auth.userInfo.createTime).format('YYYY年M月')
    : '-'
  const avatarFallback = Array.from(displayName)[0]?.toUpperCase() || 'U'
  const reportSummaryCards = [
    {
      label: t('my.analytics.totalVisits', { defaultValue: '总访问次数' }),
      value: analytics?.totalVisits ?? 0,
    },
    {
      label: t('my.analytics.recentUsageCount', {
        count: activeDays,
        defaultValue: `近${activeDays}天使用次数`,
      }),
      value: analytics?.monthlyUsage ?? 0,
    },
  ]

  const headerSettingButton = useMemo(
    () => (
      <button
        type='button'
        aria-label={t('common.settings', { defaultValue: '设置' })}
        className='flex h-11 w-11 items-center justify-center rounded-full transition active:scale-95'
        onClick={() => {
          navigate('/app/my/settings')
        }}
      >
        <Settings className='h-5 w-5' />
      </button>
    ),
    [navigate, t]
  )

  useMobileHeaderRightSlot(headerSettingButton)

  return (
    <div className='relative bg-[linear-gradient(236.27deg,_#F1F7FF_0%,_#F5F4FF_64.18%)] pt-10'>
      {/* 背景图 */}
      <div className='shrink-0 px-4'>
        <div className='pointer-events-none absolute top-3 right-0 z-0'>
          <img alt='' className='w-[160px] opacity-95' src={mineLogo} />
        </div>

        <div className='relative z-10 flex flex-col gap-4'>
          {/* 用户信息卡片 */}
          <div className=''>
            {isProfileLoading ? (
              <ProfileInfoSkeleton />
            ) : (
              <div className='flex items-start gap-4'>
                <Avatar className='h-[56px] w-[56px] shadow-xl'>
                  <AvatarImage alt='avatar' src={auth.userInfo?.imageUrl || ''} />
                  <AvatarFallback className='bg-gradient-to-br from-blue-400 to-blue-600 text-lg font-medium text-white'>
                    {avatarFallback}
                  </AvatarFallback>
                </Avatar>
                <div className='flex flex-1 flex-col gap-1 pt-1'>
                  <h2 className='font-bold'>{displayName}</h2>
                  <div className='text-xs'>{profileSubtitle}</div>
                  <div className='flex items-center gap-4 text-xs'>
                    <span>
                      {t('my.profile.employeeNo', { defaultValue: '工号' })}：
                      {employeeNo}
                    </span>
                    <span>
                      {t('my.profile.joinedAt', { defaultValue: '加入时间' })}：
                      {joinedAt}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 统计卡片 */}
          <div className='mb-4 flex gap-3'>
            {isStatsLoading ? (
              <>
                <StatCardSkeleton />
                <StatCardSkeleton />
                <StatCardSkeleton />
              </>
            ) : (
              <>
                <StatCard
                  count={stats?.collections ?? 0}
                  label={t('my.collections', { defaultValue: '我的收藏' })}
                  onClick={() => navigate('/app/my/collections')}
                />
                <StatCard
                  count={stats?.frequentUsed ?? 0}
                  label={t('my.frequentUsed', { defaultValue: '我的常用' })}
                  onClick={() => navigate('/app/my/frequent')}
                  style={{
                    backgroundColor: '#F1FAEF',
                    border: '1px solid #D9F1D4',
                  }}
                />
                <StatCard
                  count={stats?.usageRecords ?? 0}
                  label={t('my.usageRecords', { defaultValue: '使用记录' })}
                  onClick={() => navigate('/app/my/records')}
                  style={{
                    backgroundColor: '#FFF9E2',
                    border: '1px solid #F6F1DA',
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>
      <div className='flex flex-1 flex-col rounded-t-[24px] bg-white px-4 py-5'>
        {isAnalyticsLoading ? (
          <AnalyticsReportSkeleton />
        ) : (
          <>
            <div className='flex items-center justify-between gap-3'>
              <h3 className='text-lg font-semibold text-[#1F2937]'>
                {t('my.analytics.title', { defaultValue: '数据分析报告' })}
              </h3>
              <div className='flex flex-row items-start gap-[12px] text-xs'>
                {REPORT_RANGES.map((option) => {
                  const isActive = option.days === activeDays
                  return (
                    <button
                      key={option.days}
                      className={cn(
                        'inline-block flex-1 rounded-sm px-[16px] py-[6px] text-[12px] whitespace-nowrap transition-all',
                        isActive
                          ? 'bg-[linear-gradient(135deg,_#5377FF_0%,_#7F8CFF_100%)] text-white shadow-[0_8px_20px_rgba(83,119,255,0.24)]'
                          : 'bg-[#F3F5F9] text-[#1F2937]'
                      )}
                      onClick={() => setActiveDays(option.days)}
                      type='button'
                    >
                      {t(option.label, { defaultValue: option.defaultValue })}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className='mt-6'>
              <div className='text-sm font-semibold text-[#1F2937]'>
                {t('my.analytics.usageFrequency', { defaultValue: '使用频次统计' })}
              </div>
              <div className='mt-2 text-xs text-[#3F3F46]'>
                {t('my.analytics.metricLabel', { defaultValue: '会话次数' })}
              </div>

              <div className='mt-4'>
                <AnalyticsChart
                  data={analytics?.sessionStats}
                  days={activeDays}
                  metricLabel={t('my.analytics.metricLabel', {
                    defaultValue: '会话次数',
                  })}
                />
              </div>
            </div>

            <div className='mt-5 grid h-full grid-cols-2 gap-3'>
              {reportSummaryCards.map((card) => (
                <div
                  key={card.label}
                  className='order-0 flex flex-none flex-grow flex-col items-center justify-center gap-2 rounded-md bg-[#F5F7FE] p-2 px-4 text-center'
                >
                  <div className='text-[24px] leading-none font-bold text-[#1F2937]'>
                    {formatMetricValue(card.value)}
                  </div>
                  <div className='text-sm text-[#3F3F46]'>{card.label}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
