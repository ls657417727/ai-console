import { queryClient } from '@/query-client'
import { sysMenuCurrentUserPost, sysUserCurrentUserGet } from '@/servers'

export const AUTH_QUERY_STALE_TIME = 1000 * 60 * 5

export const getUserInfoQueryOptions = () => ({
  queryFn: async () => {
    const response = await sysUserCurrentUserGet()
    if (response.error) throw response.error
    return response
  },
  queryKey: ['userInfo'],
  retry: false,
  staleTime: AUTH_QUERY_STALE_TIME,
})

export const getUserMenusQueryOptions = () => ({
  queryFn: async () => {
    const response = await sysMenuCurrentUserPost()
    if (response.error) throw response.error
    return response
  },
  queryKey: ['userMenus'],
  retry: false,
  staleTime: AUTH_QUERY_STALE_TIME,
})

type EnsureAuthenticatedSessionOptions = {
  includeMenus?: boolean
}

export async function ensureAuthenticatedSession(
  options: EnsureAuthenticatedSessionOptions = {}
) {
  const { includeMenus = false } = options
  const userInfo = await queryClient.fetchQuery(getUserInfoQueryOptions())

  if (!userInfo?.data) {
    throw new Error('Missing user info')
  }

  if (includeMenus) {
    void queryClient.fetchQuery(getUserMenusQueryOptions()).catch(() => undefined)
  }

  return userInfo
}
