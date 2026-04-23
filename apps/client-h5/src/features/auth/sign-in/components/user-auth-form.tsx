import { useEffect, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  authSysUserLoginForeverPost,
  authSysUserLoginForeverPostBody,
} from '@/servers'
import { getCookie, removeCookie, setCookie } from '@gce/sso-utils/cookies'
import { Loader2, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { handleEncrypt } from '@/lib/login-pwd-encrypt'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { useSignInInteraction } from '@/features/auth/sign-in/sign-in-interaction-context'
import { ShinyButton } from '@/components/ui/shiny-button'

const LOGIN_REMEMBER_ME_KEY = 'login_remember_me'
const LOGIN_REMEMBERED_USERNAME_KEY = 'login_remembered_username'
const LOGIN_REMEMBERED_PASSWORD_KEY = 'login_remembered_password'
const REMEMBER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

type UserAuthFormProps = {
  onAuthenticate: (token: string) => Promise<boolean>
  onCasLogin: () => void
}

export function UserAuthForm({
  onAuthenticate,
  onCasLogin,
}: UserAuthFormProps) {
  const { t } = useTranslation()
  const { disableLogin, lockFormInputs } = useSignInInteraction()
  const [isLoading, setIsLoading] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)

  const formSchema = authSysUserLoginForeverPostBody.extend({
    password: z.string().min(1, {
      message: t('page.login.passwordPlace'),
    }),
    username: z.string().min(1, {
      message: t('page.login.accountPlace'),
    }),
  })

  type FormData = z.infer<typeof formSchema>

  const {
    formState: { errors, isValid },
    handleSubmit,
    register,
    reset,
    setValue,
  } = useForm<FormData>({
    defaultValues: {
      appId: 'app-0001',
      password: '',
      username: '',
    },
    mode: 'onChange',
    resolver: zodResolver(formSchema),
  })

  useEffect(() => {
    if (lockFormInputs) {
      setRememberMe(false)
      reset({
        appId: 'app-0001',
        password: '',
        username: '',
      })
      return
    }

    const remembered =
      getCookie(LOGIN_REMEMBER_ME_KEY) === '1' ||
      localStorage.getItem(LOGIN_REMEMBER_ME_KEY) === '1'
    const rememberedUsername =
      getCookie(LOGIN_REMEMBERED_USERNAME_KEY) ||
      localStorage.getItem(LOGIN_REMEMBERED_USERNAME_KEY) ||
      ''
    const rememberedPassword =
      getCookie(LOGIN_REMEMBERED_PASSWORD_KEY) ||
      localStorage.getItem(LOGIN_REMEMBERED_PASSWORD_KEY) ||
      ''

    if (!remembered) return

    setRememberMe(true)
    if (rememberedUsername) {
      setValue('username', rememberedUsername, { shouldValidate: true })
    }
    if (rememberedPassword) {
      setValue('password', rememberedPassword, { shouldValidate: true })
    }
  }, [lockFormInputs, reset, setValue])

  async function onSubmit(formData: FormData) {
    if (disableLogin) return

    setIsLoading(true)
    try {
      const encryptedPassword = await handleEncrypt(formData.password)
      const { data,error } = await authSysUserLoginForeverPost({
        ...formData,
        password: encryptedPassword,
      })
      if (error) {
        setIsLoading(false)
        return
      }
      if (!data) return

      if (rememberMe) {
        setCookie(LOGIN_REMEMBER_ME_KEY, '1', REMEMBER_COOKIE_MAX_AGE_SECONDS)
        setCookie(
          LOGIN_REMEMBERED_USERNAME_KEY,
          formData.username,
          REMEMBER_COOKIE_MAX_AGE_SECONDS
        )
        setCookie(
          LOGIN_REMEMBERED_PASSWORD_KEY,
          formData.password,
          REMEMBER_COOKIE_MAX_AGE_SECONDS
        )

        localStorage.removeItem(LOGIN_REMEMBER_ME_KEY)
        localStorage.removeItem(LOGIN_REMEMBERED_USERNAME_KEY)
        localStorage.removeItem(LOGIN_REMEMBERED_PASSWORD_KEY)
      } else {
        removeCookie(LOGIN_REMEMBER_ME_KEY)
        removeCookie(LOGIN_REMEMBERED_USERNAME_KEY)
        removeCookie(LOGIN_REMEMBERED_PASSWORD_KEY)

        localStorage.removeItem(LOGIN_REMEMBER_ME_KEY)
        localStorage.removeItem(LOGIN_REMEMBERED_USERNAME_KEY)
        localStorage.removeItem(LOGIN_REMEMBERED_PASSWORD_KEY)
      }

      await onAuthenticate(data)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form className='grid gap-4' onSubmit={handleSubmit(onSubmit)}>
      <input type='hidden' {...register('appId')} />
      <div className='mb-1 space-y-2'>
        <Input
          {...register('username')}
          autoComplete='username'
          className='h-9 rounded-md border border-border bg-background/80 px-3 py-1 text-sm shadow-none'
          disabled={lockFormInputs}
          placeholder={t('page.login.accountPlace')}
        />
        {errors.username?.message ? (
          <p className='px-1 text-xs text-rose-500'>
            {errors.username.message}
          </p>
        ) : null}
      </div>

      <div className='mb-1 space-y-2'>
        <PasswordInput
          {...register('password')}
          autoComplete='current-password'
          disabled={lockFormInputs}
          inputClassName='h-9 rounded-md border border-border bg-background/80 px-3 py-1 pr-12 text-sm shadow-none'
          placeholder={t('page.login.passwordPlace')}
        />
        {errors.password?.message ? (
          <p className='px-1 text-xs text-rose-500'>
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <label
        className={cn(
          'relative mb-1 flex items-center gap-[8px] px-1 text-sm text-slate-600',
          lockFormInputs && 'cursor-not-allowed opacity-60'
        )}
      >
        <input
          checked={lockFormInputs ? false : rememberMe}
          className='h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900'
          disabled={lockFormInputs}
          onChange={(event) => setRememberMe(event.target.checked)}
          type='checkbox'
        />
        <span>{t('page.login.rememberMe')}</span>
      </label>

      <Button
        className='mt-2'
        disabled={isLoading || !isValid || disableLogin}
        type='submit'
      >
        {isLoading ? (
          <Loader2 className='animate-spin' />
        ) : (
          <ShieldCheck className='size-4' />
        )}
        {t('page.login.loginButton')}
      </Button>

      <div className='relative my-2 mt-8'>
        <div className='absolute inset-0 flex items-center'>
          <span className='w-full border-t' />
        </div>
        <div className='relative flex justify-center text-xs uppercase'>
          <span className='bg-background px-2 text-muted-foreground'>
            {t('page.login.otherMethods')}
          </span>
        </div>
      </div>
      <ShinyButton className='text-sm mt-3' onClick={onCasLogin} type='button'>
        <div className='flex items-center justify-center gap-3'>
          <div className='size-2 bg-primary rounded-full'></div>
          {t('page.login.ssoLogin')}
        </div>
      </ShinyButton>

    </form>
  )
}
