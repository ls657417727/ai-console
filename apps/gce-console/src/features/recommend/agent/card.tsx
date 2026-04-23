import { useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@gce/ui'
import { HoverRevealContainer } from '@/components/common/hover-reveal-container'
import { useFilePreview } from '@/hooks/use-file-preview'
import { type AgentSquareResponse } from '@/servers'
import flowIcon from "@/assets/imgs/flow-icon.png"
import assIcon from '@/assets/imgs/ass-icon.png'
import defaultAvatar from '@/assets/imgs/default-avatar.png'
import copyIcon from '@/assets/imgs/copy-icon.png'
import starIcon from '@/assets/imgs/star-icon.png'
import hotIcon from '@/assets/imgs/hot-icon.png'
import starFillIcon from '@/assets/imgs/star-fill-icon.png'

const FLOW_TYPE_KEY_MAP: Record<number, string> = {
  1: 'buildPage.flowType.skill',
  2: 'buildPage.flowType.workflow',
  3: 'buildPage.flowType.assistant',
}

const DEFAULT_TAG_STYLE = { color: '#22262B' }

const FLOW_TYPE_STYLE_MAP: Record<number, { color: string, icon: string }> = {
  1: { color: '#316DF2', icon: flowIcon },
  2: { color: '#316DF2', icon: flowIcon },
  3: { color: '#5252FF', icon: assIcon },
}

type AgentSquareCardProps = {
  data: AgentSquareResponse
  onDetail: () => void
  onCopy: () => void
  onCollect: () => void
}

export default function AgentSquareCard({
  data,
  onDetail,
  onCopy,
  onCollect,
}: AgentSquareCardProps) {
  const { t } = useTranslation('flow')
  const logo = data.logo
  const { previewUrl: logoUrl, load: loadLogoPreview } = useFilePreview({
    onLoadError: (err) => {
      console.error('Failed to load agent logo', err)
    },
  })

  useEffect(() => {
    const logoSource = logo ? String(logo) : ''
    void loadLogoPreview(logoSource)
  }, [loadLogoPreview, logo])

  const flowTypeLabel = t(FLOW_TYPE_KEY_MAP[data.flowType] || 'buildPage.flowType.unknown')
  const flowTypeConfig = FLOW_TYPE_STYLE_MAP[data.flowType]
  const flowTypeStyle = flowTypeConfig ?? DEFAULT_TAG_STYLE
  const flowTypeIcon = flowTypeConfig?.icon ?? flowIcon
  const version = data.version || '-'
  const copyCount = data.copyCount ?? 0
  const usageCount = data.usageCount ?? 0
  const collectCount = data.collectCount ?? 0
  const creator = data.creatorId || '-'
  const isCollected = Boolean(data.isCollected)
  const getAvatarFallback = useCallback((name?: string): string => {
    const base = name?.trim()
    if (!base) return 'U'
    const parts = base.split(/\s+/)
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
    const word = parts[0]
    if (/[\u4e00-\u9fa5]/.test(word)) return word.slice(0, 1)
    return (word.slice(0, 1) || 'U').toUpperCase()
  }, [])
  return (
    <div
      className='group relative flex h-[206px] w-full cursor-pointer rounded-[8px] bg-[#E1E3EF] p-px transition-shadow duration-300 ease-in-out hover:shadow-[0_8px_24px_rgba(31,52,120,0.08)] overflow-hidden'
      onClick={onDetail}
    >
      <div className='pointer-events-none absolute inset-0 rounded-[8px] bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] opacity-0 transition-opacity duration-300 ease-in-out group-hover:opacity-100' />
      <div className='relative z-10 flex h-full w-full flex-col justify-between rounded-[7px] bg-white p-[18px]'>
        <div className='flex flex-col gap-3'>
          <div className='flex h-[50px] items-start justify-between gap-3'>
            <div className='flex min-w-0 h-full flex-1 items-start gap-3'>
              <div
                className='relative size-[50px] shrink-0 overflow-hidden rounded-[8px]'
              >
                <img className='absolute inset-0 size-full object-cover' src={logoUrl || defaultAvatar} alt='' />
              </div>
              <div className='flex min-w-0 h-full flex-1 flex-col justify-between'>
                <h1 className='truncate text-[16px] font-medium leading-[22px] text-text-primary'>
                  {data.name || '-'}
                </h1>
                <div className='h-5 flex items-center gap-1 text-[14px] text-text-regular'>
                  <div className='size-3 rounded-full bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] text-[8px] text-white flex items-center justify-center'>{getAvatarFallback(creator)}</div>
                  <span className='relative bottom-[2px]'>{creator}</span>
                </div>
              </div>
            </div>
            <button
              type='button'
              className='inline-flex size-6 items-center justify-center rounded-[4px] text-[#A5AAB4] transition-colors hover:bg-[#F5F6FB]'
              onClick={(e) => {
                e.stopPropagation()
                onCollect()
              }}
            >
              <img className='size-4' src={isCollected ? starFillIcon : starIcon} />
            </button>
          </div>

          <div className='flex flex-col gap-2'>
            <div className='flex items-center gap-2'>
              <div className='rounded-sm px-2 h-[23px] text-[12px] leading-none flex items-center bg-layout gap-1' style={flowTypeStyle}>
                <img src={flowTypeIcon} className='w-3 h-auto' alt="" />
                <span>{flowTypeLabel}</span>
              </div>
              {version !== '-' && (
                <div className='rounded-sm bg-[rgba(182,188,199,0.2)] px-2 h-[23px] text-[12px] leading-none text-text-primary flex items-center'>
                  {`${version}`}
                </div>
              )}
            </div>
            <p className='line-clamp-2 text-[13px] leading-[20px] text-text-regular'>
              {data.description || '-'}
            </p>
          </div>
        </div>

        <div className='flex items-center justify-between text-[12px] text-[#9399A1] opacity-100 transition-all duration-100 ease-in-out delay-300 group-hover:opacity-0 group-focus-within:opacity-0 px-[2px]'>
          <div className='flex items-center gap-4'>
            <div className='flex items-center gap-1'>
              <img src={copyIcon} className='size-4'></img>
              <span>{copyCount}</span>
            </div>
            <div className='flex items-center gap-1'>
              <img src={starIcon} className='size-4'></img>
              <span>{collectCount}</span>
            </div>
            <div className='flex items-center gap-1'>
              <img src={hotIcon} className='size-4'></img>
              <span>{usageCount}</span>
            </div>
          </div>
        </div>

        <HoverRevealContainer className='absolute inset-x-5 bottom-5'>
          <div className='flex w-full gap-2'>
            {data.allowCopy && (
              <Button
                className='flex-1 border-[#F1F2F9] bg-[#F1F2F9] text-text-primary font-medium'
                variant='outline'
                onClick={(e) => {
                  e.stopPropagation()
                  onCopy()
                }}
              >
                {t('buildPage.freeCopy')}
              </Button>
            )}
            <Button
              className={`${data.allowCopy ? 'flex-1' : 'w-full'} text-primary-foreground font-medium hover:opacity-90 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]`}
              onClick={(e) => {
                e.stopPropagation()
                onDetail()
              }}
            >
              {t('buildPage.experienceNow')}
            </Button>
          </div>
        </HoverRevealContainer>
      </div>
    </div>
  )
}
