import { z } from 'zod'
import { createFileRoute, redirect, isRedirect } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'
import { sysUserCurrentUserGet } from '@/servers'
import { getSafeRedirectTarget } from '@/lib/redirect'

const SignInRoute = lazyRouteComponent(() =>
  import('@/features/auth/sign-in-preview').then((mod) => ({ default: mod.default }))
)


export const Route = createFileRoute('/(auth)/sign-in-preview/')({

  component: SignInRoute,
})
