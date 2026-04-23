import ReactDOM from 'react-dom/client'
import {
  QueryClientProvider,
} from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { Toaster } from '@gce/ui/components/sonner'
import 'virtual:svg-icons-register'
import { AuthProvider, useAuth } from './context/auth-provider'
import { DirectionProvider } from './context/direction-provider'
import { FontProvider } from './context/font-provider'
import { ThemeProvider } from './context/theme-provider'
import './i18n'
import './styles/index.css'
import { queryClient, router } from '@/router'
import { CheckCircleIcon, InfoIcon, SpinnerGapIcon, WarningCircleIcon, XCircleIcon } from '@phosphor-icons/react'

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
if (import.meta.env.PROD) { //生产环境禁用打印
  console.log = (...rest: any) => { }
}
function InnerApp() {
  const auth = useAuth()
  return <RouterProvider router={router} context={{ auth }} />
}

// Render the app
const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <div className='h-screen w-screen'>
      {/* 放在root位置 */}
      <Toaster duration={2000}
        position="top-center"
        icons={{
          warning: <WarningCircleIcon size={16} weight="duotone" className="text-warning" />,
          info: <InfoIcon size={16} weight="duotone" className="text-info" />,
          success: <CheckCircleIcon size={16} weight="duotone" className="text-success" />,
          error: <XCircleIcon size={16} weight="duotone" className="text-error" />,
          loading: <SpinnerGapIcon size={16} weight="duotone" className="animate-spin text-primary" />,
        }}
      />
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <FontProvider>
            <DirectionProvider>
              <AuthProvider>
                <InnerApp />
              </AuthProvider>
            </DirectionProvider>
          </FontProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </div>
  )
}
