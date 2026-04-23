import { useToast } from "@/hooks/use-toast";

import { forwardRef, useContext, useMemo, useState, useImperativeHandle, } from "react";
import { useTranslation } from "react-i18next";
import { pageTypeContext, type pageTypeContextType } from "../context";
import Tree from "@/components/tree";
import DrillingTree from "@/components/drilling-tree";
import DialogComp from "@/components/common/dialog";
import { orgOrgUserTreeGet, roleOrgUserTreeGet, roleRelationUserGet, roleUpdateBindPost, spaceSpaceAddManagerPost, spaceSpaceSpaceManageMemberIdsGet, type RoleCreateReqDTO } from "@/servers";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormLabel, FormMessage,
  FormRequiredLabel
} from '@gce/ui'
import { useForm } from 'react-hook-form';
import SectionTitle from "@gce/ui/custom/section-title";
import OrgTree from "@/features/system/org-tree";
import SystemUserDrillingTree from "../drilling-tree/system-user-drilling-tree";
import Loading from "@/components/common/loading";

const SetManagerDialog = forwardRef(({ onChange }: any, ref) => {

  // pageType渲染的页面类型
  const { spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const initForm = () => {
    return {
      spaceId: "",
      userIds: []
    }
  };
  const formSchema = z.object({
    "spaceId": z.string(),
    "userIds": z.array(z.string()).optional(),
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const [formId, userIds] = form.watch(['spaceId', 'userIds'])
  const { message } = useToast();
  const onOrgCheckChange = (...rest: string[][]) => {
    form.setValue('userIds', rest[0]);
  }
  const [loading, setLoading] = useState(false);
  const [loading1, setLoading1] = useState(false);
  const getDetails = async () => {
    if (!spaceId) return
    setLoading1(true)
    const { error, data } = await spaceSpaceSpaceManageMemberIdsGet({
      space_id: spaceId
    })
    setLoading1(false)
    if (!error) {
      form.setValue('userIds', data || [])
    }

  }
  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setOpen(true);
      form.reset({ ...initForm(), ...item })
      getDetails()
    }
  }));

  const handleSubmit = async (data: FormValues) => {
    if (userIds?.length === 0) {
      return message({
        type: 'warning',
        title: t('page.space.PleaseSelectSpaceAdminUser')
      })
    }
    const params = {
      spaceId,
      systemUserIds: userIds || [],
      orgUserIds: [],
    } as any
    setLoading(true)
    const finishSuccessful = () => {
      message({
        variant: 'success',
        description: t('common.saveSuccess')
      });
      setOpen(false);
      onChange?.();
    }
    const { error } = await spaceSpaceAddManagerPost(params)
    if (!error) {
      finishSuccessful()
    }
    setLoading(false)
  };
  return (
    <DialogComp loading={loading} className="max-h-[70vh] w-[850px]" title={t('page.space.setAdmin')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>
      <SectionTitle>{t('page.space.PleaseSelectSpaceAdminUser')}：</SectionTitle>
      <Form  {...form}>
        <FormItem>
          <SystemUserDrillingTree selectedData={userIds} onChange={onOrgCheckChange}></SystemUserDrillingTree>
        </FormItem>
      </Form>
      <Loading loading={loading1}></Loading>
    </DialogComp>
  );
});

export default SetManagerDialog;
