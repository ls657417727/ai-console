import { queryClient } from '@/query-client'
import { clearToken } from '@/lib/token'

const AUTH_QUERY_KEYS = [
  ['userInfo'],
  ['userMenus'],
  ['aiPortalConfig'],
] as const

export default async function resetUserCache() {
  clearToken()

  await Promise.all(
    AUTH_QUERY_KEYS.map((queryKey) => queryClient.cancelQueries({ queryKey }))
  )

  AUTH_QUERY_KEYS.forEach((queryKey) => {
    queryClient.setQueryData(queryKey, undefined)
    queryClient.removeQueries({ queryKey })
  })
}
