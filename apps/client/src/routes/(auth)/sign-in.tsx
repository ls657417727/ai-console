import { z } from 'zod'
import { createFileRoute, isRedirect, redirect } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { sysMenuCurrentUserPost, sysUserCurrentUserGet } from '@/servers'
import { getSafeRedirectTarget } from '@/lib/redirect'

const SignInRoute = lazyRouteComponent(() =>
  import('@/features/auth/sign-in').then((mod) => ({ default: mod.SignIn }))
)

const searchSchema = z.object({
  redirect: z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (
        value &&
        value.startsWith('/') &&
        !value.startsWith('//') &&
        !/^https?:/i.test(value)
      ) {
        return value
      }
      return undefined
    }),
  casLoginKey: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value ? value : undefined)),
})

export const Route = createFileRoute('/(auth)/sign-in')({
  beforeLoad: async ({ context, search }) => {
    const { auth, queryClient } = context
    const casToken = search.casLoginKey

    if (casToken) {
      auth.setToken(casToken)
    }

    const targetPath = getSafeRedirectTarget(search.redirect, {
      allowedPaths: auth.allowedPaths,
      fallback: '/',
    })
    // 记录此次登录要跳转的地址，方便后续路由守卫判断
    if (typeof window !== 'undefined') {
      if (search.redirect) {
        window.sessionStorage.setItem('lastSignInRedirect', targetPath)
      } else {
        window.sessionStorage.removeItem('lastSignInRedirect')
      }
    }
    // 没有 Token 直接放行登录
    const effectiveToken = casToken || auth.token
    if (!effectiveToken) return
    // 已经登录且数据已获取，直接踢走
    if (auth.isAuthenticated()) {
      throw redirect({ to: targetPath })
    }
    // 有 Token 但数据还没加载（如：F5刷新页面）
    // 此时 isAuthenticated() 为 false，但不能直接留在登录页
    try {
      // 如果 AuthProvider 已经发起了请求，会直接等待那个请求的结果，不会重复发请求
      const userInfo = await queryClient.ensureQueryData({
        queryKey: ['userInfo'],
        queryFn: () => sysUserCurrentUserGet(),
        staleTime: 1000 * 60 * 5,
      })
      // Token 有效，数据获取成功
      if (userInfo?.data) {
        await queryClient.ensureQueryData({
          queryKey: ['userMenus'],
          queryFn: () => sysMenuCurrentUserPost(),
        })
        throw redirect({ to: targetPath })
      }

      if (casToken) {
        auth.setToken('')
      }
    } catch (error) {
      if (isRedirect(error)) throw error // 如果是跳转信号，重新抛出，让 Router 处理跳转
      if (casToken) {
        auth.setToken('')
      }
      console.log('Token invalid, staying on login page', error)
    }
  },
  component: SignInRoute,
  validateSearch: searchSchema,
})
