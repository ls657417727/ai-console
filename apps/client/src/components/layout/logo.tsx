import logo from '@/assets/imgs/logo.png'
import { useEffect, useRef, useState } from 'react'
import { useIsMobile } from '@/hooks/use-mobile'
import { cn, getImageUrlById } from '@/lib/utils'
import { setWorkspaceActiveConversationId } from '@/features/workspace/shared'
import { useAuth } from '@/context/auth-provider'
import { useSidebar } from '@gce/ui'
import { useNavigate } from '@tanstack/react-router'
export default function Logo() {
  const isMobile = useIsMobile()
  const navigate = useNavigate()
  const { state } = useSidebar()
  const { aiPortalConfig } = useAuth()
  const [logoUrl, setLogoUrl] = useState('')
  const logoLoadRequestIdRef = useRef(0)
  const isCollapsed = !isMobile && state === 'collapsed'
  const transitionClass = "transition-[width] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]";
  const handleLogo = () => {
    const iconId = aiPortalConfig?.menuTopIcon?.trim()
    if (!iconId) {
      return setLogoUrl('')
    }
    const requestId = ++logoLoadRequestIdRef.current
    void getImageUrlById(iconId).then((resolvedUrl) => {
      if (requestId !== logoLoadRequestIdRef.current) return
      setLogoUrl(resolvedUrl || logo)
    })
  }
  useEffect(() => {
    handleLogo()
  }, [aiPortalConfig?.menuTopIcon])

  const handleLogoClick = () => {
    setWorkspaceActiveConversationId(null, 'sidebar', 'new', true)
    void navigate({ to: '/workspace', search: {} })
  }
  return <div
    className={cn(
      isMobile
        ? 'w-40'
        : isCollapsed
          ? 'w-(--sidebar-width-icon)'
          : 'w-(--sidebar-width)',
      'flex items-center justify-center transition-[width] duration-200 box-border',
      transitionClass,
      'will-change-[width] mt-6', // 提前告知浏览器宽度会变
      'transform-gpu',        // 强制开启 GPU 合成层
      '[backface-visibility:hidden]' // 减少闪烁
    )}
  >
    <button
      type='button'
      aria-label='Go to workspace and create new conversation'
      className='cursor-pointer'
      onClick={handleLogoClick}
    >
      <img
        className={cn(
          'h-9 transition-all duration-200 ease-in-out',
          isCollapsed && 'h-3'
        )}
        src={logoUrl}
        alt=''
      />
    </button>
  </div>
}
