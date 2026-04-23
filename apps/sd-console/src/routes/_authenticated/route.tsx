import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthenticatedLayout } from '@/components/layout/authenticated-layout'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: ({ context, location }) => {
    if (!context.auth.isAuthenticated()) {
      const redirectUrl = `${location.href}`
      throw redirect({
        to: '/sign-in',
        search: { redirect: redirectUrl },
      })
    }
    // 路由权限控制
    // if (!context.auth.buttonPermissions.hasOwnProperty([location.pathname])) {
    //   throw redirect({
    //     to: '/401',
    //   })
    // }
  },
  component: AuthenticatedLayout,
})
