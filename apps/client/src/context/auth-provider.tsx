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
  // type AIPortalConfig,
  sysUserCurrentUserGet,
  sysMenuCurrentUserPost,
  authSysUserLoginOutGet,
  configGetAiPortalGet,
  spaceSpaceGetPersonSpaceGet,
  spaceSpaceGetGroupSpacesUserGet,
  spaceSpaceGetCurrentSpaceMenuGet,
  // type SpacePageResponseDetail,
  type SpaceSpaceGetCurrentSpaceMenuGetResult,
  configGetAiPortalPcGet,
} from "@/servers";
import { arrayToTree, getMenuMeta } from '@/lib/utils'
import appConfig from '@/config/app';
import resetUserCache from '@/lib/resetUserCache';
import { router } from '@/router';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from 'react-i18next';
import { getToken, setToken as setStorageToken } from '@/lib/token'
import { consumeSsoBridgeTokenOnBoot } from '@gce/sso-utils/sso-bridge'
import type { AIPortalPCConfig, SpacePageResponseDetail } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas';

export type AuthProviderState = {
  token: string | undefined
  setToken: (token: string) => void
  userInfo: SysUserDetailVO | undefined
  appList: SysMenuTreeAppVO[]
  activeMenus: SysMenuTreeVO[]
  activeMenuTree: SysMenuTreeVO[]
  isAuthenticated: () => boolean
  logout: (out?: boolean) => Promise<void>
  isLoading: boolean // 全局加载状态
  resetAuthStatus: () => void
  allowedPaths: string[]
  menuPath: string[]
  buttonPermissions: Record<string, string[]>
  canCreateTeamSpace: boolean
  aiPortalConfig: AIPortalPCConfig | undefined
  refetchAiPortalConfig: () => Promise<AIPortalPCConfig | undefined>
  ownSpace: SpacePageResponseDetail | undefined
}

const AuthContext = createContext<AuthProviderState | null>(null)
const PORTAL_HOME_CONFIG_MESSAGE_TYPE = 'onPortalHomeConfig'
const PORTAL_HOME_CONFIG_MESSAGE_ACTION = 'updatePreview'

type PortalHomeConfigMessage = {
  type?: unknown
  action?: unknown
  data?: unknown
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setTokenState] = useState<string | undefined>(() => {
    consumeSsoBridgeTokenOnBoot({
      ataiDomain: window.serverConfig?.ATAI_DOMAIN,
      clientDomain: window.serverConfig?.CLIENT_DOMAIN,
      tokenKey: appConfig.localStorage.tokenKey,
    })
    return getToken()
  })
  const { message } = useToast()
  const { t } = useTranslation()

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

  const {
    data: aiPortalConfigData,
    refetch: refetchAiPortalConfigQuery,
  } = useQuery({
    queryKey: ['aiPortalConfig'],
    queryFn: async () => {
      const isInIframe = window.self !== window.top//是否 iframe
      // 如果是预览则不调用接口，通过postMessage监听消息
      if (isInIframe) return {
        data: undefined
      }
      const res = await configGetAiPortalPcGet()

      if (res.error) throw res.error
      return res
    },
    enabled: !isLoggingOut && !!token,
  })

  const {
    data: ownSpaceData,
    isError: isOwnSpaceError,
  } = useQuery({
    queryKey: ['ownSpace'],
    queryFn: async () => {
      const res = await spaceSpaceGetPersonSpaceGet()
      if (res.error) throw res.error
      return res
    },
    enabled: !!userData?.data && !isLoggingOut,
  })

  const [previewAiPortalConfig, setPreviewAiPortalConfig] = useState<AIPortalPCConfig | undefined>(undefined)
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


  const [activeSpaceId, setActiveSpaceId] = useState<number | undefined>(() => {
    const saved = localStorage.getItem(appConfig.localStorage.activeSpaceIdKey);
    return saved ? Number(saved) : undefined;
  });

  const [pendingRedirectSpaceId, setPendingRedirectSpaceId] = useState<number | undefined>(undefined)
  const [shouldRedirectToFirstMenu, setShouldRedirectToFirstMenu] = useState(false)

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
  const isLoading =
    isUserLoading ||
    (!!userInfo && !menusData && !isMenusError) ||
    (!!userInfo && !ownSpaceData && !isOwnSpaceError)
  console.log('auth-provider isLoading', isLoading)

  useEffect(() => {
    const handlePortalHomeConfigMessage = (
      event: MessageEvent<PortalHomeConfigMessage>
    ) => {
      const payload = event.data

      if (!payload || typeof payload !== 'object') return
      if (payload.type !== PORTAL_HOME_CONFIG_MESSAGE_TYPE) return
      if (payload.action !== PORTAL_HOME_CONFIG_MESSAGE_ACTION) return
      console.log('接收到的消息', payload)
      if (!payload.data || typeof payload.data !== 'object') return
      setPreviewAiPortalConfig(payload.data as AIPortalPCConfig)
      queryClient.setQueryData(['aiPortalConfig'], (prev: unknown) => {
        const previous =
          prev && typeof prev === 'object' ? (prev as Record<string, unknown>) : {}
        return {
          ...previous,
          data: payload.data as AIPortalPCConfig,
        }
      })
    }

    window.addEventListener('message', handlePortalHomeConfigMessage)
    return () => {
      window.removeEventListener('message', handlePortalHomeConfigMessage)
    }
  }, [queryClient])

  const aiPortalConfig = previewAiPortalConfig ?? aiPortalConfigData?.data
  const ownSpace = ownSpaceData?.data

  const refetchAiPortalConfig = useCallback(async () => {
    const res = await refetchAiPortalConfigQuery()
    return res.data?.data
  }, [refetchAiPortalConfigQuery])

  const baseMenus = useMemo(() => {
    return appList?.[0]?.menu ?? []
  }, [appList])


  const activeMenus = useMemo(() => {
    return [...baseMenus]
  }, [baseMenus])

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
            if (currentPath == '/workspace') {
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

    const showMenuDir = ['ai-client-pc']
    // 获取ai门户菜单
    const getShowMenuDir = rootNodes.filter(item => showMenuDir.includes(item.code || ''))
    // console.log('rootNodes', rootNodes)
    // console.log('getMenuDir', getShowMenuDir)
    walk(sortMenus(getShowMenuDir))
    const tree = buildMenuTree(getShowMenuDir)
    console.log('buttonPermissions', buttonPermissions)
    // console.log('activeMenuTree', tree)
    console.log('menuPath', menuPath)
    console.log('allowedPaths', normalizedPaths)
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
    if (isLoading) return

    const targetPath = menuPath[0]
    if (targetPath) {
      router.navigate({ to: targetPath, replace: true })
    }

    setShouldRedirectToFirstMenu(false)
    setPendingRedirectSpaceId(undefined)
  }, [isLoading, menuPath, pendingRedirectSpaceId, router, shouldRedirectToFirstMenu])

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
      menuPath,
      canCreateTeamSpace,
      aiPortalConfig,
      refetchAiPortalConfig,
      ownSpace,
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
      menuPath,
      canCreateTeamSpace,
      aiPortalConfig,
      refetchAiPortalConfig,
      ownSpace,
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
