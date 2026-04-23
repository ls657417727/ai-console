
import { useToast } from "@/hooks/use-toast";
import { forwardRef, useImperativeHandle, useState, useContext, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { pageTypeContext, type pageTypeContextType } from "./context";
import DrillingTree from "@/components/drilling-tree";
import SelectMulti from "@/components/select/multi-select";
import { orgOrgUserTreeGet, roleListGet, sysUserAddSystemUserPost, sysUserAddSystemUserPostBody } from "@/servers";
import DialogComp from "@/components/common/dialog";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormMessage,
  FormRequiredLabel,
} from '@gce/ui'
import { useForm, } from 'react-hook-form';
import { plaftFormManageId } from "./user-operate-dialog";
const DEFAULT_FORM: Record<string, any> & {
  sourceUserIds: string[]
} = {
  roleIds: [],
  sourceUserIds: []
};
// @ts-ignore
const CreateUserByStudId = forwardRef(({ onChange }: any, ref) => {
  // pageType渲染的页面类型
  const { pageType } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemUser = pageType === 'system'
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const initForm = () => {
    return { ...DEFAULT_FORM }
  }
  const formSchema = sysUserAddSystemUserPostBody.extend({
    "roleIds": z.array(z.string()).min(1, (t('page.system.innerRole.selectRole'))),
    "sourceUserIds": z.array(z.string()).min(1, (t('page.system.innerUser.selectUserByStudent'))),
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const [roleIds] = form.watch(['roleIds'])
  const [roleList, setRoleList] = useState<any[]>([])
  const drillingTreeRequest = useMemo(() => {
    return {
      responsePath: 'data',
      params: {},
      httpFn(params: any) {
        return orgOrgUserTreeGet(params)
      }
    }
  }, [])
  const { message } = useToast();

  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setOpen(true);
      form.reset()
      roleList.length === 0 && getBuildInRoleList()
    }
  }));
  const getBuildInRoleList = async () => {
    const { error, data } = await roleListGet()
    if (!error) {
      if (isBuildInSystemUser) {
        // 平台管理员
        setRoleList((data?.content || [])?.filter((item) => item.id === plaftFormManageId))

      } else {
        setRoleList((data?.content || [])?.filter((item) => item.id !== plaftFormManageId))
      }
      // setRoleList(data?.content || [])
    }
  }

  const handleSubmit = async (formData: FormValues) => {
    const params = {
      ...formData,
    }
    setLoading(true)
    const { error } = await sysUserAddSystemUserPost(params)
    if (!error) {
      message({
        variant: 'success',
        description: t('common.createSuccess')
      });
      onChange?.();
      setOpen(false)
    }
    setLoading(false)

  };
  const onTreeChange = (checkedKeys: string[]) => {
    form.setValue('sourceUserIds', checkedKeys)
  }
  return <DialogComp className="max-h-[70vh] w-[680px]" loading={loading} open={open} setOpen={setOpen} title={t('page.system.innerUser.form.addUserBystdId')} onSubmit={form.handleSubmit(handleSubmit)}>
    <Form {...form}>
      <FormField control={form.control} name='roleIds' render={({ field }) => (
        <FormItem>
          <FormRequiredLabel>{t('page.system.innerRole.role')}</FormRequiredLabel>
          <FormControl>
            <SelectMulti
              value={roleIds || []}
              placeholder={t('page.system.innerRole.selectRole')}
              options={roleList.map((item) => {
                return { value: item.id, label: item.name }
              })}
              onValueChange={(val) => field.onChange(val || [] as string[])}
            >
            </SelectMulti>
          </FormControl>
          <FormMessage />
        </FormItem>
      )} />
      <FormField control={form.control} name='sourceUserIds' render={({ field }) => (
        <FormItem>
          <FormRequiredLabel>{t('page.system.innerUser.batchAddUserByStudenID')}</FormRequiredLabel>
          <FormControl>
            <DrillingTree
              className=""
              cacheKey='cacheOrgAndUserTree'
              virtualOrg={false}
              itemSize={50}
              treeRequest={drillingTreeRequest}
              isOrgFn={node => {
                return [1].includes(node?.dataType)
              }}
              height={280}
              checkStrictly={false}
              mode={4}
              fields={{
                value: 'id',
                showValue: 'showValue',
                children: 'children',
                label: 'name',
                virtualOrg: (item) => item.physical === false ? t('components.drillingTree.xu') : ''
              }}
              onChange={onTreeChange}
              disabledFn={(data) => data.select === false} //不可选
            ></DrillingTree>
          </FormControl>
          <FormMessage />
        </FormItem>
      )} />
    </Form>
  </DialogComp>
});

export default CreateUserByStudId;
