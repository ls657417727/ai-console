import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import 'virtual:svg-icons-register'
import { AuthProvider } from '@/context/auth-provider'
import { GlobalDialogHost, registerGlobalDialog } from '@/components/ui/dialog'
import { Toaster } from '@/components/ui/sonner'
import './i18n'
import { queryClient } from './query-client'
import router from './router'
import './styles/index.css'


registerGlobalDialog()        // init vConsole
if (import.meta.env.DEV) {
  // init vConsole
  var vConsole = new window.VConsole();
  console.log('Hello world');
  console.log({
    ua: navigator.userAgent,
    hasSpeechSynthesis: "speechSynthesis" in window,
    hasUtterance: "SpeechSynthesisUtterance" in window,
    voices: window.speechSynthesis?.getVoices?.().length,
  });
}
createRoot(document.getElementById('root') as HTMLElement).render(
  // <StrictMode> //会两次挂载
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <Toaster position='top-center' richColors />
      <RouterProvider router={router} />
      <GlobalDialogHost />
    </AuthProvider>
  </QueryClientProvider>
  // </StrictMode>
)
