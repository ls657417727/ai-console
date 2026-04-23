import { useToast } from "@/hooks/use-toast";
import { forwardRef, useImperativeHandle, useState, useContext, useEffect, useMemo, useCallback } from "react";
import { useTranslation } from "react-i18next";
import SelectMulti from "@/components/select/multi-select";
import { pageTypeContext, type pageTypeContextType } from "./context";

import SelectComp from "@/components/select/select";
import { cn } from "@/lib/utils";
import { memberPagePost, roleListGet, sysUserAddSystemUserPost, sysUserAddSystemUserPostBody, sysUserPageGet, sysUserUpdatePost, type RoleBaseVO, type SysUserCreateReqDTO, type SysUserPageVO } from "@/servers";
import { handleEncryptByMd5 } from "@/lib/loginPwdEncrypt";
import DialogComp from "@/components/common/dialog";
import { PasswordInput } from "@/components/common/password-input";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormLabel, FormMessage,
  FormRequiredLabel, Input, Switch
} from '@gce/ui'
import { useForm, } from 'react-hook-form';
import { debounce } from "lodash-es";
type FormModel = SysUserCreateReqDTO & {
  id: string
}

/*
平台管理员 platform-manager-id
二级管理  two-level-manager-id
个人空间角色  person-space-id

*/
export const plaftFormManageId = 'platform-manager-id'
//不能操作的角色id
export const roleNoOperateIds = ['platform-manager-id', 'two-level-manager-id', 'person-space-id']
// 自定义校验：不能包含中文字符
export const noChineseRegex = /^[^\u4e00-\u9fa5]*$/;
// 密码正则：至少8位，包含大小写字母、数字、特殊符号
export const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]).{8,}$/;
const DEFAULT_FORM: FormModel = {
  id: '',
  password: '',
  roleIds: [],
  sourceUserId: undefined,
  sourceUserIds: [],
  username: '',
};
const DEFAULT_SHOWFORM = {
  isRelation: false,
  name: '',
  mobile: '',
  email: '',
  mainOrgName: '',
}
// @ts-ignore
const CreateUser = forwardRef(({ onChange }: { onChange: () => void }, ref) => {
  const [loading, setLoading] = useState(false);
  // pageType渲染的页面类型
  const { pageType } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemUser = pageType === 'system'
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [showForm, setShowForm] = useState<any>({
    ...DEFAULT_SHOWFORM
  })
  const initForm = () => {
    return { ...DEFAULT_FORM }
  }
  const formSchema = sysUserAddSystemUserPostBody.extend({
    "id": z.string(),
    "username": z.string().regex(noChineseRegex, t('page.system.innerUser.notIncludeChineseChart')),
    "password": z.string().optional(), //
    "roleIds": z.array(z.string()).min(1, (t('page.system.innerRole.selectRole'))),
    // "sourceUserId": z.string().min(1, (t('page.system.innerRole.selectRole'))),
    "sourceUserId": z.string().optional(),
    // "isRelation": z.boolean().optional()
  }).superRefine((data, ctx) => {
    const { sourceUserId, password, username } = data;
    if (showForm.isRelation && !sourceUserId) {
      ctx.addIssue({
        code: 'custom',
        message: t('page.system.innerUser.form.validateStudentId'),
        path: ['sourceUserId']
      })
    }

    // 编辑不校验密码、用户名(校验中文)
    if (!isEdit) {
      !password && ctx.addIssue({
        code: 'custom',
        message: t('page.system.database.form.password'),
        path: ['password']
      })
      !username && ctx.addIssue({
        code: 'custom',
        message: t('page.system.database.form.username'),
        path: ['username']
      })
      password && !passwordRegex.test(password) && ctx.addIssue({
        code: 'custom',
        message: t('page.system.innerUser.form.resetPwd'),
        path: ['password']
      })
      // min(1, t('page.system.database.form.username'))
    }

  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const [roleIds, sourceUserId] = form.watch(['roleIds', 'sourceUserId']);
  const [searchIdOptions, setSearchIdOptions] = useState<any[]>([])

  const title = useMemo(() => {
    return isEdit ? t('page.system.innerUser.eidtUser') : t('page.system.innerUser.addUser')
  }, [isEdit])
  const [isDisabledSwitch, setIsDisabledSwitch] = useState(false);
  const [isDisabledInputUserName, setIsDisabledInputUserName] = useState(false);
  const { message } = useToast();
  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setRoleListInfo([]);
      setSearchIdOptions([])
      if (item) {
        getUserDetails(item.id)
      } else {
        form.reset(initForm())
        setShowForm({ ...DEFAULT_SHOWFORM })
      }
      setIsEdit(item ? true : false);
      setOpen(true);
      roleList.length === 0 && getBuildInRoleList()
    }
  }));
  useEffect(() => {
    if (!open) {
      setIsDisabledSwitch(false);
      setIsDisabledInputUserName(false);
    }
  }, [open])
  const [roleList, setRoleList] = useState<any[]>([])

  const [roleListInfo, setRoleListInfo] = useState<RoleBaseVO[]>([])
  const getUserDetails = async (id: string) => {
    // const { error, data } = await sysUserGet(id)
    const { error, data } = await sysUserPageGet({
      size: 10,
      current: 1,
      queryType: pageType === 'system' ? '1' : '2',
      id: id
    })
    const _data = (data?.content?.[0] || DEFAULT_FORM) as SysUserPageVO

    if (!error) {
      const _itemForm = () => {
        const result: any = {};
        if (!data) return result
        for (const [key, value] of Object.entries(DEFAULT_FORM || {})) {
          // @ts-ignore
          result[key] = _data[key] ?? value
        }
        result['roleIds'] = _data?.roleInfoList?.map((item) => item.id) || []
        setRoleListInfo(_data?.roleInfoList || [])
        return result
      }
      // console.log({ ...DEFAULT_FORM, ..._itemForm() })
      // setForm({ ...DEFAULT_FORM, ..._itemForm() });
      // console.log(_itemForm())
      form.reset({ ...initForm(), ..._itemForm() })
      if (_data.username) {
        setIsDisabledInputUserName(true);
      }
      // 编辑回显关联账号
      if (_data?.sourceUserId) {
        setIsDisabledSwitch(true); //有学号禁用开关
        const { error, data: resMember } = await getMemberList(_data.sourceUserId);
        if (!error) {
          const findUser = (resMember?.content || []).find((item) => item.sourceUserId === _data.sourceUserId)
          setShowForm({
            name: findUser?.name,
            isRelation: true,
            mobile: findUser?.mobile,
            email: findUser?.email,
            orgInfoList: findUser?.orgInfoList,
          });
          setSearchIdOptions(resMember?.content || [])
        }
      } else {
        // 设置默认
        setShowForm({ ...DEFAULT_SHOWFORM, isRelation: /* isNotEmpty(item.member_identity_id) &&  */_data?.sourceUserId ? true : false });
      }
    }
  }
  const getMemberList = async (studentId: string) => {
    return await sysUserPageGet({
      queryType: isBuildInSystemUser ? '1' : '2',
      keyword: studentId || undefined,
      orgName: undefined,
      size: 10,
      current: 1
    })
  }
  const debounceGetUserInfo = useCallback(
    debounce(async (studentId: string) => {

      const result: any = []
      if (sourceUserId) {
        // item.name + `(${item.sourceUserId})`, value: item.sourceUserId
        result.push({
          ...showForm,
          name: showForm.name,
          sourceUserId: sourceUserId,
          value: sourceUserId,
        })
      }
      if (!studentId) {
        setSearchIdOptions(result)
        return
      }
      const { error, data } = await memberPagePost({
        keyword: studentId,
        current: 1,
        size: 20,
        containsSubOrg: true,
        orgId: 'root'
      })
      if (!error) {
        setSearchIdOptions([...result, ...(data?.content || [])])
      }
    }, 400), [sourceUserId]
  )
  const getUserInfoByStudenId = async (studentId: string) => {
    debounceGetUserInfo(studentId)
  }

  const handleStundenIdChange = (val: string) => {
    // getUserInfoByStudenId(e.target.value)
    const findUser = searchIdOptions.find((item) => item.sourceUserId === val) || {}
    // setForm((prev) => {
    //   return {
    //     ...prev,
    //     sourceUserId: findUser.sourceUserId,
    //     member_identity_id: findUser.member_identity_id
    //   }
    // })
    form.setValue('sourceUserId', findUser.sourceUserId)
    // form.setValue('member_identity_id',findUser.member_identity_id)
    setShowForm({
      name: findUser.name,
      isRelation: true,
      mobile: findUser.mobile,
      email: findUser.email,
      mainOrgName: findUser.mainOrgName,
    })
  }

  const handleSubmit = async (formData: FormValues) => {
    const params = {
      ...formData,
      password: await handleEncryptByMd5(formData.password as string)
    }
    setLoading(true);
    const { error } = params.id ?
      await sysUserUpdatePost(params) :
      await sysUserAddSystemUserPost(params)
    if (!error) {
      message({
        variant: 'success',
        description: params.id ? t('common.updateSuccess') : t('common.createSuccess')
      });
      onChange?.();
      setOpen(false)
    }
    setLoading(false);
  };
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
  return <DialogComp className="w-[600px]" open={open} setOpen={setOpen} loading={loading} title={title} onSubmit={form.handleSubmit(handleSubmit)}>
    <Form {...form}>
      <FormField control={form.control} name="username" render={({ field }) => (
        <FormItem>
          {!isEdit ?
            <FormRequiredLabel>{t('page.system.innerUser.username')}</FormRequiredLabel>
            :
            <FormLabel>{t('page.system.innerUser.username')}</FormLabel>
          }
          <FormControl>
            <Input
              type="text"
              disabled={isDisabledInputUserName}
              {...field}
              placeholder={t('page.system.innerUser.pleaseInputUserName')}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )} />

      {!isEdit && <FormField control={form.control} name="password" render={({ field }) => (
        <FormItem>
          <FormRequiredLabel>{t('page.system.innerUser.initPassword')}</FormRequiredLabel>
          <FormControl>
            <PasswordInput
              disabled={isEdit}
              {...field}
              placeholder={t('page.system.innerUser.form.resetPwd')}
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      )} />}
      <FormField control={form.control} name="roleIds" render={({ field }) => (
        <FormItem>
          <FormRequiredLabel>{t('page.system.innerRole.roleSelct')}</FormRequiredLabel>
          <FormControl>
            <SelectMulti
              disabled={roleIds?.includes(plaftFormManageId) && !isBuildInSystemUser || false}
              value={roleIds || []}
              // placeholder={t('page.system.innerRole.selectRole')}
              placeholder={t('page.system.innerRole.roleSelct')}
              options={(((roleIds?.includes(plaftFormManageId) && isEdit) || false) ? roleListInfo : roleList).map((item) => {
                return { value: item.id, label: item.name }
              })}
              onValueChange={(val) => field.onChange(val || [] as string[])}
            >
            </SelectMulti>
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
      />

      <div className={cn('p-4 py-4 bg-layout'/* , showForm.isRelation && 'py-4' */)}>
        <div className={cn('flex justify-between items-center', showForm.isRelation && 'mb-4')}>
          <span className="text-base font-[500]">{t('page.system.innerUser.form.relation')}</span>
          <div className="flex items-center">
            {/* 禁用：是编辑且有关联的数据 */}
            <Switch checked={showForm.isRelation} disabled={isDisabledSwitch} onCheckedChange={(val) => setShowForm((pre: any) => ({ ...pre, isRelation: val }))}></Switch>
            <span className={cn('text-text-regular ml-2', showForm.isRelation && 'text-primary')}>{t('page.system.innerUser.relation')}</span>
          </div>

        </div>
        <div>
          {showForm.isRelation && <>
            <FormField control={form.control} name="sourceUserId" render={({ field }) => (
              <FormItem>
                <FormRequiredLabel>{t('page.system.innerUser.studendId')}</FormRequiredLabel>
                <FormControl>
                  <SelectComp
                    onValueChange={(val) => { field.onChange(val); handleStundenIdChange(val) }}
                    showSearch
                    disabled={isDisabledSwitch}
                    contentClass="h-[200px]"
                    value={sourceUserId} placeholder={t('page.system.innerUser.form.placeStudenId')} inputPlaceholder={sourceUserId ? t('page.system.innerUser.form.placeStudenId') : ''}
                    onInputChange={(e) => { getUserInfoByStudenId(e.target.value) }}
                    options={searchIdOptions.map(item => {
                      return { label: item.name + `(${item.sourceUserId})`, value: item.sourceUserId }
                    })}
                  ></SelectComp>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
            />
            <FormItem>
              <FormLabel>{t('page.system.innerUser.name')}</FormLabel>
              <Input
                disabled
                name="name"
                value={showForm.name}
                placeholder={t('page.system.innerUser.form.placeName')}
              />
            </FormItem>
            <FormItem>
              <FormLabel>{t('page.system.innerUser.mobile')}</FormLabel>
              <Input
                disabled
                name="mobile"
                value={showForm.mobile}
                placeholder={t('page.system.innerUser.form.placeMobile')}
              />
            </FormItem>
            <FormItem>
              <FormLabel>{t('page.system.innerUser.email')}</FormLabel>
              <Input
                disabled
                name="email"
                value={showForm.email}
                placeholder={t('page.system.innerUser.form.placeEmail')}
              />
            </FormItem>
            <FormItem>
              <FormLabel>{t('page.space.orgName')}</FormLabel>
              <Input
                disabled
                name="mainOrgName"
                value={showForm.mainOrgName}
                placeholder={t('page.system.innerUser.form.placeOrgName')}
              />
            </FormItem>
          </>}
        </div>
      </div>

    </Form>
  </DialogComp >

});

export default CreateUser;
