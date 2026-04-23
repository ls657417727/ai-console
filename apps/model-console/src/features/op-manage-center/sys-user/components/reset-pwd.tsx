
import { useToast } from "@/hooks/use-toast";

import { forwardRef, useImperativeHandle, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { handleEncryptByMd5 } from "@/lib/loginPwdEncrypt";
import DialogComp from "@/components/common/dialog";
import { PasswordInput } from "@/components/common/password-input";
import { sysUserUpdatePwdPost, sysUserUpdatePwdPostBody } from "@/servers";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormMessage,
  FormRequiredLabel,
} from '@gce/ui'
import { useForm } from 'react-hook-form';
import { passwordRegex } from "./user-operate-dialog";
const DEFAULT_FORM: Record<string, any> = {
  id: '',
  password: '',
};
// @ts-ignore
const ResetPwd = forwardRef(({ onChange }, ref) => {
  // pageType渲染的页面类型
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { message } = useToast();
  const initForm = () => {
    return { ...DEFAULT_FORM }
  }
  const formSchema = sysUserUpdatePwdPostBody.extend({
    "password": z.string().min(8, t('page.system.innerUser.form.resetPwd')).refine((value) => {
      return passwordRegex.test(value)
    }, { error: t('page.system.innerUser.form.resetPwd') }),
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setOpen(true);
      form.setValue('id', item.id)
    }
  }));
  useEffect(() => {
    !open && form.reset()
  }, [open])
  const handleSubmit = async (formData: FormValues) => {
    setLoading(true)
    const pwd = await handleEncryptByMd5(formData.password)
    const params = {
      id: formData.id,
      password: pwd
    }
    const { error } = await sysUserUpdatePwdPost(params)
    if (!error) {
      message({
        description: t('common.updateSuccess'),
        variant: 'success'
      })
      setOpen(false)
    }
    setLoading(false);
  };

  return (
    <DialogComp loading={loading} className="w-[400px]" title={t('page.system.modifyPwd')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>
      <Form {...form}>
        <FormField control={form.control} name='password' render={({ field }) => (
          <FormItem>
            <FormRequiredLabel>{t('page.login.newPassword')}</FormRequiredLabel>
            <FormControl>
              <PasswordInput  {...field} placeholder={t('page.system.innerUser.pleaseNewPassword')}></PasswordInput>
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />
      </Form>
    </DialogComp>
  );
});

export default ResetPwd;
