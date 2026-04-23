import { useToast } from "@/hooks/use-toast";
import { forwardRef, useImperativeHandle, useState, useContext, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { pageTypeContext, type pageTypeContextType } from "./context";
import Tree from "@/components/tree";
import DrillingTree from "@/components/drilling-tree";
import DialogComp from "@/components/common/dialog";
import { orgOrgTreeGet, roleAddPost, roleByIdGet, roleUpdatePost, sysMenuTreeGet, type RoleCreateReqDTO } from "@/servers";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormMessage,
  FormRequiredLabel,
  Input, Label, RadioGroup, RadioGroupItem, Tabs, TabsContent, TabsList, TabsTrigger
} from '@gce/ui'
import { useForm } from 'react-hook-form';
import SectionTitle from "@gce/ui/custom/section-title";
import { SearchInput } from "@/components/common/input-search";
type FormModel = RoleCreateReqDTO & {
  id: string;
}

const CreateRole = forwardRef(({ onChange }: any, ref) => {

  // pageType渲染的页面类型
  const { pageType, togglepageType } = useContext<pageTypeContextType>(pageTypeContext);
  const { t } = useTranslation()
  const isBuildInSystemRole = pageType === 'system';
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const initForm = () => {
    return {
      id: "",
      "name": "",
      "description": "",
      "status": 1,
      "menuIds": [],
      "dataPermission": 3,
      "dataPermissions": [],
      "roleClassification": isBuildInSystemRole ? 1 : 2, // 1系统内置  ,2自定义角色
    } as FormModel
  };
  // 菜单半选状态
  const [menuHalfChecks, setMenuHalfChecks] = useState<string[]>([])
  const formSchema = z.object({
    "id": z.string(),
    "name": z.string().min(1, t('page.system.innerRole.form.name')),
    "description": z.string().optional(),
    "status": z.number(),
    "menuIds": z.array(z.string()),

    "dataPermission": z.number().optional(),
    "dataPermissions": z.array(z.string()).optional(),
    "roleClassification": z.number(), // 1系统内置  ,2自定义角色
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const [formId, dataPermission, dataPermissions, menuIds, roleStatus] = form.watch(['id', 'dataPermission', 'dataPermissions', 'menuIds', 'status']); //表单值对象可享应的
  const { message } = useToast();
  // const [expandedKeys, setExpandedKeys] = useState<any[]>([])
  const [isEdit, setIsEdit] = useState(false);
  const [menuList, setMenuList] = useState<any[]>([])
  // 菜单列表
  const getMenuList = async () => {
    const { error, data } = await sysMenuTreeGet({
      querySysCenterMenu: false as any
    })
    if (!error) {
      setMenuList(data?.content || [])
    }
  }
  const onMenuCheckChange = (...rest: any) => {
    form.setValue('menuIds', rest[0]);
  }
  const onOrgCheckChange = (...rest: string[][]) => {
    form.setValue('dataPermissions', rest[0]);
  }
  const handleRadioChange = (val: string) => {
    form.setValue('dataPermission', Number(val))
  }
  const getRoleAccessList = async (id: string = formId) => {
    const { error, data } = await roleByIdGet(id)
    if (!error) {
      const result: Record<string, any> = {}
      for (const [key, value] of Object.entries(initForm())) {
        const k = key as keyof FormModel
        result[k] = (data as FormModel)?.[k] ?? value
      }
      form.reset(result)
    }
  }
  useImperativeHandle(ref, () => ({
    open(item?: FormModel) {
      if (item) {
        getRoleAccessList(item.id);
      }
      setIsEdit(item ? true : false);
      setOpen(true);
      form.reset({ ...initForm(), ...item })
      getMenuList()

    }
  }));

  const handleSubmit = async (data: FormValues) => {
    const roleId = formId || undefined
    const params = {
      ...data,
      menuIds: [...data.menuIds, ...menuHalfChecks] //拼接半选状态
    }
    const finishSuccessful = () => {
      message({
        variant: 'success',
        description: roleId ? t('common.editSuccess') : t('common.createSuccess')
      });
      setOpen(false);
      onChange?.();
    }
    setLoading(true)
    const { error } = roleId ? await roleUpdatePost(params) : await roleAddPost(params);
    if (!error) {
      finishSuccessful()
    }
    setLoading(false)
  };
  // 自定义树型请求
  const drillingTreeRequest = useMemo(() => {
    return {
      responsePath: 'data',
      params: {},
      httpFn(params: any) {
        return orgOrgTreeGet(params)
      }
    }
  }, [])
  const [treeSearchValue, setTreeSearchValue] = useState('')
  const tabList = [
    // 不需要处理半选状态，后端列表已处理
    {
      label: t('page.space.menuAuthorization'),
      key: 'menu',
      components: <div className="flex-col flex gap-4">
        <div className="mt-4">
          <SearchInput value={treeSearchValue} placeholder={t('common.pleaseInput')} onChange={(e) => setTreeSearchValue(e.target.value)}></SearchInput>
        </div>
        <Tree
          searchValue={treeSearchValue}
          className="max-h-[350px] overflow-auto"
          treeData={menuList}
          fieldNames={{ key: 'id', title: 'name', children: 'children' }}
          checkable
          defaultExpandedAll
          checkedKeys={menuIds}
          onCheck={(checkedKes, info) => { onMenuCheckChange(checkedKes, info as any) }}
        />
      </div>
    },
    {
      label: t('page.space.orgAuthorization'),
      key: 'org',
      components: <div className="w-[642px]">
        <FormItem>
          <RadioGroup
            value={dataPermission?.toString()}
            className={`p-[2px]`}
            onValueChange={handleRadioChange}
            name='dataPermissions'
          >
            <div className="flex items-center gap-x-6">
              <div className="flex items-center gap-x-2">
                <RadioGroupItem value='3' id="custom" />
                <Label htmlFor="custom">{t('common.custom')}</Label>
              </div>
              <div className="flex items-center gap-x-2">
                <RadioGroupItem value='2' id="orgAndChildOrg" />
                <Label htmlFor="orgAndChildOrg">{t('page.system.innerRole.form.ben-ren-suo-zai-bu-men-ji-zi-bu-men')}</Label>
              </div>
              <div className="flex items-center gap-x-2">
                <RadioGroupItem value='1' id="myOrg" />
                <Label htmlFor="myOrg">{t('page.system.innerRole.form.ben-ren-suo-zai-bu-men')}</Label>
              </div>
              <div className="flex items-center gap-x-2">
                <RadioGroupItem value='0' id="allOrg" />
                <Label htmlFor="allOrg">{t('page.system.innerRole.form.suo-you-bu-men')}</Label>
              </div>
            </div>
          </RadioGroup>
        </FormItem>
        <DrillingTree className={`${dataPermission === 3 ? '' : 'hidden'} w-full`} checkStrictly={false} height={220}
          fields={{
            value: 'id',
            label: 'name',
            showValue: 'sourceUserId',
            children: 'children',
            virtualOrg: (item) => item.physical === false ? '[虚] ' : ''
          }}
          cacheKey="cacheOrgTree"
          treeRequest={drillingTreeRequest}
          isOrgFn={(node) => true}
          selectedData={dataPermissions} onChange={onOrgCheckChange} mode={3} />
      </div>
    },
  ]

  return (
    <DialogComp loading={loading} className="max-h-[70vh] w-[708px]" title={isEdit ? t('pag.system.innerRole.eidtRole') : t('page.system.innerRole.addRole')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>

      <Form {...form}>
        <FormField
          control={form.control}
          name='name'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('page.system.innerRole.name')}</FormRequiredLabel>
              <FormControl>
                <Input placeholder={t('page.system.innerRole.form.name')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormItem>
          <SectionTitle>{t('page.system.innerRole.form.authTitle')}</SectionTitle>
          <Tabs defaultValue={tabList[0].key} >
            <TabsList>
              {tabList.map(item => (
                <TabsTrigger className="text-base" key={item.key} value={item.key}>{item.label}</TabsTrigger>
              ))}
            </TabsList>
            {tabList.map(item => (
              <TabsContent className="text-sm" key={item.key} value={item.key}>
                {item.components}
              </TabsContent>
            ))}
          </Tabs>
        </FormItem>
      </Form>
    </DialogComp>
  );
});

export default CreateRole;
