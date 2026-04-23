import { useContext, useEffect, useState } from "react";
import { pageTypeContext, type pageTypeContextType } from "./context";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { sysMenuTreeGet, spaceRoleCreateRolePost, spaceRoleByIdDetailGet, spaceRoleUpdateRolePost } from "@/servers";
import z from "zod";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { useToast } from "@/hooks/use-toast";
import { TableLayout } from "@/components/table/table-layout";
import BreadcrumbComp from "@/components/breadcrumb";
import {
  Form, FormControl, FormField,
  FormItem, FormMessage,
  FormRequiredLabel, Input, Button, Tabs, TabsContent, TabsList, TabsTrigger
} from '@gce/ui'

import Tree from "@/components/tree";
import SectionTitle from "@gce/ui/custom/section-title";
import { SearchInput } from "@/components/common/input-search";
import SpaceRoleTableAuth from "./table-auth";
import { is } from "date-fns/locale";
import SvgIcon from "@/components/common/svg-icon";
import { ViewLayout } from "@/components/layout/view-layout";
import FixedActionBar from "@/components/common/fixed-action-bar";
import { zodResolver } from "@hookform/resolvers/zod";
export default function SpaceRoleOperate() {
  const navigate = useNavigate()
  // pageType渲染的页面类型
  const { pageType, spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemRole = pageType === 'systemSpaceRole';
  const currentUrl = isBuildInSystemRole ? '/_authenticated/inner-space-role/add' : '/_authenticated/space/role/add'
  const backUrl = isBuildInSystemRole ? '/inner-space-role' : '/space/role'
  const { id: formId } = useSearch({ from: currentUrl })
  const { t, i18n } = useTranslation()
  const buildInIds = ['4', '5', '6', '7'] //系统固定的空间角色ids
  const roleTypeTips: Record<number | string, string> = {
    // 空间所有者 4  空间管理员5 空间查看6 空间开发7
    4: t('page.space.role.aller'),
    5: t('page.space.role.aller'),
    6: t('page.space.role.shower'),
    7: t('page.space.role.developer')
  }
  const [loading, setLoading] = useState(false);
  const breadcrumbList = [
    { name: isBuildInSystemRole ? t('page.space.innerSpaceRoleManage') : t('page.space.spaceRoleManage'), to: backUrl },
    { name: formId ? t('page.space.editRole') : t('page.system.innerRole.addRole'), to: currentUrl.replaceAll('/_authenticated', '') },
  ]
  useEffect(() => {
    form.clearErrors() // 监听国际化
  }, [i18n.language])
  const initForm = () => {



    // 使用 schema 默认值作为基础
    return {
      roleId: formId || undefined,
      "roleName": "",
      "menuIds": [],
      sort: 0,
      spaceId: spaceId ? String(spaceId) : undefined, //空间id
      "isSystemInternal": isBuildInSystemRole, // 1系统内置  ,2自定义角色
      isModelRoleAll: false, modelRoles: [], //模型
      isDatasetRoleAll: false, datasetRoles: [], //数据集
      isModelFineTuningRoleAll: false, modelFineTuningRoles: [], //模型微调
      isModelDistillationRoleAll: false, modelDistillationRoles: [], //模型分馏
      isModelInferenceRoleAll: false, modelInferenceRoles: [], //模型推断
      isModelEvaluationRoleAll: false, modelEvaluationRoles: [], //模型评测
    } as FormValues
  };
  // const formSchema = spaceRoleCreateRolePostBody.extend({
  //   "id": z.string(),
  //   "roleName": z.string().min(1, t('page.system.innerRole.form.name')),
  //   "menuIds": z.array(z.string()),
  // })
  const spaceRoleCreateRolePostBody = z.object({
    roleName: z.string(),
    menuIds: z.array(z.string()).optional(),

    sort: z.number(),
    isSystemInternal: z.boolean(),
    spaceId: z.string().optional(),
    modelRoles: z
      .array(
        z
          .object({
            dataId: z.string().describe('资源ID'),
            roleTypes: z
              .array(z.number().describe('权限类型列表'))

              .describe('权限类型列表'),
          })
          .describe('角色资源权限配置项')
      )
      .optional()
      .describe('模型资源权限'),
    isModelRoleAll: z.boolean().optional().describe('模型资源是否全选'),
    datasetRoles: z
      .array(
        z
          .object({
            dataId: z.string().describe('资源ID'),
            roleTypes: z
              .array(z.number().describe('权限类型列表'))

              .describe('权限类型列表'),
          })
          .describe('角色资源权限配置项')
      )
      .optional()
      .describe('数据集资源权限'),
    isDatasetRoleAll: z.boolean().optional().describe('数据集资源是否全选'),
    modelFineTuningRoles: z
      .array(
        z
          .object({
            dataId: z.string().describe('资源ID'),
            roleTypes: z
              .array(z.number().describe('权限类型列表'))

              .describe('权限类型列表'),
          })
          .describe('角色资源权限配置项')
      )
      .optional()
      .describe('模型微调资源权限'),
    isModelFineTuningRoleAll: z
      .boolean()
      .optional()
      .describe('模型微调资源是否全选'),
    modelDistillationRoles: z
      .array(
        z
          .object({
            dataId: z.string().describe('资源ID'),
            roleTypes: z
              .array(z.number().describe('权限类型列表'))

              .describe('权限类型列表'),
          })
          .describe('角色资源权限配置项')
      )
      .optional()
      .describe('模型蒸馏资源权限'),
    isModelDistillationRoleAll: z
      .boolean()
      .optional()
      .describe('模型蒸馏资源是否全选'),
    modelInferenceRoles: z
      .array(
        z
          .object({
            dataId: z.string().describe('资源ID'),
            roleTypes: z
              .array(z.number().describe('权限类型列表'))

              .describe('权限类型列表'),
          })
          .describe('角色资源权限配置项')
      )
      .optional()
      .describe('模型推理资源权限'),
    isModelInferenceRoleAll: z
      .boolean()
      .optional()
      .describe('模型推理资源是否全选'),
    modelEvaluationRoles: z
      .array(
        z
          .object({
            dataId: z.string().describe('资源ID'),
            roleTypes: z
              .array(z.number().describe('权限类型列表'))

              .describe('权限类型列表'),
          })
          .describe('角色资源权限配置项')
      )
      .optional()
      .describe('模型评测资源权限'),
    isModelEvaluationRoleAll: z
      .boolean()
      .optional()
      .describe('模型评测资源是否全选'),
  })
  const formSchema = spaceRoleCreateRolePostBody.extend({
    "roleId": z.string().optional(),
    "roleName": z.string().min(1, t('page.system.innerRole.form.name')),
    // "menuIds": z.array(z.string()).optional(),
    // "sort": z.number().min(0).optional(),
    // "isSystemInternal": z.boolean()
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any, //py的类型有问题，暂时any
    defaultValues: {
      ...initForm()
    },
  })
  const [menuIds, roleName,
    isModelRoleAll, modelRoles, //模型
    isDatasetRoleAll, datasetRoles, //数据集
    isModelFineTuningRoleAll, modelFineTuningRoles, //模型微调
    isModelDistillationRoleAll, modelDistillationRoles, //模型分馏
    isModelInferenceRoleAll, modelInferenceRoles, //模型推断
    isModelEvaluationRoleAll, modelEvaluationRoles, //模型评测
  ] = form.watch(['menuIds', "roleName",
    'isModelRoleAll', 'modelRoles', //模型
    'isDatasetRoleAll', 'datasetRoles',//数据集
    'isModelFineTuningRoleAll', 'modelFineTuningRoles', //模型微调
    'isModelDistillationRoleAll', 'modelDistillationRoles', //模型分馏
    'isModelInferenceRoleAll', 'modelInferenceRoles', //模型推断
    'isModelEvaluationRoleAll', 'modelEvaluationRoles', //模型评测
  ])
  const { message } = useToast();
  // const [expandedKeys, setExpandedKeys] = useState<any[]>([])
  const [menuList, setMenuList] = useState<any[]>([])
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
          className="max-h-[400px] overflow-auto"
          treeData={menuList}
          fieldNames={{ key: 'id', title: 'name', children: 'children' }}
          checkable
          // defaultCheckedKeys={menuIds}
          defaultExpandedAll
          checkedKeys={(menuIds || []) as string[]}
          onCheck={(checkedKes, info) => { onMenuCheckChange(checkedKes, info as any) }}
        // onExpand={(checkedKes, info) => { onMenuExpand(checkedKes, info as any) }}
        // defaultExpandedKeys={expandedKeys}
        />
      </div>
    },
    {
      label: '模型授权',
      key: 'model',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={2}
        checked={isModelRoleAll || false}
        selectDatas={modelRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isModelRoleAll', allVal, 'modelRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: '数据集授权',
      key: 'dataset',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={3}
        checked={isDatasetRoleAll || false}
        selectDatas={datasetRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isDatasetRoleAll', allVal, 'datasetRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: '模型微调',
      key: 'model-fine-tuning',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={4}
        checked={isModelFineTuningRoleAll || false}
        selectDatas={modelFineTuningRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isModelFineTuningRoleAll', allVal, 'modelFineTuningRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: '模型蒸馏',
      key: 'model-distillation',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={5}
        checked={isModelDistillationRoleAll || false}
        selectDatas={modelDistillationRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isModelDistillationRoleAll', allVal, 'modelDistillationRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: '模型推理',
      key: 'model-reasoning',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={6}
        checked={isModelInferenceRoleAll || false}
        selectDatas={modelInferenceRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isModelInferenceRoleAll', allVal, 'modelInferenceRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: '模型评测',
      key: 'model-evaluation',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={7}
        checked={isModelEvaluationRoleAll || false}
        selectDatas={modelEvaluationRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isModelEvaluationRoleAll', allVal, 'modelEvaluationRoles', enableVal)
        }}></SpaceRoleTableAuth>
    }
  ].filter((item) => {
    if (isBuildInSystemRole) {
      return item.key === 'menu'
    }
    return true
  })
  const onChange = (allKey: string, allVal: boolean, formKey: string, enableVal: any[]) => {
    form.setValue(allKey as keyof FormValues, allVal);
    form.setValue(formKey as keyof FormValues, enableVal);
  }
  // 获取菜单列表
  const getMenuList = async () => {
    const { error, data } = await sysMenuTreeGet({
      parentId: '78414dd819507df6cd7f1bd7638698d9', //空间菜单
      querySysCenterMenu: false as any,
    }) // spaceSpaceGetSpaceResourcesMenuGet
    if (!error) {
      setMenuList(data?.content || [])
    }
  }
  const onMenuCheckChange = (...rest: any) => {
    form.setValue('menuIds', rest[0]);
  }
  const getRoleAccessList = async (id: string | number | undefined = formId) => {
    if (!id) return
    const { error, data } = await spaceRoleByIdDetailGet(id as any)
    if (!error) {
      const result: Record<string, any> = {}
      for (const [key, value] of Object.entries(initForm())) {
        const k: string = key as string
        result[k] = (data as any)?.[k] ?? value
      }
      form.reset(result)
    }
  }
  useEffect(() => {
    if (formId) {
      getRoleAccessList()
    }
    getMenuList()
  }, [])

  const back = () => {
    navigate({
      to: backUrl
    })
  }
  // useEffect(() => {
  //   console.log(form.formState.errors)
  // },[form.formState.errors])
  const handleSubmit = async (data: FormValues) => {
    const roleId = formId || undefined
    const params = {
      ...data,
      roleId: formId as any
    }
    const finishSuccessful = () => {
      message({
        variant: 'success',
        description: roleId ? t('common.editSuccess') : t('common.createSuccess')
      });
      back?.();
    }
    setLoading(true)
    const { error } = roleId ? await spaceRoleUpdateRolePost(params) : await spaceRoleCreateRolePost(params as any);
    if (!error) {
      finishSuccessful()
    }
    setLoading(false)
  };
  return <ViewLayout
    // loading={loading}
    // className="h-[calc(100vh-104px)]"
    header={
      <BreadcrumbComp className="mb-4" backUrl={backUrl} list={breadcrumbList}></BreadcrumbComp>
    }>
    <div className='mb-20'>
      <Form {...form}>
        <div className="w-[70%] min-w-[500px]">
          <FormField
            control={form.control}
            name='roleName'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel >{t('page.system.innerRole.name')}</FormRequiredLabel>
                <FormControl>
                  <Input boxClassName="w-[300px]" placeholder={t('page.system.innerRole.form.name')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormItem>
            <SectionTitle>{t('page.system.innerRole.form.authTitle')}</SectionTitle>

            {isBuildInSystemRole && <div className='flex items-center gap-2'>
              <SvgIcon size={24} name='info-tip'></SvgIcon>
              {formId &&
                <span className='text-text-regular'>
                  {roleName && <span>
                    {roleName + ': '}
                  </span>}
                  {roleTypeTips[formId] || '-'}</span>
              }
            </div>}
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
        </div>
      </Form>
    </div>
    {/* <div className="mt-4 flex gap-2 items-center justify-center ">
      <Button variant={'outline'} onClick={() => { back() }}>{t('common.cancel')}</Button>
      <Button variant={'default'} onClick={form.handleSubmit(handleSubmit)}>{t('common.submit')}</Button>
    </div> */}
    <FixedActionBar>
      <Button
        size="sm"
        variant="outline"
        onClick={() => back()}
      >
        {t('common.cancel')}
      </Button>
      <Button size="sm" onClick={form.handleSubmit(handleSubmit)}>
        {t('common.submit')}
      </Button>
    </FixedActionBar>
  </ViewLayout>
}
