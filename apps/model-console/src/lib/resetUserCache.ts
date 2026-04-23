import { queryClient } from '@/router'
import { clearToken } from '@/lib/token'
import { clearDictCache } from '@/hooks/use-dict'

export default async function resetUserCache() {
  clearToken()
  clearDictCache()

  // 清除 React 状态
  // 2. 取消正在进行的查询，防止竞争条件
  await queryClient.cancelQueries({ queryKey: ['userInfo'] })
  await queryClient.cancelQueries({ queryKey: ['userMenus'] })
  await queryClient.cancelQueries({ queryKey: ['teamSpaceList'] })
  await queryClient.cancelQueries({ queryKey: ['currentSpaceMenu'] })

  // 3. 清除缓存数据
  queryClient.setQueryData(['userInfo'], undefined)
  queryClient.setQueryData(['userMenus'], undefined)
  queryClient.setQueryData(['teamSpaceList'], undefined)

  // 4. 移除查询（由于 AuthProvider 还在挂载，removeQueries 可能会触发重连
  queryClient.removeQueries({ queryKey: ['userInfo'] })
  queryClient.removeQueries({ queryKey: ['userMenus'] })
  queryClient.removeQueries({ queryKey: ['teamSpaceList'] })
  queryClient.removeQueries({ queryKey: ['currentSpaceMenu'] })
}
