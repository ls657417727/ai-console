import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getImageUrlById } from '@/lib/utils'
import { useSignInInteraction } from '@/features/auth/sign-in/sign-in-interaction-context'
import loginPng from '@/assets/imgs/login.png'

type AuthLayoutProps = {
  children: React.ReactNode
}

const LOGIN_LOGO_MESSAGE_TYPE = 'onLoginLogo'
const LOGIN_LOGO_UPDATE_ACTION = 'updatePreview'

type LoginLogoMessage = {
  action?: unknown
  fileId?: unknown
  type?: unknown
  url?: unknown
}

function PortalMark({ logoUrl }: { logoUrl?: string }) {
  const src = logoUrl || loginPng
  return (
    <div className='mb-4 flex justify-center'>
      <img
        alt=''
        className='h-12 w-auto max-w-[180px] object-contain'
        src={src}
      />
    </div>
  )
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const { t } = useTranslation()
  const { isPreview } = useSignInInteraction()
  const [logoUrl, setLogoUrl] = useState('')
  const requestIdRef = useRef(0)

  useEffect(() => {
    if (!isPreview) return

    const handleMessage = (event: MessageEvent<LoginLogoMessage>) => {
      const payload = event.data
      if (!payload || typeof payload !== 'object') return
      if (payload.type !== LOGIN_LOGO_MESSAGE_TYPE) return
      if (payload.action !== LOGIN_LOGO_UPDATE_ACTION) return

      if (typeof payload.fileId === 'string' && payload.fileId.trim()) {
        const requestId = ++requestIdRef.current
        void getImageUrlById(payload.fileId.trim()).then((resolvedUrl) => {
          if (requestId !== requestIdRef.current || !resolvedUrl) return
          setLogoUrl(resolvedUrl)
        })
        return
      }

      if (typeof payload.url === 'string' && payload.url.trim()) {
        setLogoUrl(payload.url)
      }
    }

    window.addEventListener('message', handleMessage)
    return () => window.removeEventListener('message', handleMessage)
  }, [isPreview])

  return (
    <div className='relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#eef4ff_0%,#f8fafc_38%,#ffffff_100%)]'>
      <div className='relative flex min-h-screen flex-col px-4 pt-[max(24px,env(safe-area-inset-top))] '>
        <div className='flex flex-1 items-center justify-center'>
          <div className='w-full max-w-sm'>
            <PortalMark logoUrl={logoUrl} />
            {children}
          </div>
        </div>

        <div className='pb-[max(8px,env(safe-area-inset-bottom))] text-center text-xs text-slate-400'>
          <span>{t('page.login.copyright')}</span>
        </div>
      </div>
    </div>
  )
}
