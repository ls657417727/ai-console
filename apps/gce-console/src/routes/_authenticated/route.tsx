import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'
import { getSafeRedirectTarget } from '@/lib/redirect'
import { isAllowedPath, normalizePath } from '@/lib/path-match'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ context, location }) => {
    const { auth } = context
    if (auth.isLoading) return
    if (!auth.isAuthenticated()) {
      const redirectUrl = getSafeRedirectTarget(location.href, {
        fallback: '/',
      })
      throw redirect({
        to: '/sign-in',
        search: { redirect: redirectUrl },
      })
    }

    const normalizedPath = normalizePath(location.pathname)
    const allowedPaths = auth.allowedPaths || []
    const menuPath = auth.menuPath
    const signInRedirect = typeof window !== 'undefined'
      ? window.sessionStorage.getItem('lastSignInRedirect')
      : null
    const normalizedSignInRedirect = signInRedirect
      ? normalizePath(signInRedirect)
      : null
    const clearSignInRedirect = () => {
      if (typeof window !== 'undefined') {
        window.sessionStorage.removeItem('lastSignInRedirect')
      }
    }

    if (normalizedPath === '/') {
      const fallback = menuPath[0]
      if (fallback) {
        clearSignInRedirect()
        throw redirect({ to: fallback })
      } else {
        clearSignInRedirect()
        throw redirect({
          to: '/401',
        })
      }
    }

    if (isAllowedPath(normalizedPath, allowedPaths)) {
      clearSignInRedirect()
      return
    }

    const isFromSignInRedirect =
      normalizedSignInRedirect && normalizedSignInRedirect === normalizedPath

    // 登录重定向到无权限页面，跳转到首个有权限页
    if (isFromSignInRedirect && menuPath.length) {
      clearSignInRedirect()
      throw redirect({ to: menuPath[0] })
    }

    clearSignInRedirect()
    throw redirect({
      to: '/401',
    })
  },
  component: AuthenticatedLayout,
})
