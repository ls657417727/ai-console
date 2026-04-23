import { type QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet } from '@tanstack/react-router'

import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import type { AuthProviderState } from '@/context/auth-provider'
import { NavigationProgress } from '@/components/common/navigation-progress'
import { GeneralError } from '@/features/errors/general-error'
import { NotFoundError } from '@/features/errors/not-found-error'
import { ConfirmGlobalProvider } from '@/hooks/use-confirm'

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
  auth: AuthProviderState
}>()({
  component: () => {
    return (
      <>
        <NavigationProgress />
        <Outlet />
        <ConfirmGlobalProvider />
        {import.meta.env.MODE === 'development' && (
          <>
            <ReactQueryDevtools buttonPosition='bottom-right' />
            <TanStackRouterDevtools position='bottom-right' />
          </>
        )}
      </>
    )
  },
  notFoundComponent: NotFoundError,
  errorComponent: GeneralError,
})
