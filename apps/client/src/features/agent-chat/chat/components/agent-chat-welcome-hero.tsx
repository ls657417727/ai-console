import { useEffect, useMemo, useState } from 'react'
import defaultImg from '@/assets/imgs/default.png'
import vectorPng from '@/assets/imgs/smart-head.png'
import { cn, getImageUrlById } from '@/lib/utils'
import SvgIcon from '@/components/common/svg-icon'
import Tag from '@gce/ui/custom/tag'
import { flow } from 'lodash-es'

type AgentChatWelcomeHeroProps = {
  title: string
  description?: string
  guideWord?: string
  logo?: string | null
  type: number
}

export default function AgentChatWelcomeHero({
  title,
  description,
  guideWord,
  logo,
  type,
}: AgentChatWelcomeHeroProps) {
  const [logoUrl, setLogoUrl] = useState('')

  const heroTitle = useMemo(() => {
    return title
  }, [title])

  const heroDescription = description?.trim() || ''
  const badgeLabel = type === 2 ? '工作流' : ''
  const badgeIcon = type === 2 ? 'flow' : 'assistant'
  const fallbackLogo = type === 2 ? defaultImg : vectorPng
  const showGreetingPrefix = !/^hi\b/i.test(heroTitle)

  useEffect(() => {
    if (!logo) {
      setLogoUrl('')
      return
    }

    if (
      /^(https?:)?\/\//.test(logo) ||
      logo.startsWith('blob:') ||
      logo.startsWith('data:')
    ) {
      setLogoUrl(logo)
      return
    }

    let canceled = false
    void getImageUrlById(logo).then((resolvedUrl) => {
      if (canceled) return
      setLogoUrl(resolvedUrl || '')
    })

    return () => {
      canceled = true
    }
  }, [logo])
  /*
   {type === 2 ? (<Tag type='primary'>
          {badgeLabel}
        </Tag>) : null}
  */
return (
  <div className='relative flex flex-col items-center text-center'>
    <div className='pointer-events-none absolute top-[-48px] h-56 w-56 rounded-full bg-[radial-gradient(circle,_rgba(105,106,247,0.18)_0%,_rgba(105,106,247,0.08)_35%,_rgba(105,106,247,0)_72%)] blur-3xl' />
    <div className='relative mb-6 flex size-[80px] items-center justify-center overflow-hidden rounded-lg'>
      <img
        src={logoUrl || fallbackLogo}
        alt=''
        className='h-full w-full rounded-[22px] object-cover'
      />
    </div>
    <div className='relative text-center text-[20px] font-[500]'>
      <div className='line-clamp-2'>{heroTitle}</div>
    </div>

    {guideWord ? (
      <p
        className={cn(
          'text-text-regular relative mt-3 max-w-[560px] text-sm line-clamp-2 sm:text-base',
          type === 2 && 'max-w-[620px]'
        )}
      >
        {guideWord}
      </p>
    ) : null}
  </div>
)
}
