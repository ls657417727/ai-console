import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ensureAuthenticatedSession,
  getUserInfoQueryOptions,
  getUserMenusQueryOptions,
} from '@/auth/session'
import appConfig from '@/config/app'
import { deriveMobileMenuState, type MobileTabBarMenuItem } from '@/lib/mobile-menu'
import type { SysMenuTreeVO, SysUserDetailVO } from '@/servers'
import {
  authSysUserLoginOutGet,
  configGetAiPortalGet,
  spaceSpaceGetPersonSpaceGet,
} from '@/servers'
import { consumeSsoBridgeTokenOnBoot } from '@gce/sso-utils/sso-bridge'
import resetUserCache from '@/lib/reset-user-cache'
import {
  getToken,
  setToken as setStorageToken,
  subscribeTokenChange,
} from '@/lib/token'
import type { AIPortalConfig, SpacePageResponseDetail } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

export type AuthProviderState = {
  activeMenuTree: SysMenuTreeVO[]
  allowAllPaths: string[]
  allowedPaths: string[]
  defaultEntryPath: string
  token: string | undefined
  setToken: (token: string) => void
  userInfo: SysUserDetailVO | undefined
  aiPortalConfig: AIPortalConfig | undefined;
  /**个人空间信息 */
  menuPath: string[]
  ownSpaceInfo: SpacePageResponseDetail | undefined;
  tabBarMenus: MobileTabBarMenuItem[]
  isAuthenticated: () => boolean
  isLoading: boolean
  ensureAuthenticatedSession: () => Promise<
    Awaited<ReturnType<typeof ensureAuthenticatedSession>>
  >
  logout: (out?: boolean) => Promise<void>
}
type PortalHomeConfigMessage = {
  type?: unknown
  action?: unknown
  data?: unknown
}
const AuthContext = createContext<AuthProviderState | null>(null)

const getBootToken = () => {
  consumeSsoBridgeTokenOnBoot({
    ataiDomain: window.serverConfig?.ATAI_DOMAIN,
    clientDomain: window.serverConfig?.CLIENT_DOMAIN,
    tokenKey: appConfig.localStorage.tokenKey,
  })
  return getToken()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | undefined>(getBootToken)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  useEffect(() => {
    return subscribeTokenChange(() => {
      setTokenState(getToken())
    })
  }, [])

  const setToken = useCallback((nextToken: string) => {
    setStorageToken(nextToken)
    setTokenState(getToken())
    setIsLoggingOut(false)
  }, [])

  const { data: userData, isLoading: isUserLoading } = useQuery({
    ...getUserInfoQueryOptions(),
    enabled: !isLoggingOut && !!token,
  })

  const { data: menusData, isError: isMenusError } = useQuery({
    ...getUserMenusQueryOptions(),
    enabled: !isLoggingOut && !!token && !!userData?.data,
  })

  const userInfo = userData?.data
  const isAuthenticated = useCallback(() => {
    if (isLoggingOut) return false
    return !!userInfo?.id
  }, [isLoggingOut, userInfo?.id])
  const { data: resOwnSpaceInfo } = useQuery({
    queryKey: ['ownSpaceInfo'],
    queryFn: async () => {
      if (!userInfo?.id) return
      const res = await spaceSpaceGetPersonSpaceGet()
      if (res.error) throw res.error
      return res
    },
    enabled: !isLoggingOut && !!token && !!userInfo?.id,
  })
  const ownSpaceInfo = resOwnSpaceInfo?.data
  const {
    data: aiPortalConfigData,
    // refetch: refetchAiPortalConfigQuery,
  } = useQuery({
    queryKey: ['aiPortalConfig'],
    queryFn: async () => {
      const isInIframe = window.self !== window.top//是否 iframe
      // 如果是预览则不调用接口，通过postMessage监听消息
      if (isInIframe) return {
        data: undefined
      }
      const res = await configGetAiPortalGet()
      if (res.error) throw res.error
      return res
    },
    enabled: !isLoggingOut && !!token,
  })
  const [previewAiPortalConfig, setPreviewAiPortalConfig] = useState<AIPortalConfig>()
  const aiPortalConfig = previewAiPortalConfig ?? aiPortalConfigData?.data

  const queryClient = useQueryClient()
  useEffect(() => {
    const handlePortalHomeConfigMessage = (
      event: MessageEvent<PortalHomeConfigMessage>
    ) => {
      const payload = event.data

      if (!payload || typeof payload !== 'object') return
      if (payload.type !== 'onPortalMobileHomeConfig') return
      if (payload.action !== 'updatePreview') return
      console.log('接收到的消息', payload)
      if (!payload.data || typeof payload.data !== 'object') return
      setPreviewAiPortalConfig(payload.data as AIPortalConfig)
      queryClient.setQueryData(['aiPortalConfig'], (prev: unknown) => {
        const previous =
          prev && typeof prev === 'object' ? (prev as Record<string, unknown>) : {}
        return {
          ...previous,
          data: payload.data as AIPortalConfig,
        }
      })
    }

    window.addEventListener('message', handlePortalHomeConfigMessage)
    return () => {
      window.removeEventListener('message', handlePortalHomeConfigMessage)
    }
  }, [queryClient])
  const handleEnsureAuthenticatedSession = useCallback(() => {
    return ensureAuthenticatedSession()
  }, [])

  const logout = useCallback(async (out: boolean = true) => {
    setIsLoggingOut(true)
    try {
      if (out) {
        await authSysUserLoginOutGet()
      }
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      await resetUserCache()
      setTokenState(undefined)
      setIsLoggingOut(false)
    }
  }, [])

  const isLoading = isUserLoading || (!!userInfo && !menusData && !isMenusError)
  const {
    activeMenuTree,
    allowAllPaths,
    allowedPaths,
    defaultEntryPath,
    menuPath,
    tabBarMenus,
  } = useMemo(
    () => deriveMobileMenuState(menusData?.data?.content?.[0]?.menu),
    [menusData?.data?.content],
  )

  const value = useMemo<AuthProviderState>(
    () => ({
      activeMenuTree,
      allowAllPaths,
      allowedPaths,
      defaultEntryPath,
      ensureAuthenticatedSession: handleEnsureAuthenticatedSession,
      isAuthenticated,
      isLoading,
      logout,
      menuPath,
      setToken,
      tabBarMenus,
      token,
      userInfo,
      aiPortalConfig,
      ownSpaceInfo,
    }),
    [
      activeMenuTree,
      allowAllPaths,
      allowedPaths,
      defaultEntryPath,
      handleEnsureAuthenticatedSession,
      isAuthenticated,
      isLoading,
      logout,
      menuPath,
      setToken,
      tabBarMenus,
      token,
      userInfo,
      aiPortalConfig,
      ownSpaceInfo
    ]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
