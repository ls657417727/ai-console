import { useToast } from "@/hooks/use-toast";

import { forwardRef, useContext, useMemo, useState, useImperativeHandle, } from "react";
import { useTranslation } from "react-i18next";
import { pageTypeContext, type pageTypeContextType } from "../context";
import DialogComp from "@/components/common/dialog";
import { spaceSpaceDeleteSpacePost, spaceSpaceGetPersonSpaceGet } from "@/servers";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormLabel, FormMessage,
  FormRequiredLabel,
  Input
} from '@gce/ui'
import { useForm } from 'react-hook-form';
import SectionTitle from "@gce/ui/custom/section-title";
import { useAuth } from "@/context/auth-provider";
import { useQueryClient } from "@tanstack/react-query";
import { refreshUserSpaceCache } from "@/lib/space-cache";

const DeleteSpaceDialog = forwardRef(({ onChange }: any, ref) => {

  // pageType渲染的页面类型
  const { spaceId, spaceDetails } = useContext<pageTypeContextType>(pageTypeContext);
  const spaceName = spaceDetails?.name || spaceDetails?.name || 'noName'
  const queryClient = useQueryClient();
  const { changeActiveSpace } = useAuth()
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const initForm = () => {
    return {
      spaceId: "",
      confirmText: '',
    }
  };
  const formSchema = z.object({
    "spaceId": z.string(),
    "confirmText": z.string().min(1, t('page.space.PleaseInputSpaceNameToDelete'))
  }).refine(
    (data) => data.confirmText === spaceName,
    {
      message: `${t('page.space.pleaseInputAllSpaceName')}：${spaceName}`,
      path: ['confirmText'],
    }
  );
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const [formId, confirmText] = form.watch(['spaceId', 'confirmText'])
  const { message } = useToast();

  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setOpen(true);
      form.reset({ ...initForm(), ...item })
    }
  }));

  const handleSubmit = async (data: FormValues) => {
    const params = {
      space_id: spaceId,
    }
    const finishSuccessful = async () => {
      message({
        variant: 'success',
        description: t('common.deleteSuccess')
      });
      setOpen(false);
      onChange?.();

      const personRes = await spaceSpaceGetPersonSpaceGet()
      let personSpaceId = !personRes.error ? personRes.data?.id : undefined

      const spaceRes = await refreshUserSpaceCache(queryClient)
      if (spaceRes.error) {
        message({
          description: t('common.loadFailed') || '获取空间列表失败',
          variant: 'warning',
        })
      }

      if (!personSpaceId) {
        personSpaceId = spaceRes.data?.content?.find((item) => item.type === 1)?.id
      }

      if (personSpaceId) {
        // 跳转到个人空间
        changeActiveSpace(personSpaceId, true);
      };
    }
    setLoading(true)
    const { error } = await spaceSpaceDeleteSpacePost(params)
    if (!error) {
      finishSuccessful()
    }
    setLoading(false)
  };


  return (
    <DialogComp loading={loading} className="max-h-[70vh] w-[470px]" title={t('page.space.deleteSpaceTip')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>
      <SectionTitle>{t('page.space.deleteSpaceDesc')}</SectionTitle>
      <Form {...form}>
        <FormField
          control={form.control}
          name="confirmText"
          render={({ field }) => (
            (
              <FormItem>
                <FormRequiredLabel >{t('page.space.currentSpaceName')}：{spaceName}</FormRequiredLabel>
                <FormControl>
                  <Input {...field} placeholder={t('page.space.PleaseInputSpaceNameToDelete')}></Input>
                </FormControl>
                <FormMessage></FormMessage>
              </FormItem>
            )
          )}
        />

      </Form>
    </DialogComp>
  );
});

export default DeleteSpaceDialog;
