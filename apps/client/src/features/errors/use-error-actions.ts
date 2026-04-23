import { useCallback, useRef } from 'react'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useAuth } from '@/context/auth-provider'
import { getSafeRedirectTarget } from '@/lib/redirect'

const ERROR_PATHS = ['/401', '/403', '/404', '/500']

export function useErrorActions() {
  const navigate = useNavigate()
  const { history } = useRouter()
  const auth = useAuth()
  const isLoggingOutRef = useRef(false)

  const clearLastRedirect = () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem('lastSignInRedirect')
    }
  }

  const logoutAndGoLogin = useCallback(async () => {
    if (isLoggingOutRef.current) return
    isLoggingOutRef.current = true
    clearLastRedirect()
    await auth.logout()
    navigate({ to: '/sign-in', replace: true })
  }, [auth, navigate])

  const goHome = useCallback(async () => {
    const firstMenu = auth.menuPath?.[0]
    if (!firstMenu) {
      return logoutAndGoLogin()
    }

    const target = getSafeRedirectTarget(firstMenu, {
      allowedPaths: auth.allowedPaths,
      fallback: '/',
    })
    navigate({ to: target, replace: true })
  }, [auth.allowedPaths, auth.menuPath, logoutAndGoLogin, navigate])

  const goBack = useCallback(async () => {
    if (!auth.menuPath?.length) {
      return logoutAndGoLogin()
    }

    history.go(-1)

    // 如果回退仍停留在错误页，兜底跳转
    setTimeout(() => {
      if (typeof window === 'undefined') return
      const currentPath = window.location.pathname.replace(/\/+$/, '') || '/'
      if (ERROR_PATHS.includes(currentPath)) {
        void goHome()
      }
    }, 50)
  }, [auth.menuPath?.length, goHome, history, logoutAndGoLogin])

  return { goBack, goHome }
}
