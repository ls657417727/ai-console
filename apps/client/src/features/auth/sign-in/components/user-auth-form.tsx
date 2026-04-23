import { useEffect, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import {
  authSysUserLoginForeverPost,
  authSysUserLoginForeverPostBody,
  sysMenuCurrentUserPost,
  sysUserCurrentUserGet,
} from '@/servers'
import { Checkbox, Form, FormControl, FormField, FormItem, FormMessage, Input, InteractiveHoverButton, Label, ShinyButton } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { handleEncrypt } from '@/lib/loginPwdEncrypt'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import resetUserCache from '@/lib/resetUserCache'
import { getSafeRedirectTarget } from '@/lib/redirect'
import { getCookie, removeCookie, setCookie } from '@gce/sso-utils/cookies'
import { getApiBaseURL } from '@/lib/base-ur'
import { SignInIcon, SpinnerIcon } from '@phosphor-icons/react'

const LOGIN_REMEMBER_ME_KEY = 'login_remember_me'
const LOGIN_REMEMBERED_USERNAME_KEY = 'login_remembered_username'
const LOGIN_REMEMBERED_PASSWORD_KEY = 'login_remembered_password'
const REMEMBER_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const { t } = useTranslation()
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [rememberMe, setRememberMe] = useState(false)

  const formSchema = authSysUserLoginForeverPostBody.extend({
    username: z.string().min(1, {
      message: t('page.login.accountPlace'),
    }),
    password: z.string().min(1, {
      message: t('page.login.passwordPlace'),
    }),
  })

  type FormData = z.infer<typeof formSchema>

  const form = useForm<z.infer<typeof authSysUserLoginForeverPostBody>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      username: '',
      password: '',
      appId: 'app-0001',
    },
    mode: 'onChange',
  })

  const { setToken, allowedPaths, menuPath } = useAuth()
  const { isValid } = form.formState
  const isSubmitDisabled = isLoading || !isValid

  useEffect(() => {
    const remembered =
      getCookie(LOGIN_REMEMBER_ME_KEY) === '1' || localStorage.getItem(LOGIN_REMEMBER_ME_KEY) === '1'
    const rememberedUsername =
      getCookie(LOGIN_REMEMBERED_USERNAME_KEY) || localStorage.getItem(LOGIN_REMEMBERED_USERNAME_KEY) || ''
    const rememberedPassword =
      getCookie(LOGIN_REMEMBERED_PASSWORD_KEY) || localStorage.getItem(LOGIN_REMEMBERED_PASSWORD_KEY) || ''
    if (!remembered) return

    setRememberMe(true)
    if (rememberedUsername) {
      form.setValue('username', rememberedUsername, { shouldValidate: true })
    }
    if (rememberedPassword) {
      form.setValue('password', rememberedPassword, { shouldValidate: true })
    }
  }, [form])

  async function onSubmit(formData: FormData) {
    resetUserCache()
    setIsLoading(true)

    const encryptedPassword = await handleEncrypt(formData.password)
    const payload = { ...formData, password: encryptedPassword }

    const { data } = await authSysUserLoginForeverPost(payload)
    if (!data) {
      setIsLoading(false)
      return
    }

    if (rememberMe) {
      setCookie(LOGIN_REMEMBER_ME_KEY, '1', REMEMBER_COOKIE_MAX_AGE_SECONDS)
      setCookie(LOGIN_REMEMBERED_USERNAME_KEY, formData.username, REMEMBER_COOKIE_MAX_AGE_SECONDS)
      setCookie(LOGIN_REMEMBERED_PASSWORD_KEY, formData.password, REMEMBER_COOKIE_MAX_AGE_SECONDS)

      // Compatibility cleanup: avoid stale values in localStorage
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

    setToken(data)
    await queryClient.fetchQuery({
      queryKey: ['userInfo'],
      queryFn: () => sysUserCurrentUserGet(),
      staleTime: 1000 * 60 * 5,
    })

    await queryClient.fetchQuery({
      queryKey: ['userMenus'],
      queryFn: () => sysMenuCurrentUserPost(),
    })

    const targetPath = getSafeRedirectTarget(redirectTo, {
      allowedPaths,
      fallback: menuPath[0] || '/',
    })
    setIsLoading(false)
    navigate({ to: targetPath, replace: true })
  }
  async function handleCasLogin() {
    const proxyDefault = getApiBaseURL()
    const devUrl = window.location.origin + proxyDefault + '/atai-agent/system/api/cas/login'

    window.location.href = import.meta.env.DEV ? devUrl : (window.location.origin + window.serverConfig.CAS_PATH + `?url=${window.location.origin + `/sign-in`}?appId=${'app-0001'}`);
  }
  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3 md:gap-4', className)}
        {...props}
      >
        <h3 className='text-base font-[500]'>{t('page.login.title')}</h3>

        <FormField
          control={form.control}
          name='username'
          render={({ field }) => (
            <FormItem className='mb-1'>
              <FormControl>
                <Input className='rounded-md h-[36px]' placeholder={t('page.login.accountPlace')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative mb-1'>
              <FormControl>
                <Input showPassword={true}
                  type={'password'} className='rounded-md h-[36px]' placeholder={t('page.login.passwordPlace')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormItem className='relative mb-1'>
          <div className='flex items-center gap-[8px]'>
            <Checkbox
              id='rememberMe'
              checked={rememberMe}
              onCheckedChange={(val) => setRememberMe(val as boolean)}
            />
            <Label htmlFor='rememberMe'>{t('page.login.rememberMe')}</Label>
          </div>
        </FormItem>
        <ShinyButton
          type='submit'
          disabled={isSubmitDisabled}
          className={cn(
            'mt-1 h-10 bg-primary md:mt-2 rounded-md',
            isSubmitDisabled && 'cursor-not-allowed opacity-60',
          )}
        >
          <div className='flex items-center justify-center text-white text-sm gap-1'>
            {
              !isLoading ?
                <>
                  {<SignInIcon size={16} weight="fill" />}
                  {t('page.login.loginButton')}
                </> :
                <SpinnerIcon size={16} color="#f4f1f1" weight="bold" className='animate-spin' />
            }
          </div>
        </ShinyButton>
        <div className='relative my-2 mt-10'>
          <div className='absolute inset-0 flex items-center'>
            <span className='w-full border-t' />
          </div>
          <div className='relative flex justify-center text-xs uppercase'>
            <span className='bg-background text-muted-foreground px-2'>
              {t('page.login.otherMethods')}
            </span>
          </div>
        </div>
        <InteractiveHoverButton className='border-none' type='button' onClick={() => { handleCasLogin() }}>{t('page.login.ssoLogin')}</InteractiveHoverButton>
      </form>
    </Form>
  )
}
