import { useSearch } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { AuthLayout } from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'

export function SignIn() {
  const { t } = useTranslation()
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })

  return (
    <AuthLayout>
      <Card className='gap-4'>
        <CardHeader>
          <div className='mb-4 flex items-center justify-center'>
            {/* <Logo className='me-2' />
            <h1 className='text-xl font-medium'>{t('title')}</h1> */}
            <img src='/logo/logo-full.svg' className='h-14 w-auto' alt='' />
          </div>
          <CardTitle className='text-lg tracking-tight'>
            {t('login.title')}
          </CardTitle>
          <CardDescription>{t('login.slogen')}</CardDescription>
        </CardHeader>
        <CardContent>
          <UserAuthForm redirectTo={redirect} />
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
