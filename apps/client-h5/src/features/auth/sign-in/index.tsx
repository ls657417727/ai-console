import { useTranslation } from 'react-i18next'
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AuthLayout } from '@/features/auth/auth-layout'
import { UserAuthForm } from '@/features/auth/sign-in/components/user-auth-form'

type SignInProps = {
  onAuthenticate: (token: string) => Promise<boolean>
  onCasLogin: () => void
}

export function SignIn({ onAuthenticate, onCasLogin }: SignInProps) {
  const { t } = useTranslation()

  return (
    <AuthLayout>
      {/* Card */}
      <div
        style={{
        }}
        className='flex w-full flex-col gap-6 border-none! px-5 py-6'
      >
        <CardHeader className='p-0'>
          <CardTitle className='text-xl font-[600] tracking-tight'>
            {t('page.login.welcomeUse', {
              defaultValue: t('page.login.title'),
            })}
          </CardTitle>
        </CardHeader>
        <CardContent className='p-0'>
          <UserAuthForm
            onAuthenticate={onAuthenticate}
            onCasLogin={onCasLogin}
          />
        </CardContent>
      </div>
    </AuthLayout>
  )
}
