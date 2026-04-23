import { useEffect, useRef, useState, type ReactNode } from 'react'
import Main from '@/layout/main'
import { DEFAULT_MOBILE_ENTRY_PATH } from '@/lib/mobile-menu'
import { resolvePrimaryRouteRedirect } from '@/lib/primary-route-access'
import {
  AppPrimaryRouteKey,
  createMobileRouteHandle,
  MobileHeaderActionKey,
  MobileHeaderCustomKey,
  MobileHeaderMode,
  MobileHeaderStyle,
  MobileTabBarMode,
} from '@/router-config/layout-config'
import { useTranslation } from 'react-i18next'
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { getApiBaseURL } from '@/lib/base-url'
import { resolveSafeRedirect } from '@/lib/redirect'
import resetUserCache from '@/lib/reset-user-cache'
import { useAuth } from '@/context/auth-provider'
import { toast } from '@/components/ui/sonner'
import { SignIn } from '@/features/auth/sign-in'
import SignInPreview from '@/features/auth/sign-in-preview'
import AgentPage from './pages/agent'
import AgentAllPage from './pages/agent/all'
import AgentConversationPage from './pages/agent/conversation'
import AgentCreatePage from './pages/agent/create-agent'
import AgentSearchPage from './pages/agent/search'
import NotFoundPage from './pages/error/not-found'
import UnauthorizedPage from './pages/error/unauthorized'
import HistoryPage from './pages/history'
import HomePage from './pages/home/index'
import KnowledgePage from './pages/knowledge'
import MyPage from './pages/my'
import MyCollectionPage from './pages/my/myCollection'
import SubscribeDetailsPage from './pages/subscribe/details'
import SubscribePage from './pages/subscribe/index'
import ChangePasswordPage from './pages/my/setting/changePassword'
import FeedbackPage from './pages/my/setting/feedback'
import SettingPage from './pages/my/setting/setting'
import UsedRecordPage from './pages/my/usedRecord'
import SharePage from './pages/share'
import WorkspacePage from './pages/workspace'

function buildSignInPath(rawRedirect?: string) {
  const redirect = resolveSafeRedirect(rawRedirect, { fallback: '/' })
  return `/sign-in?redirect=${encodeURIComponent(redirect)}`
}

function readCasToken(searchParams: URLSearchParams) {
  return (
    searchParams.get('casLoginKey')?.trim() ||
    searchParams.get('token')?.trim() ||
    undefined
  )
}

function startCasLogin(redirect: string) {
  const proxyDefault = getApiBaseURL()
  const devUrl =
    window.location.origin + proxyDefault + '/atai-agent/system/api/cas/login'
  const callbackUrl =
    `${window.location.origin}/sign-in?redirect=` +
    encodeURIComponent(resolveSafeRedirect(redirect, { fallback: '/' }))
  const casUrl = import.meta.env.DEV
    ? devUrl
    : window.location.origin +
      (window.serverConfig?.CAS_PATH || '') +
      `?url=${encodeURIComponent(callbackUrl)}`

  window.location.href = casUrl
}

function AuthLoadingScreen() {
  return (
    <div className='flex min-h-screen flex-col items-center justify-center gap-2 bg-[linear-gradient(180deg,#eef4ff_0%,#f8fafc_38%,#ffffff_100%)]'>
      {/* <div className='rounded-full border-slate-200 bg-white p-4 text-slate-500 shadow-sm'>
        <Spinner className='size-5' />
      </div> */}
      {/* <Spinner className='size-5' /> */}
      <p className='text-text-regular text-sm'>页面加载中...</p>
    </div>
  )
}

function RootEntryRedirect() {
  const { isLoading } = useAuth()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  return <Navigate replace to={DEFAULT_MOBILE_ENTRY_PATH} />
}

function PrimaryRouteAccessGuard({
  children,
  requiredPath,
}: {
  children: ReactNode
  requiredPath: string
}) {
  const { allowedPaths, isLoading } = useAuth()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  const redirectTarget = resolvePrimaryRouteRedirect(requiredPath, allowedPaths)

  if (redirectTarget) {
    return <Navigate replace to={redirectTarget} state={{ from: requiredPath }} />
  }

  return <>{children}</>
}

function OtherRouteAccessGuard({
  children,
  requiredPath,
}: {
  children: ReactNode
  requiredPath: string
}) {
  const { allowAllPaths, isLoading } = useAuth()

  if (isLoading) {
    return <AuthLoadingScreen />
  }
  console.log('allowAllPaths', allowAllPaths)
  console.log('requiredPath', requiredPath)
  const redirectTarget = resolvePrimaryRouteRedirect(requiredPath, allowAllPaths)

  if (redirectTarget) {
    return <Navigate replace to={redirectTarget} state={{ from: requiredPath }} />
  }

  return <>{children}</>
}

function SignInRouteElement() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { ensureAuthenticatedSession, setToken, token } = useAuth()
  const redirect = resolveSafeRedirect(searchParams.get('redirect'), {
    fallback: '/',
  })
  const casToken = readCasToken(searchParams)
  const [rejectedCasToken, setRejectedCasToken] = useState<string | undefined>()
  const effectiveCasToken =
    casToken && casToken !== rejectedCasToken ? casToken : undefined
  const [isChecking, setIsChecking] = useState(() =>
    Boolean(effectiveCasToken || token)
  )

  useEffect(() => {
    setIsChecking(Boolean(effectiveCasToken || token))
  }, [effectiveCasToken, token])

  useEffect(() => {
    let active = true

    async function bootstrap() {
      const existingToken = effectiveCasToken || token

      if (!existingToken) {
        if (active) {
          setIsChecking(false)
        }
        return
      }

      if (effectiveCasToken && token !== effectiveCasToken) {
        setToken(effectiveCasToken)
      }

      const isReady = await ensureAuthenticatedSession()
        .then(() => true)
        .catch(async () => {
          await resetUserCache()
          return false
        })
      if (!active) return

      if (isReady) {
        navigate(redirect, { replace: true })
        return
      }

      if (effectiveCasToken) {
        setRejectedCasToken(effectiveCasToken)
        toast.error(t('page.login.tokenInvalid'))
        navigate(buildSignInPath(redirect), { replace: true })
      }

      setIsChecking(false)
    }

    void bootstrap()

    return () => {
      active = false
    }
  }, [
    effectiveCasToken,
    ensureAuthenticatedSession,
    navigate,
    redirect,
    setRejectedCasToken,
    setToken,
    t,
    token,
  ])

  async function handleAuthenticate(token: string) {
    setToken(token)

    const isReady = await ensureAuthenticatedSession()
      .then(() => true)
      .catch(async () => {
        await resetUserCache()
        return false
      })
    if (!isReady) {
      toast.error(t('page.login.loginFailed'))
      return false
    }

    navigate(redirect, { replace: true })
    return true
  }

  if (isChecking) {
    return <AuthLoadingScreen />
  }

  return (
    <SignIn
      onAuthenticate={handleAuthenticate}
      onCasLogin={() => startCasLogin(redirect)}
    />
  )
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <RequireAuth />,
    children: [
      {
        index: true,
        element: <RootEntryRedirect />,
      },
    ],
  },
  {
    path: '/sign-in',
    element: <SignInRouteElement />,
  },
  {
    path: '/sign-in-preview',
    element: <SignInPreview />,
  },
  {
    path: '/401',
    element: <UnauthorizedPage />,
  },
  {
    path: '/share',
    element: <RequireAuth />,
    children: [
      {
        index: true,
        element: <SharePage />,
      },
    ],
  },
  // 受保护的路由 - 需要登录
  {
    path: '/app',
    element: <RequireAuth />,
    children: [
      {
        element: <Main />,
        children: [
          {
            index: true,
            element: <RootEntryRedirect />,
          },
          {
            path: 'home',
            element: (
              <OtherRouteAccessGuard requiredPath='/app/home'>
                <HomePage />
              </OtherRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                left: MobileHeaderActionKey.NONE,
                mode: MobileHeaderMode.HIDDEN,
                right: MobileHeaderActionKey.NONE,
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'workspace',
            element: (
              <PrimaryRouteAccessGuard requiredPath='/app/workspace'>
                <WorkspacePage />
              </PrimaryRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.SEARCH,
                style: MobileHeaderStyle.OVERLAY,
                title: 'nav.workspace',
              },
              tabBar: {
                mode: MobileTabBarMode.AUTO,
                primaryKey: AppPrimaryRouteKey.WORKSPACE,
              },
            }),
          },
          {
            path: 'history',
            element: (
              <OtherRouteAccessGuard requiredPath='/app/history'>
                <HistoryPage />
              </OtherRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/home',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                title: '历史记录',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'agent',
            element: (
              <PrimaryRouteAccessGuard requiredPath='/app/agent'>
                <AgentPage />
              </PrimaryRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/chat',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.SEARCH,
                style: MobileHeaderStyle.OVERLAY,
                title: 'agent.title',
              },
              tabBar: {
                mode: MobileTabBarMode.AUTO,
                primaryKey: AppPrimaryRouteKey.AGENT,
              },
            }),
          },
          {
            path: 'agent/create',
            element: (
              <PrimaryRouteAccessGuard requiredPath='/app/agent'>
                <AgentCreatePage />
              </PrimaryRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/workspace',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                style: MobileHeaderStyle.OVERLAY,
                title: 'agent.create.title',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'agent/conversation',
            element: <AgentConversationPage />,
            handle: createMobileRouteHandle({
              header: {
                left: MobileHeaderActionKey.NONE,
                mode: MobileHeaderMode.HIDDEN,
                right: MobileHeaderActionKey.NONE,
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'agent/all/:scope',
            element: <AgentAllPage />,
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/agent',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                style: MobileHeaderStyle.OVERLAY,
                title: 'agent.title',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'agent/search',
            element: <AgentSearchPage />,
            handle: createMobileRouteHandle({
              header: {
                customKey: MobileHeaderCustomKey.AGENT_SEARCH,
                mode: MobileHeaderMode.CUSTOM,
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'knowledge',
            element: (
              <PrimaryRouteAccessGuard requiredPath='/app/knowledge'>
                <KnowledgePage />
              </PrimaryRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                left: MobileHeaderActionKey.NONE,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                title: 'nav.knowledge',
              },
              tabBar: {
                mode: MobileTabBarMode.AUTO,
                primaryKey: AppPrimaryRouteKey.KNOWLEDGE,
              },
            }),
          },
          {
            path: 'subscribe',
            element: (
              <OtherRouteAccessGuard requiredPath='/app/subscribe'>
                <SubscribePage />
              </OtherRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                left: MobileHeaderActionKey.NONE,
                mode: MobileHeaderMode.HIDDEN,
                right: MobileHeaderActionKey.NONE,
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'subscribe/details',
            element: (
              <OtherRouteAccessGuard requiredPath='/app/subscribe/details'>
                <SubscribeDetailsPage />
              </OtherRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/subscribe',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                title: '订阅详情',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'my',
            element: (
              <PrimaryRouteAccessGuard requiredPath='/app/my'>
                <MyPage />
              </PrimaryRouteAccessGuard>
            ),
            handle: createMobileRouteHandle({
              header: {
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                style: MobileHeaderStyle.OVERLAY,
                title: 'nav.my',
              },
              tabBar: {
                mode: MobileTabBarMode.AUTO,
                primaryKey: AppPrimaryRouteKey.MY,
              },
            }),
          },
          {
            path: 'my/collections',
            element: <MyCollectionPage />,
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/my',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.SEARCH,
                style: MobileHeaderStyle.OVERLAY,
                title: 'my.collections',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'my/frequent',
            element: <UsedRecordPage />,
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/my',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.SEARCH,
                style: MobileHeaderStyle.OVERLAY,
                title: 'my.frequentUsed',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'my/records',
            element: <UsedRecordPage />,
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/my',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.SEARCH,
                style: MobileHeaderStyle.OVERLAY,
                title: 'my.usageRecords',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'my/settings',
            element: <SettingPage />,
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/my',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                title: '系统设置',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'my/settings/feedback',
            element: <FeedbackPage />,
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/my/settings',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                title: '意见反馈',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
          {
            path: 'my/settings/change-password',
            element: <ChangePasswordPage />,
            handle: createMobileRouteHandle({
              header: {
                backFallbackTo: '/app/my/settings',
                left: MobileHeaderActionKey.BACK,
                mode: MobileHeaderMode.DEFAULT,
                right: MobileHeaderActionKey.NONE,
                title: '修改密码',
              },
              tabBar: {
                mode: MobileTabBarMode.HIDE,
              },
            }),
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <NotFoundPage />,
  },
])

// 认证守卫组件
function RequireAuth() {
  const location = useLocation()
  const { ensureAuthenticatedSession, token } = useAuth()
  const [isChecking, setIsChecking] = useState(() => Boolean(token))
  const [isVerified, setIsVerified] = useState(false)
  const hasCompletedInitialCheckRef = useRef(false)
  const lastTokenRef = useRef<string | undefined>(token)
  const redirectTarget = `${location.pathname}${location.search}`

  useEffect(() => {
    if (lastTokenRef.current === token) {
      return
    }

    lastTokenRef.current = token
    hasCompletedInitialCheckRef.current = false
    setIsVerified(false)
    setIsChecking(Boolean(token))
  }, [token])

  useEffect(() => {
    let active = true

    async function verifySession() {
      if (!token) {
        if (active) {
          setIsVerified(false)
          setIsChecking(false)
          hasCompletedInitialCheckRef.current = false
        }
        return
      }

      const shouldBlockRender = !hasCompletedInitialCheckRef.current
      if (shouldBlockRender) {
        setIsChecking(true)
      }

      const isReady = await ensureAuthenticatedSession()
        .then(() => true)
        .catch(async () => {
          await resetUserCache()
          return false
        })
      if (!active) return

      setIsVerified(isReady)
      if (shouldBlockRender) {
        hasCompletedInitialCheckRef.current = true
        setIsChecking(false)
      }
    }

    void verifySession()

    return () => {
      active = false
    }
  }, [
    ensureAuthenticatedSession,
    location.pathname,
    /* location.search, */ token,
  ])

  if (!token) {
    return <Navigate replace to={buildSignInPath(redirectTarget)} />
  }

  if (isChecking) {
    return <AuthLoadingScreen />
  }

  if (!isVerified) {
    return <Navigate replace to={buildSignInPath(redirectTarget)} />
  }

  return <Outlet />
}

export default router
