import { useEffect, useMemo, useState } from 'react'
import {
  portalUserCenterAnalyticsGet,
  portalUserCenterStatsGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import { Button, cn } from '@gce/ui'
import { Edit3 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useRequest } from '@/hooks/use-request'
import { TrendPanel } from './components/TrendPanel'
import { ChangePasswordDialog } from './components/change-passwords-dialog'
import { FavoriteDialog } from './components/favorite-dialog'
import { UsageRecordsDialog } from './components/usage-records-dialog'
import {
  CARD_TONE_STYLES,
  RangeOptions,
  StatCards,
  TrendPanels,
  UsageMetricCards,
} from './enums'
import type {
  TrendRange,
  UserCenterProfileViewModel,
  UserCenterUsageDialogEntry,
} from './type'
import {
  formatJoinDate,
  mapDailyStatsToTrendPoints,
} from './utils'
import { formatNumber } from '@/lib/utils'

export default function UserCenter() {
  const { t } = useTranslation()
  const { userInfo } = useAuth()

  const [activeRange, setActiveRange] = useState<TrendRange>('7d')
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [favoriteDialogOpen, setFavoriteDialogOpen] = useState(false)
  const [usageDialogOpen, setUsageDialogOpen] = useState(false)
  const [usageDialogEntry, setUsageDialogEntry] =
    useState<UserCenterUsageDialogEntry>('common')

  const { data: statsData } = useRequest({
    api: portalUserCenterStatsGet,
  })

  const { data: analyticsData, getData: fetchAnalyticsData } = useRequest({
    api: portalUserCenterAnalyticsGet,
    immediate: false,
  })

  const profile = useMemo<UserCenterProfileViewModel>(() => {
    const displayName =
      userInfo?.name?.trim() ||
      userInfo?.username?.trim() ||
      t('page.userCenter.defaultName')
    const fallbackAvatar =
      displayName.trim().length > 0
        ? Array.from(displayName.trim())[0].toUpperCase()
        : '?'
    return {
      displayName,
      position:
        userInfo?.position?.trim() || t('page.userCenter.defaultPosition'),
      sourceUserId:
        userInfo?.sourceUserId?.trim() ||
        t('page.userCenter.unknownEmployeeId'),
      joinDate: formatJoinDate(
        userInfo?.createTime,
        t('page.userCenter.unknownJoinDate')
      ),
      avatarUrl: userInfo?.imageUrl || '',
      avatarFallback: fallbackAvatar,
    }
  }, [t, userInfo])

  useEffect(() => {
    const days = activeRange === '30d' ? 30 : 7
    fetchAnalyticsData({ days }).catch(() => undefined)
  }, [activeRange, fetchAnalyticsData])

  const handleDialogOpenChange = (open: boolean) => {
    setPasswordDialogOpen(open)
  }
  const handleFavoriteDialogOpenChange = (open: boolean) => {
    setFavoriteDialogOpen(open)
  }

  const handleUsageDialogOpenChange = (open: boolean) => {
    setUsageDialogOpen(open)
  }

  const handleStatCardClick = (cardId: string) => {
    if (cardId === 'favorite') {
      setFavoriteDialogOpen(true)
      return
    }

    if (cardId === 'common' || cardId === 'records') {
      setUsageDialogEntry(cardId)
      setUsageDialogOpen(true)
    }
  }

  return (
    <>
      <div className='mx-auto flex w-full max-w-[1280px] flex-col gap-4 pb-4'>
        <section className='border-b2 rounded-xl border bg-[var(--background-main-content)] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.03)]'>
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <h1 className='text-text-primary text-2xl font-semibold'>
              {t('page.userCenter.title')}
            </h1>
            <Button
              type='button'
              variant='outline'
              className='gap-2'
              onClick={() => setPasswordDialogOpen(true)}
            >
              <Edit3 className='size-4' />
              {t('page.userCenter.changePassword')}
            </Button>
          </div>

          <div className='mt-6 flex flex-wrap items-center gap-4'>
            <div className='flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#D8E3FF] bg-[#EEF3FF]'>
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className='size-full object-cover'
                />
              ) : (
                <span className='text-primary text-lg font-semibold'>
                  {profile.avatarFallback}
                </span>
              )}
            </div>

            <div className='min-w-0 flex-1'>
              <p className='text-text-primary truncate text-xl font-semibold'>
                {profile.displayName}
              </p>
              <p className='text-text-regular mt-1 text-sm'>
                {profile.position}
              </p>
              <div className='text-text-hint mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm'>
                <span>
                  {t('page.userCenter.employeeIdLabel')}:
                  <span className='text-text-regular ml-1'>
                    {profile.sourceUserId}
                  </span>
                </span>
                <span>
                  {t('page.userCenter.joinDateLabel')}:
                  <span className='text-text-regular ml-1'>
                    {profile.joinDate}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className='border-b2 rounded-xl border bg-[var(--background-main-content)] p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)]'>
          <h2 className='text-text-primary text-lg font-semibold'>
            {t('page.userCenter.myAgentsTitle')}
          </h2>
          <div className='mt-4 grid gap-3 md:grid-cols-3'>
            {StatCards.map((card) => {
              const Icon = card.icon
              const toneStyle = CARD_TONE_STYLES[card.tone]
              const data = (statsData as any)?.[card.key]
              return (
                <article
                  key={card.id}
                  className={cn(
                    'rounded-lg border border-transparent p-4',
                    'hover:border-primary cursor-pointer',
                    toneStyle.container
                  )}
                  onClick={() => handleStatCardClick(card.id)}
                >
                  <div className='flex items-center justify-between gap-3'>
                    <div>
                      <p className='text-text-regular text-sm'>
                        {t(card.titleKey)}
                      </p>
                      <p className='text-text-primary mt-2 text-2xl font-semibold'>
                        {formatNumber(data)}
                        {card.unitKey && (
                          <span className='text-text-regular ml-1 text-sm font-normal'>
                            {t(card.unitKey)}
                          </span>
                        )}
                      </p>
                    </div>
                    <img className='h-[64px] w-[64px]' src={Icon} alt='' />
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <section className='border-b2 rounded-xl border bg-[var(--background-main-content)] p-4 shadow-[0_2px_8px_rgba(0,0,0,0.03)]'>
          <div className='flex flex-wrap items-center justify-between gap-3'>
            <h2 className='text-text-primary text-lg font-semibold'>
              {t('page.userCenter.dataReportTitle')}
            </h2>
            <div className='bg-layout inline-flex rounded-md p-1'>
              {RangeOptions.map((option) => (
                <Button
                  key={option.value}
                  type='button'
                  size='sm'
                  variant='ghost'
                  className={cn(
                    'h-8 rounded-sm px-3 text-xs',
                    activeRange === option.value
                      ? 'bg-primary hover:bg-primary/90 text-white hover:text-white'
                      : 'text-text-regular bg-transparent hover:bg-white'
                  )}
                  onClick={() => setActiveRange(option.value)}
                >
                  {t(option.label)}
                </Button>
              ))}
            </div>
          </div>

          <div className='mt-4 grid gap-4 xl:grid-cols-2'>
            {TrendPanels.map((panel) => (
              <TrendPanel
                key={panel.id}
                panel={panel}
                data={mapDailyStatsToTrendPoints(
                  ((analyticsData as any) || {})[panel.key]
                )}
                source={analyticsData as any}
              />
            ))}
          </div>

          <div className='mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
            {UsageMetricCards.map((card) => {
              const Icon = card.icon
              const toneStyle = CARD_TONE_STYLES[card.tone]
              return (
                <article
                  key={card.id}
                  className={cn('rounded-lg p-4', toneStyle.container)}
                >
                  <div className='flex items-center gap-3'>
                    <span
                      className={cn(
                        'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
                        toneStyle.iconContainer
                      )}
                    >
                      <img className='h-[40px] w-[40px]' src={Icon} alt='' />
                    </span>
                    <div>
                      <p className='text-text-regular text-sm'>
                        {t(card.titleKey)}
                      </p>
                      <p className='text-text-primary mt-1 text-2xl font-semibold'>
                        {formatNumber(
                          ((analyticsData as any) ?? {})[card.key], { minimumFractionDigits: 0 }
                        )}
                      </p>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      </div>

      <ChangePasswordDialog
        open={passwordDialogOpen}
        onOpenChange={handleDialogOpenChange}
        onSubmit={() => {
          handleDialogOpenChange(false)
        }}
      />

      <FavoriteDialog
        open={favoriteDialogOpen}
        onOpenChange={handleFavoriteDialogOpenChange}
      />

      <UsageRecordsDialog
        open={usageDialogOpen}
        entry={usageDialogEntry}
        onOpenChange={handleUsageDialogOpenChange}
      />
    </>
  )
}
