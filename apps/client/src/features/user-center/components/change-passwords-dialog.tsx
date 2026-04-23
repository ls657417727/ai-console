import { useEffect } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { currentSysUserUpdatePwdPost, currentSysUserUpdatePwdPostBody } from '@/servers'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@gce/ui'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { handleEncryptByMd5 } from '@/lib/loginPwdEncrypt'
import { useRequest } from '@/hooks/use-request'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import { DEFAULT_PASSWORD_FORM } from '../enums'
import type {
  ChangePasswordDialogProps,
  PasswordDialogFormValues,
} from '../type'
import { PasswordInput } from '@/components/common/password-input'

/**
 * 创建修改密码表单校验规则。
 * @param t 国际化翻译函数。
 * @returns 修改密码表单对应的 Zod Schema。
 * @throws 无显式抛出异常。
 */
function createPasswordFormSchema(t: TFunction) {
  return currentSysUserUpdatePwdPostBody
    .omit({ password: true })
    .extend({
      oldPassword: z.string().min(1, {
        message: t('page.userCenter.passwordRequired'),
      }),
      newPassword: z.string().min(1, {
        message: t('page.userCenter.passwordRequired'),
      }),
      confirmPassword: z.string().min(1, {
        message: t('page.userCenter.passwordRequired'),
      }),
    })
    .superRefine((formData, context) => {
      if (formData.newPassword !== formData.confirmPassword) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: t('page.userCenter.passwordMismatch'),
          path: ['confirmPassword'],
        })
      }
    })
}

/**
 * 修改密码弹窗。
 * @param props 组件参数，包含弹窗开关与提交回调。
 * @returns 修改密码弹窗 JSX。
 * @throws 当加密或请求失败时，异常会透传给上层错误处理。
 */
export function ChangePasswordDialog({
  open,
  onOpenChange,
  onSubmit,
}: ChangePasswordDialogProps) {
  const { t } = useTranslation()
  const formSchema = createPasswordFormSchema(t)
  const { message } = useToast()
  const form = useForm<PasswordDialogFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: DEFAULT_PASSWORD_FORM,
    mode: 'onChange',
  })

  const { loading, getData: changePassword } = useRequest({
    api: currentSysUserUpdatePwdPost,
    immediate: false,
  })

  useEffect(() => {
    if (!open) return
    form.reset(DEFAULT_PASSWORD_FORM)
  }, [form, open])

  /**
   * 提交修改密码表单。
   * @param formData 表单数据。
   * @returns Promise<void>。
   * @throws 当密码加密或接口请求失败时会抛出异常。
   */
  async function handlePasswordSubmit(
    formData: PasswordDialogFormValues
  ): Promise<void> {
    const [oldPassword, password] = await Promise.all([
      handleEncryptByMd5(formData.oldPassword),
      handleEncryptByMd5(formData.newPassword),
    ])
    const payload = currentSysUserUpdatePwdPostBody.parse({
      oldPassword,
      password,
    })
    await changePassword(payload)
    message({
      title: t('common.success'),
      type: 'success',
    })
    onSubmit?.()
  }

  return (
    <DialogComp
      open={open}
      setOpen={onOpenChange}
      title={t('page.userCenter.passwordDialogTitle')}
      footer={false}
      className='w-[calc(100vw-24px)] max-w-[460px] sm:max-w-[460px]'
      boxClassName='px-4 py-5 sm:px-6'
    >
        <Form {...form}>
          <form
            className='space-y-4'
            onSubmit={form.handleSubmit(handlePasswordSubmit)}
          >
            <FormField
              control={form.control}
              name='oldPassword'
              render={({ field }) => (
                <FormItem className='space-y-2'>
                  <FormLabel>{t('page.userCenter.passwordOld')}</FormLabel>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      autoComplete='current-password'
                      placeholder={t('page.userCenter.passwordOldPlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='newPassword'
              render={({ field }) => (
                <FormItem className='space-y-2'>
                  <FormLabel>{t('page.userCenter.passwordNew')}</FormLabel>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      autoComplete='new-password'
                      placeholder={t('page.userCenter.passwordNewPlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='confirmPassword'
              render={({ field }) => (
                <FormItem className='space-y-2'>
                  <FormLabel>{t('page.userCenter.passwordConfirm')}</FormLabel>
                  <FormControl>
                    <PasswordInput
                      {...field}
                      autoComplete='new-password'
                      placeholder={t('page.userCenter.passwordConfirmPlaceholder')}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='flex flex-col justify-end gap-2 sm:flex-row'>
              <Button
                type='button'
                variant='outline'
                onClick={() => onOpenChange(false)}
                className='w-full sm:w-auto'
              >
                {t('common.cancel')}
              </Button>
              <Button
                type='submit'
                disabled={loading || !form.formState.isValid}
                className='w-full sm:w-auto'
              >
                {t('common.confirm')}
              </Button>
            </div>
          </form>
        </Form>
    </DialogComp>
  )
}
