import { useSearch } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  LineShadowText,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { AuthLayout } from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'
import logo from '@/assets/imgs/logo.png'

export function SignIn() {
  const { t } = useTranslation()
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })

  return (
    <AuthLayout>
      <Card
        style={{ boxShadow: '0 0 16px 0 var(--background) inset, 4px 4px 50px 0 rgba(0, 0, 0, 0.15)' }}
        className='flex-col flex w-full max-w-[440px] gap-6 border-none! px-5 py-6 backdrop-blur-[10px] sm:px-8 sm:py-8 md:w-[320px] md:gap-8 md:px-10 md:py-12 md:box-content'>
        <CardHeader className='p-0'>
          <CardTitle className='text-xl font-[600] tracking-wider md:text-2xl'>
            {t('page.login.welcomeUse')}
            <LineShadowText>ATAI</LineShadowText>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-0'>
          <UserAuthForm redirectTo={redirect} />
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
