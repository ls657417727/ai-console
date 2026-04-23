import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { loginApiV1UserLoginPost, loginApiV1UserLoginPostBody } from '@/servers'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
} from '@gce/ui'
import { Loader2, LogIn } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { handleEncrypt } from '@/lib/loginPwdEncrypt'
import { cn } from '@/lib/utils'
import { PasswordInput } from '@/components/password-input'

const formSchema = z.object({
  email: z.email({
    error: (iss) => (iss.input === '' ? 'Please enter your email' : undefined),
  }),
  password: z
    .string()
    .min(1, 'Please enter your password')
    .min(7, 'Password must be at least 7 characters long'),
})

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
  const { auth } = useAuthStore()
  const queryClient = useQueryClient()

  const form = useForm<z.infer<typeof loginApiV1UserLoginPostBody>>({
    resolver: zodResolver(loginApiV1UserLoginPostBody),
    defaultValues: {
      user_name: '',
      password: '',
    },
  })

  async function onSubmit(data: z.infer<typeof loginApiV1UserLoginPostBody>) {
    setIsLoading(true)
    data.password = await handleEncrypt(data.password)

    toast.promise(loginApiV1UserLoginPost(data), {
      loading: 'Signing in...',
      success: async (res) => {
        const user = {
          sourceUserId: res?.data?.source_user_id,
          userId: res?.data.user_id,
          username: res?.data.user_name,
          role: res?.data.role,
          exp: Date.now() + 6 * 60 * 60 * 1000, // 24 hours from now
        }
        setIsLoading(false)

        // Set user and access token
        // auth.setUser(user)
        // auth.setAccessToken('access_token_cookie')
        await queryClient.invalidateQueries({
          queryKey: ['userInfo'],
        })
        await queryClient.invalidateQueries({
          queryKey: ['userMenus'],
        })

        // Redirect to the stored location or default to dashboard
        const targetPath = redirectTo || '/'
        navigate({ to: targetPath, replace: true })

        return `Welcome back, ${data.user_name}!`
      },
      error: 'Error',
    })
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='user_name'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('login.account')}</FormLabel>
              <FormControl>
                <Input placeholder={t('login.account')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              <FormLabel>{t('login.password')}</FormLabel>
              <FormControl>
                <PasswordInput placeholder='********' {...field} />
              </FormControl>
              <FormMessage />
              {/*<Link*/}
              {/*  to='/forgot-password'*/}
              {/*  className='text-muted-foreground absolute end-0 -top-0.5 text-sm font-medium hover:opacity-75'*/}
              {/*>*/}
              {/*  Forgot password?*/}
              {/*</Link>*/}
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          {t('login.loginButton')}
        </Button>

        <div className='relative my-2'>
          <div className='absolute inset-0 flex items-center'>
            <span className='w-full border-t' />
          </div>
          <div className='relative flex justify-center text-xs uppercase'>
            <span className='bg-background text-muted-foreground px-2'>
              {t('login.otherMethods')}
            </span>
          </div>
        </div>

        <Button variant='outline' type='button' disabled={isLoading}>
          {t('login.ssoLogin')}
        </Button>
      </form>
    </Form>
  )
}
