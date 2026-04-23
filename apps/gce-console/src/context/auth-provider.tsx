import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  type SysMenuTreeVO,
  type SysMenuTreeAppVO,
  type SysUserDetailVO,
  sysUserCurrentUserGet,
  sysMenuCurrentUserPost,
  authSysUserLoginOutGet,
  spaceSpaceGetCurrentSpaceMenuGet,
  type SpacePageResponseDetail,
  type SpaceSpaceGetCurrentSpaceMenuGetResult,
} from "@/servers";
import { arrayToTree, getMenuMeta } from '@/lib/utils'
import appConfig from '@/config/app';
import resetUserCache from '@/lib/resetUserCache';
import { router } from '@/router';
import { useToast } from '@/hooks/use-toast';
import { ensureSpaceInCache, fetchInitialUserSpaces } from '@/lib/space-cache';
import { getToken as getStorageToken, setToken as setStorageToken } from '@/lib/token'
import { consumeSsoBridgeTokenOnBoot } from '@gce/sso-utils/sso-bridge'
import {
  abortAllInFlightRequests,
  REQUEST_ABORT_REASON_SPACE_SWITCH,
} from '@/servers/request/request'

export type AuthProviderState = {
  token: string | undefined
  setToken: (token: string) => void
  userInfo: SysUserDetailVO | undefined
  spaceList: SpacePageResponseDetail[]
  activeSpace: SpacePageResponseDetail | undefined
  changeActiveSpace: (id: number, toSpace?: boolean) => void
  appList: SysMenuTreeAppVO[]
  activeMenus: SysMenuTreeVO[]
  activeMenuTree: SysMenuTreeVO[]
  isAuthenticated: () => boolean
  logout: (out?: boolean) => Promise<void>
  isLoading: boolean // 全局加载状态
  resetAuthStatus: () => void
  allowedPaths: string[]
  menuPath: string[]
  spaceMenus: SysMenuTreeVO[]
  buttonPermissions: Record<string, string[]>
  canCreateTeamSpace: boolean
}

const AuthContext = createContext<AuthProviderState | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | undefined>(() => {
    consumeSsoBridgeTokenOnBoot({
      ataiDomain: window.serverConfig?.ATAI_DOMAIN,
      clientDomain: window.serverConfig?.CLIENT_DOMAIN,
      tokenKey: appConfig.localStorage.tokenKey,
    })
    return getStorageToken()
  })
  const { message } = useToast()

  const setToken = useCallback((newToken: string) => {
    setStorageToken(newToken)
    setTokenState(newToken)
    setIsLoggingOut(false)
  }, [])

  const queryClient = useQueryClient()
  // 标识是否正在登出
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  // 1. 获取用户信息
  const {
    data: userData,
    isLoading: isUserLoading,
  } = useQuery({
    queryKey: ['userInfo'],
    queryFn: async () => {
      const res = await sysUserCurrentUserGet()
      if (res.error) throw res.error
      return res
    },
    retry: false, // 失败不重试，直接判定为未登录
    enabled: !isLoggingOut && !!token,
  })

  // 2. 获取菜单信息 (依赖用户信息，或者并行获取)
  const {
    data: menusData,
    isError: isMenusError,
  } = useQuery({
    queryKey: ['userMenus'],
    queryFn: async () => {
      const res = await sysMenuCurrentUserPost()
      if (res.error) throw res.error
      return res
    },
    // 只有当获取到用户信息后才去获取菜单，避免无效请求
    enabled: !!userData?.data && !isLoggingOut,
  })
  // 3. 派生数据：计算 menusTree 和 permissions
  // 使用 useMemo 替代 useEffect + useState
  const appList = useMemo(() => {
    const appList = menusData?.data?.content
    // 默认空状态
    if (!appList || appList.length === 0) {
      return []
    }
    return appList
  }, [menusData])

  // 4. 判断当前是否已认证
  const userInfo = userData?.data
  const canCreateTeamSpace = useMemo(() => {
    if (!userInfo) return false
    if (userInfo.id === 'admin') return true
    const roleIds = userInfo.roleInfoList?.map(role => role.id) ?? []
    return roleIds.includes('platform-manager-id') || roleIds.includes('two-level-manager-id')
  }, [userInfo])

  const isAuthenticated = useCallback(() => {
    if (isLoggingOut) return false
    return !!userInfo?.id
  }, [userInfo, isLoggingOut])

  // 获取用户空间列表
  const { data: spaceListData, isLoading: isSpaceLoading } = useQuery({
    queryKey: ['teamSpaceList'],
    queryFn: fetchInitialUserSpaces,
    enabled: !isLoggingOut && !!token,
    staleTime: 0
  })

  const spaceList = useMemo(() => {
    const spaceList = spaceListData?.data?.content
    if (!spaceList) return []
    return spaceList
  }, [spaceListData])

  const [activeSpaceId, setActiveSpaceId] = useState<number | undefined>(() => {
    const saved = localStorage.getItem(appConfig.localStorage.activeSpaceIdKey);
    return saved ? Number(saved) : undefined;
  });

  const [isRestoringActiveSpace, setIsRestoringActiveSpace] = useState(() => !!token && activeSpaceId !== undefined)

  const activeSpace = useMemo(() => {
    if (!spaceList.length) return undefined

    if (activeSpaceId !== undefined) {
      const matched = spaceList.find((item) => item.id === activeSpaceId)
      if (matched) return matched
      if (isRestoringActiveSpace) return undefined
    }

    return spaceList.find(s => s.type === 1) ?? spaceList[0]
  }, [spaceList, activeSpaceId, isRestoringActiveSpace]);

  const currentSpaceId = activeSpace?.id

  const [pendingRedirectSpaceId, setPendingRedirectSpaceId] = useState<number | undefined>(undefined)
  const [shouldRedirectToFirstMenu, setShouldRedirectToFirstMenu] = useState(false)

  const { data: spaceMenuData = [], isLoading: isSpaceMenuLoading } = useQuery<SpaceSpaceGetCurrentSpaceMenuGetResult, Error, SysMenuTreeVO[]>({
    queryKey: ['currentSpaceMenu', currentSpaceId],
    queryFn: async () => {
      try {
        if (!currentSpaceId) {
          return { data: [], error: undefined } as SpaceSpaceGetCurrentSpaceMenuGetResult
        }
        const res = await spaceSpaceGetCurrentSpaceMenuGet({ space_id: currentSpaceId })
        if (res.error) {
          console.error('Failed to fetch current space menu', res.error)
          return { data: [], error: undefined } as SpaceSpaceGetCurrentSpaceMenuGetResult

        }
        return res
      } catch (error) {
        console.error('Exception while fetching current space menu', error)
        return { data: [], error: undefined } as SpaceSpaceGetCurrentSpaceMenuGetResult
      }
    },
    enabled: !!currentSpaceId && !isLoggingOut,
    retry: false,
    throwOnError: false,
    staleTime: 0,                // 每次都视为过期
    gcTime: 0,                   // 无观察者立即丢弃
    refetchOnMount: 'always',    // 即使有旧数据也强制拉取
    refetchOnWindowFocus: 'always',
    select: (res) => res?.data ?? [],
  })

  const applyActiveSpace = useCallback((id: number, toSpace?: boolean) => {
    setActiveSpaceId(id)
    localStorage.setItem(appConfig.localStorage.activeSpaceIdKey, String(id))

    const needRedirect = !!toSpace
    setShouldRedirectToFirstMenu(needRedirect)
    setPendingRedirectSpaceId(needRedirect ? id : undefined)
  }, [])

  const abortRequestsForSpaceSwitch = useCallback(() => {
    abortAllInFlightRequests(REQUEST_ABORT_REASON_SPACE_SWITCH)
    void queryClient.cancelQueries()
  }, [queryClient])

  const changeActiveSpace = useCallback((id: number, toSpace?: boolean) => {
    if (activeSpace?.id === id) return

    const hasSpace = spaceList.some(item => item.id === id)
    if (hasSpace) {
      abortRequestsForSpaceSwitch()
      applyActiveSpace(id, toSpace)
      return
    }

    void (async () => {
      const detail = await ensureSpaceInCache(id, queryClient)
      if (detail) {
        abortRequestsForSpaceSwitch()
        applyActiveSpace(id, toSpace)
        return
      }
      console.warn('Attempted to switch to a space not in user list', id)
      message({
        description: '您没有该空间的访问权限',
        variant: 'warning',
      })
    })()
  }, [activeSpace?.id, abortRequestsForSpaceSwitch, applyActiveSpace, message, queryClient, spaceList]);

  useEffect(() => {
    if (!token) {
      setIsRestoringActiveSpace(false)
      return
    }

    if (!activeSpaceId) {
      setIsRestoringActiveSpace(false)
      return
    }

    if (!spaceList.length) return

    const hasCurrent = spaceList.some((item) => item.id === activeSpaceId)
    if (hasCurrent) {
      setIsRestoringActiveSpace(false)
      return
    }

    let cancelled = false
    setIsRestoringActiveSpace(true)

    void (async () => {
      const detail = await ensureSpaceInCache(activeSpaceId, queryClient)
      if (cancelled) return
      if (!detail) {
        const fallbackId = spaceList.find((item) => item.type === 1)?.id ?? spaceList[0]?.id
        if (fallbackId) {
          applyActiveSpace(fallbackId)
        }
      }
      setIsRestoringActiveSpace(false)
    })()

    return () => {
      cancelled = true
    }
  }, [activeSpaceId, applyActiveSpace, queryClient, spaceList, token])

  useEffect(() => {
    if (isRestoringActiveSpace) return
    if (!spaceList.length) return
    const resolvedId = activeSpace?.id
    if (!resolvedId) return
    if (activeSpaceId !== resolvedId) {
      changeActiveSpace(resolvedId)
    }
  }, [activeSpace?.id, activeSpaceId, changeActiveSpace, isRestoringActiveSpace, spaceList.length])

  // 退出登录
  const logout = useCallback(async (out: boolean = true) => {
    setIsLoggingOut(true)
    try {
      if (out) {
        await authSysUserLoginOutGet();
      }
      console.log('Backend logout called');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      // 清除 React 状态
      setTokenState(undefined)
      // 2. 取消正在进行的查询，防止竞争条件
      resetUserCache()
    }
  }, [queryClient])

  const resetAuthStatus = useCallback(() => {
    setIsLoggingOut(false)
  }, [])

  // 6. 全局 Loading 状态
  // 只要有一个在加载，或者 user 已经加载完正在加载 menu，都算 loading
  const isLoading = isUserLoading || (!!userInfo && !menusData && !isMenusError) || (isSpaceMenuLoading || isSpaceLoading) || isRestoringActiveSpace
  console.log('auth-provider isLoading', isLoading)

  const baseMenus = useMemo(() => {
    return appList?.[0]?.menu ?? []
  }, [appList])

  const spaceMenus = useMemo(() => {
    // 如果是个人空间，去掉spaceType为2的菜单（如成员与设置和空间角色）
    return activeSpace?.type === 1 ? spaceMenuData.filter(item => getMenuMeta(item).spaceType !== 2) : spaceMenuData ?? []
  }, [currentSpaceId, spaceMenuData])

  const activeMenus = useMemo(() => {
    if (!spaceMenus.length) return baseMenus
    return [...baseMenus, ...spaceMenus]
  }, [baseMenus, spaceMenus])

  const { allowedPaths, buttonPermissions, activeMenuTree, menuPath } = useMemo(() => {
    const normalizedPaths: string[] = []
    const normalizedPathSet = new Set<string>()
    const menuPath: string[] = []

    const buttonPermissions: Record<string, string[]> = {}

    const normalizePath = (path?: string) => {
      if (!path) return ''
      const withLeading = path.startsWith('/') ? path : `/${path}`
      const withoutTrailing = withLeading.replace(/\/+$/, '')
      return withoutTrailing || '/'
    }

    const sortMenus = (menus: SysMenuTreeVO[]) =>
      [...menus].sort((a, b) => (a?.sort ?? 0) - (b?.sort ?? 0))
    // 将平铺的菜单转换为树形，后端未返回 children 需前端拼接
    const { rootNodes } = arrayToTree<SysMenuTreeVO>(activeMenus.map(item => ({ ...item, children: (!item.children || item.children.length < 1) ? undefined : item.children })), {
      idKey: 'id',
      parentIdKey: 'parentId',
      rootParentValue: 0,
    })

    const walk = (menus: SysMenuTreeVO[], parentPath?: string) => {
      menus?.forEach((item) => {
        const currentPath = normalizePath(item.linkUrl)
        const nextParent = item.type === 2 && currentPath ? currentPath : parentPath

        if (item.type === 2 && currentPath) {
          if (!normalizedPathSet.has(currentPath)) {
            normalizedPaths.push(currentPath)
            normalizedPathSet.add(currentPath)

            const { hideMenu } = getMenuMeta(item)
            if (!hideMenu) {
              menuPath.push(currentPath)
            }
          }
          buttonPermissions[currentPath] = buttonPermissions[currentPath] || []
        }

        if (item.type === 3 && parentPath && item.code) {
          const list = buttonPermissions[parentPath] || []
          if (!list.includes(item.code)) {
            buttonPermissions[parentPath] = [...list, item.code]
          }
        }

        if (item.children?.length) {
          walk(sortMenus(item.children), nextParent)
        }
      })
    }

    const buildMenuTree = (menus: SysMenuTreeVO[]): SysMenuTreeVO[] => {
      return sortMenus(menus)
        .filter((item) => item?.type !== 3)
        .map((item) => ({
          ...item,
          children: item.children?.length ? buildMenuTree(item.children) : [],
        }))
    }
    const hidenMenuDir = ['ai-client-pc','ai-client-h5']
    const getMenuDir = rootNodes.filter(item => !hidenMenuDir.includes(item.code || ''))
    console.log('rootNodes', rootNodes)
    console.log('getMenuDir', getMenuDir)
    walk(sortMenus(getMenuDir))
    const tree = buildMenuTree(getMenuDir)
    console.log('buttonPermissions', buttonPermissions)
    return {
      allowedPaths: normalizedPaths,
      buttonPermissions,
      activeMenuTree: tree,
      menuPath
    }
  }, [activeMenus])

  useEffect(() => {
    if (!shouldRedirectToFirstMenu) return
    if (!pendingRedirectSpaceId) return
    if (pendingRedirectSpaceId !== activeSpace?.id) return
    if (isLoading) return

    const targetPath = menuPath[0]
    if (targetPath) {
      router.navigate({ to: targetPath, replace: true })
    }

    setShouldRedirectToFirstMenu(false)
    setPendingRedirectSpaceId(undefined)
  }, [activeSpace?.id, isLoading, menuPath, pendingRedirectSpaceId, router, shouldRedirectToFirstMenu])

  const memoedValue = useMemo(
    () => ({
      userInfo,
      appList,
      isAuthenticated,
      logout,
      isLoading,
      resetAuthStatus,
      activeMenus,
      allowedPaths,
      buttonPermissions,
      token,
      setToken,
      activeMenuTree,
      spaceList,
      activeSpace,
      changeActiveSpace,
      menuPath,
      spaceMenus,
      canCreateTeamSpace,
    }),
    [
      userInfo,
      appList,
      isAuthenticated,
      logout,
      isLoading,
      resetAuthStatus,
      activeMenus,
      allowedPaths,
      buttonPermissions,
      token,
      setToken,
      activeMenuTree,
      spaceList,
      activeSpace,
      changeActiveSpace,
      menuPath,
      spaceMenus,
      canCreateTeamSpace
    ]
  )

  return (
    <AuthContext.Provider value={memoedValue}>{children}</AuthContext.Provider>
  )
}

export const useAuth = (): AuthProviderState => {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within a AuthProvider')
  return context
}
