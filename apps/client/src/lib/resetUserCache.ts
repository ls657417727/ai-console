import { queryClient } from '@/router'
import { clearToken } from '@/lib/token'

export default async function resetUserCache() {
  clearToken()
  await queryClient.cancelQueries({ queryKey: ['userInfo'] })
  await queryClient.cancelQueries({ queryKey: ['userMenus'] })
  await queryClient.cancelQueries({ queryKey: ['teamSpaceList'] })
  await queryClient.cancelQueries({ queryKey: ['currentSpaceMenu'] })
  await queryClient.cancelQueries({ queryKey: ['aiPortalConfig'] })

  queryClient.setQueryData(['userInfo'], undefined)
  queryClient.setQueryData(['userMenus'], undefined)
  queryClient.setQueryData(['teamSpaceList'], undefined)
  queryClient.setQueryData(['aiPortalConfig'], undefined)

  queryClient.removeQueries({ queryKey: ['userInfo'] })
  queryClient.removeQueries({ queryKey: ['userMenus'] })
  queryClient.removeQueries({ queryKey: ['teamSpaceList'] })
  queryClient.removeQueries({ queryKey: ['currentSpaceMenu'] })
  queryClient.removeQueries({ queryKey: ['aiPortalConfig'] })
}
