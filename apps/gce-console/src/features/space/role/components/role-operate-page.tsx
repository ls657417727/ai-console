import { useContext, useEffect, useState } from "react";
import { pageTypeContext, type pageTypeContextType } from "./context";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { sysMenuTreeGet, sysRolesCreateRolePost, sysRolesByPkDetailGet, sysRolesUpdateRolePost } from "@/servers";
import z from "zod";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
export default function SpaceRoleOperate() {
  const navigate = useNavigate()
  // pageType渲染的页面类型
  const { pageType, spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemRole = pageType === 'systemSpaceRole';
  const currentUrl = isBuildInSystemRole ? '/_authenticated/inner-space-role/add' : '/_authenticated/space/role/add'
  const backUrl = isBuildInSystemRole ? '/inner-space-role' : '/space/role'
  const { id: formId } = useSearch({ from: currentUrl })
  const { t, i18n } = useTranslation()
  const buildInIds = [4, 5, 6, 7] //系统固定的空间角色ids
  const roleTypeTips: Record<number, string> = {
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
      spaceId: spaceId ? Number(spaceId) : undefined, //空间id
      "isSystemInternal": isBuildInSystemRole, // 1系统内置  ,2自定义角色
      isDatabaseRoleAll: false,
      databaseRoles: [],

      isToolRoleAll: false,
      toolRoles: [],

      isKnowledgeRoleAll: false,
      knowledgeRoles: [],

      isWorkFlowRoleAll: false,
      workFlowRoles: [],

      isSkillRoleAll: false,
      skillRoles: [],

      isApplicationRoleAll: false,
      applicationRoles: [],

      isPromptRoleAll: false,
      promptRoles: []
    } as FormValues
  };
  // const formSchema = sysRolesCreateRolePostBody.extend({
  //   "id": z.string(),
  //   "roleName": z.string().min(1, t('page.system.innerRole.form.name')),
  //   "menuIds": z.array(z.string()),
  // })
  const sysRolesCreateRolePostBody = z.object({
    roleName: z.string(),
    menuIds: z.array(z.string()).optional(),
    applicationRoles: z
      .array(
        z.object({
          dataId: z.number(),
          roleTypes: z.array(z.number()),
        })
      )
      .optional(),
    isApplicationRoleAll: z.boolean().optional(),
    skillRoles: z
      .array(
        z.object({
          dataId: z.number(),
          roleTypes: z.array(z.number()),
        })
      )
      .optional(),
    isSkillRoleAll: z.boolean().optional(),
    workFlowRoles: z
      .array(
        z.object({
          dataId: z.number(),
          roleTypes: z.array(z.number()),
        })
      )
      .optional(),
    isWorkFlowRoleAll: z.boolean().optional(),
    knowledgeRoles: z
      .array(
        z.object({
          dataId: z.number(),
          roleTypes: z.array(z.number()),
        })
      )
      .optional(),
    isKnowledgeRoleAll: z.boolean().optional(),
    toolRoles: z
      .array(
        z.object({
          dataId: z.number(),
          roleTypes: z.array(z.number()),
        })
      )
      .optional(),
    isPromptRoleAll: z.boolean().optional(),
    promptRoles: z
      .array(
        z.object({
          dataId: z.number(),
          roleTypes: z.array(z.number()),
        })
      )
      .optional(),
    isToolRoleAll: z.boolean().optional(),
    databaseRoles: z
      .array(
        z.object({
          dataId: z.number(),
          roleTypes: z.array(z.number()),
        })
      )
      .optional(),
    isDatabaseRoleAll: z.boolean().optional(),
    sort: z.number(),
    isSystemInternal: z.boolean(),
    spaceId: z.number().optional(),
  })
  const formSchema = sysRolesCreateRolePostBody.extend({
    "roleId": z.number().optional(),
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
    isApplicationRoleAll, applicationRoles, //应用
    isSkillRoleAll, skillRoles, //技能
    isWorkFlowRoleAll, workFlowRoles, //工作流
    isKnowledgeRoleAll, knowledgeRoles, //知识库
    isToolRoleAll, toolRoles, //工具
    isDatabaseRoleAll, databaseRoles, //数据库
    isPromptRoleAll, promptRoles, //提示词
  ] = form.watch(['menuIds', "roleName",
    'isApplicationRoleAll', 'applicationRoles', //应用
    'isSkillRoleAll', 'skillRoles',//技能
    'isWorkFlowRoleAll', 'workFlowRoles', //工作流
    'isKnowledgeRoleAll', 'knowledgeRoles',
    'isToolRoleAll', 'toolRoles', //工具
    'isDatabaseRoleAll', 'databaseRoles', //数据库
    'isPromptRoleAll', 'promptRoles', //提示词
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
      label: t('page.space.role.ApplicationAuth'),
      key: 'application',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={2}
        checked={isApplicationRoleAll || false}
        selectDatas={applicationRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isApplicationRoleAll', allVal, 'applicationRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: t('page.space.skillAuthorization'),
      key: 'skill',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={3}
        checked={isSkillRoleAll || false}
        selectDatas={skillRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isSkillRoleAll', allVal, 'skillRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: t('page.space.workflowAuthorization'),
      key: 'workflow',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={4}
        checked={isWorkFlowRoleAll || false}
        selectDatas={workFlowRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isWorkFlowRoleAll', allVal, 'workFlowRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: t('page.space.knowledgeAuthorization'),
      key: 'knownledge',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={5}
        checked={isKnowledgeRoleAll || false}
        selectDatas={knowledgeRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isKnowledgeRoleAll', allVal, 'knowledgeRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: t('page.space.toolAuthorization'),
      key: 'tool',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={6}
        checked={isToolRoleAll || false}
        selectDatas={toolRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isToolRoleAll', allVal, 'toolRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: t('page.space.databaseAuth'),
      key: 'database',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={7}
        checked={isDatabaseRoleAll || false}
        selectDatas={databaseRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isDatabaseRoleAll', allVal, 'databaseRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
    {
      label: t('page.space.promptAuthorization'),
      key: 'prompt',
      components: <SpaceRoleTableAuth
        roleId={formId}
        resourceType={8}
        checked={isPromptRoleAll || false}
        selectDatas={promptRoles || []}
        onChange={(allVal = false, enableVal = []) => {
          onChange('isPromptRoleAll', allVal, 'promptRoles', enableVal)
        }}></SpaceRoleTableAuth>
    },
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
      parentId: '007ab9a1b8f9169ef96fc674f7fa3691', //空间菜单
      querySysCenterMenu: false as any,
    }) // spaceSpaceGetSpaceResourcesMenuGet
    if (!error) {
      setMenuList(data?.content || [])
    }
  }
  const onMenuCheckChange = (...rest: any) => {
    form.setValue('menuIds', rest[0]);
  }
  const getRoleAccessList = async (id: number | undefined = formId) => {
    if (!id) return
    const { error, data } = await sysRolesByPkDetailGet(id as any)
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
  const handleSubmit = async (data: FormValues) => {
    const roleId = formId || undefined
    const params = {
      ...data,
      roleId: formId as number
    }
    const finishSuccessful = () => {
      message({
        variant: 'success',
        description: roleId ? t('common.editSuccess') : t('common.createSuccess')
      });
      back?.();
    }
    setLoading(true)
    const { error } = roleId ? await sysRolesUpdateRolePost(params) : await sysRolesCreateRolePost(params);
    if (!error) {
      finishSuccessful()
    }
    setLoading(false)
  };
  return <ViewLayout
    header={
      <BreadcrumbComp className="mb-4" backUrl={backUrl} list={breadcrumbList}></BreadcrumbComp>
    }>
    <div className="mb-20">
      <Form {...form}>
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
      </Form>
    </div>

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
