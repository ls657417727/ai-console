import { TableLayout } from "@/components/table/table-layout";
import { pageTypeContext, PageTypeProvider } from "./components/context";
import BreadcrumbComp from "@/components/breadcrumb";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import { spaceSpaceDownloadGroupLogoGet, spaceSpaceMemberDetailPost, spaceSpaceUpdateMemberPost, sysRolesPageGet, type RolePageDetail, type SpaceMemberQueryDetail, type SpacePageResponseDetail } from "@/servers";
import { useForm, type ControllerRenderProps } from "react-hook-form";
import { Button, Checkbox, Form, FormControl, FormField, FormItem, FormMessage, FormRequiredLabel, Input } from "@gce/ui";
import { useToast } from "@/hooks/use-toast";
import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";
import { useAuth } from "@/context/auth-provider";
import Tag from "@gce/ui/custom/tag";
import { zodResolver } from "@hookform/resolvers/zod";
import z from "zod";
import { cn } from "@/lib/utils";
import SvgIcon from "@/components/common/svg-icon";
import SpaceMemberSpaceRolePng from '@/assets/imgs/SpaceMemberSpaceRole.png'
import EmptyComp from "@/components/common/empty-comp";
import Loading from "@/components/common/loading";
import { fetchSpaceDetailById } from "@/lib/space-cache";
import { ViewLayout } from "@/components/layout/view-layout";
import FixedActionBar from "@/components/common/fixed-action-bar";
export default function EditMemberPage() {
  const [url, setUrl] = useState<string | undefined>(undefined)
  const [spaceDetails, setSpaceDetails] = useState<undefined | any>(undefined)
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? 0 as number
  // const spaceId: number = JSON.parse(localStorage.getItem('active_space_id') || 'null') ?? 0; //获取空间id
  const { type, memberId, orgId = '', labelId = '', sysRoleId = '' } = useSearch({ from: '/_authenticated/space/member/edit-member' })
  const { t } = useTranslation();
  const { message } = useToast()
  const navigate = useNavigate();
  const _backUrl = '/space/member';
  const activeTab = type || '1'
  const breadcrumbName = () => {
    if (memberId) {
      return t('page.space.editMember')
    }
    else if (orgId) {
      return t('page.space.editOrg')
    } else if (labelId) {
      return t('page.space.editLabel')
    } else if (sysRoleId) {
      return t('page.space.editSysRole')
    }
  }
  const backUrl = _backUrl + `?type="${activeTab}"`;
  const spaceRoleRef = useRef<any>(null)
  const breadcrumbList = [
    { name: t('page.space.memberManage'), to: backUrl },
    // { name: t('page.space.editMember'), to: '/space/member/edit-member' }
    { name: breadcrumbName(), to: '/space/member/edit-member' }
    // ...getBreadcrumbList()
  ]
  const [loading, setLoading] = useState(false);
  const _initForm = () => {
    return {
      userId: memberId || '',
      spaceId: spaceId,
      "spaceRoleIds": [],// 空间角色ids

      "spaceRoleInfos": []
    } as Record<string, any>
  }
  const [memberDetails, setMemberDetails] = useState<any>({
    name: '',
    memberRoleInfos: [],
    orgRoleInfos: [],
    tagRoleInfos: [],
    systemRoleInfos: [],
    sourceUserId: '',
    description: '',
    orgOrTagOrRoleMemberNum: 0,
    orgNameChain: '',
    orgHeadName: '',
    userName: '',
    sysId: ''
  })
  // const [orgDetails, setOrgDetails] = useState<any>({
  //   name: '',
  //   roleInfos: [],
  //   sourceUserId: '',
  //   sysId: ''
  // })
  // const [labelDetails, setLabelDetails] = useState<any>({
  //   name: '',
  //   roleInfos: [],
  //   sourceUserId: '',
  //   sysId: ''
  // })
  // const [sysRoleDetails, setSysRoleDetails] = useState<any>({
  //   name: '',
  //   roleInfos: [],
  //   sourceUserId: '',
  //   sysId: ''
  // })
  const form = useForm({
    defaultValues: {
      ..._initForm()
    }
  })
  const [spaceRoleIds, spaceRoleInfos] =
    form.watch(['spaceRoleIds', 'spaceRoleInfos'])
  const back = () => {
    // navigate({
    //   to: _backUrl,
    //   search: {
    //     type: activeTab
    //   }
    // })
    if (window.history.state && window.history.state.idx > 0) {
      history.back()
    } else {
      navigate({
        to: _backUrl,
        search: {
          type: activeTab
        }
      })
    }
  }


  const handleSubmit = async () => {
    const spaceRoleIds = await spaceRoleRef.current.handleSubmit()
    form.setValue('spaceRoleIds', spaceRoleIds)
    setLoading(true);
    const { error, data } = await spaceSpaceUpdateMemberPost({
      spaceId: spaceId,
      dataId: memberId || orgId || labelId || sysRoleId || '',
      roleIds: spaceRoleIds,
      type: Number(type),
      // roleOrigin: ''
    })
    if (!error) {
      message({
        type: 'success',
        title: t('common.editSuccess')
      })
      back()
    }
    setLoading(false);
  }
  const getSpaceDetails = async () => {
    const detail = await fetchSpaceDetailById(spaceId, activeSpace?.type)
    setSpaceDetails(detail)
  }
  // 空间logo
  const getSpaceImageUrlById = async (id: string | number) => {
    try {
      const { data, error } = await spaceSpaceDownloadGroupLogoGet(
        { space_id: id as any },
        { responseType: 'blob' }
      )
      if (error || !data) return ''

      const blob = new Blob([data as BlobPart], { type: 'image/jpeg' })
      const url = URL.createObjectURL(blob)
      setUrl(url)
      return url
    } catch (err) {
      console.error(`Failed to load logo for ${id}`, err)
      return ''
    }
  }
  // const getMemberDetails = async () => {
  //   if (!memberId) return
  //   const { error, data } = await spaceSpaceMemberDetailPost({
  //     spaceId,
  //     dataId: memberId,
  //     type: Number(type),
  //   })
  //   if (!error) {
  //     data && setMemberDetails(data)
  //     const values = [data?.memberRoleInfos || [], data?.orgRoleInfos || [], data?.tagRoleInfos || [], data?.systemRoleInfos || []]
  //     form.setValue('spaceRoleIds', values)
  //     form.setValue('spaceRoleInfos', values)
  //   }
  // }
  const getDetails = async () => {
    if (!(memberId || orgId || labelId || sysRoleId)) return
    const { error, data } = await spaceSpaceMemberDetailPost({
      spaceId,
      dataId: memberId || orgId || labelId || sysRoleId,
      type: Number(type),
    })
    if (!error) {
      data && setMemberDetails(data)
      // @ts-ignore
      const values = [...(data?.spaceRoleInfos || []), ...(data?.memberRoleInfos || []), ...(data?.orgRoleInfos || []), ...(data?.tagRoleInfos || []), ...(data?.systemRoleInfos || [])]
      console.log('values', values)
      form.setValue('spaceRoleIds', values.map((item) => item.id))
      form.setValue('spaceRoleInfos', values)
    }
  }
  // const getOrgDetails = async () => {
  //   if (!orgId) return
  //   const { error, data } = await spaceSpaceMemberDetailPost({
  //     spaceId,
  //     dataId: orgId,
  //     type:2,
  //   })
  //   if (!error) {
  //     data && setMemberDetails(data)
  //   }
  // }
  // const getLabelDetails = async () => {
  //   if (!labelId) return
  //   const { error, data } = await spaceSpaceMemberDetailPost({
  //     spaceId,
  //     dataId: labelId,
  //     type:3,
  //   })
  //   if (!error) {
  //     data && setMemberDetails(data)
  //   }
  // }
  // const getSysRoleDetails = async () => {
  //   if (!sysRoleId) return
  //   const { error, data } = await spaceSpaceMemberDetailPost({
  //     spaceId,
  //     dataId: sysRoleId,
  //     type:4,
  //   })
  //   if (!error) {
  //     data && setMemberDetails(data)
  //   }
  // }
  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }
  useEffect(() => {
    getSpaceDetails()
    getDetails();
    // getMemberDetails();
    // getOrgDetails();
    // getLabelDetails();
    // getSysRoleDetails();

    getSpaceImageUrlById(spaceId)
  }, [activeSpace?.type, spaceId])
  return <PageTypeProvider spaceId={spaceId} spaceDetails={spaceDetails}>
    <ViewLayout
      // loading={loading}
      // className="h-[calc(100vh-104px)]"
      header={
        <div className="pb-4 flex border-b items-center justify-between">
          <BreadcrumbComp onBack={back} list={breadcrumbList}></BreadcrumbComp>
          {/* bg-[linear-gradient(90deg,#E6EEFF_0%,#DEF1FF_22.76%,#E9F0FF_49.04%,#EFE8FF_77.93%,#E1EAFF_100%)] dark:bg-[linear-gradient(90deg,#000_0%,#222_22.76%,#444_49.04%,#445_77.93%,#444_100%)] */}
          <div className="px-4 flex items-center gap-2 py-2 rounded-[6px] border  shadow-[0_2px_12px_0_rgba(0,0,0,0.06)] dark:shadow-[0_2px_12px_0_rgba(255,255,255,0.1)] mt-[2px] mr-[2px]">
            <div className="w-8 h-8 overflow-hidden rounded-sm bg-layout">
              {url && <img src={url} className="object-cover h-full w-full"></img>}
            </div>
            <div className="text-base bold-[500] max-w-[300px] truncate" title={spaceDetails?.name}>
              {t('page.space.currentSpace')}: {spaceDetails?.name || ''}
            </div>
          </div>
        </div>
      }>
      {/* <div className="border"></div> */}
      <div className='mb-10  flex-1 flex flex-col gap-6 overflow-auto overflow-x-hidden select-none'>
        <div className="flex-col flex gap-2">
          <h2 className="text-[18px] font-500  mt-[24px]">基础信息</h2>
          <div className="text-text-regular">
            {type === '1' && <div className="flex gap-4">
              <span className="flex-1 truncate">{t('page.system.innerUser.name')}：<span className="text-text-regular">{memberDetails.name || '-'}</span></span>
              <span className="flex-1 truncate">{t('page.system.innerUser.username')}：<span className="text-text-regular">{memberDetails.userName || '-'}</span></span>
              <span className="flex-1 truncate">{t('common.studentId')}：<span className="text-text-regular">{memberDetails.sourceUserId || '-'}</span></span>
            </div>}
            {type === '2' && <div className="flex gap-4">
              <span className="flex-1 truncate">{t('page.space.orgName')}：<span className="text-text-regular">{memberDetails.name || '-'}</span></span>
              <span className="flex-1 truncate">{t('page.orgTree.orgManagor')}：<span className="text-text-regular">{memberDetails.orgHeadName || '-'}</span></span>
              <span className="flex-1 truncate">{t('page.space.orgPath')}：<span className="text-text-regular">{memberDetails.orgNameChain || '-'}</span></span>
              <span className="flex-1 truncate">{t('page.space.orgPersonNum')}：<span className="text-text-regular">{memberDetails.orgOrTagOrRoleMemberNum ?? '-'}</span></span>
            </div>}
            {type === '3' && <div className="flex gap-4 ">
              <span className="flex-1 truncate">{t('page.space.labelName')}：<span className="text-text-regular">{memberDetails.name || '-'}</span></span>
              <span className="flex-1 truncate">{t('page.space.labelDesc')}：<span className="text-text-regular">{memberDetails.description || '-'}</span></span>
              <span className="flex-1 truncate">{t('page.space.labelMember')}：<span className="text-text-regular">{memberDetails.orgOrTagOrRoleMemberNum ?? '-'}</span></span>
            </div>}
            {type === '4' && <div className="flex gap-4">
              <span className="flex-1 truncate">{t('page.space.roleName')}：<span className="text-text-regular">{memberDetails.name || '-'}</span></span>
              <span className="flex-1 truncate">{t('page.space.roleMember')}：<span className="text-text-regular">{memberDetails.orgOrTagOrRoleMemberNum ?? '-'}</span></span>
            </div>}

          </div>
        </div>
        <div className="flex-col flex gap-2">
          <h2 className="text-[18px] font-500">{t('page.space.spaceRole')}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-4 xl:grid-cols-6 md:grid-cols-3 sm:grid-cols-2  gap-4">
            {spaceRoleInfos.length === 0 && '-'}
            {spaceRoleInfos.map((item: any, index: number) => <div key={index}
              className="bg-layout p-4 flex flex-col overflow-hidden justify-center items-center gap-1 rounded-sm text-center">
              <img src={SpaceMemberSpaceRolePng} width='64'></img>
              <div className="font-500 text-base" >{item.name}</div>
              <div className="w-full flex gap-1 flex-wrap justify-center text-text-regular overflow-hidden ">
                {(item.originType || []).map((type: number, index: number) => {
                  const obj = {
                    1: t('page.space.memberAUth'),
                    2: t('page.space.orgAuthorization'),
                    3: t('page.space.labelAuth'),
                    4: t('page.space.roleAuth'),
                  } as Record<string, any>
                  return <span className="text-xs" key={type + index}>
                    {obj[type]}
                  </span>
                })}
              </div>

            </div>)}
          </div>
        </div>
        <SpaceRoleRender ref={spaceRoleRef} type="editMember" spaceRoleIds={spaceRoleIds}></SpaceRoleRender>
      </div>
      <FixedActionBar>
        <Button variant={'outline'} onClick={() => { back() }}>{t('common.cancel')}</Button>
        <Button onClick={() => { handleSubmit() }}>{t('common.confirm')}</Button>
      </FixedActionBar>
    </ViewLayout>
  </PageTypeProvider>
}


// 角色渲染
const SpaceRoleRender = forwardRef(({ type = 'addUser', className = '', spaceRoleIds: selectRoleIds = [] }:
  { className?: string; spaceRoleIds?: number[]; type?: 'addUser' | 'editMember' }, ref
) => {
  const { spaceId } = useContext(pageTypeContext)
  const { t, i18n } = useTranslation()
  const [list, setList] = useState<RolePageDetail[]>([])
  const [keyword, setKeyword] = useState('')

  const formSchema = z.object({
    "spaceRoleIds": z.array(z.number()).min(1, t('page.space.pleaseSelectSpaceRole')),
  })
  type FormValues = z.infer<typeof formSchema>
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      spaceRoleIds: selectRoleIds || []
    }
  })
  const [loading, setLoading] = useState(false);
  const [spaceRoleIds] = form.watch(['spaceRoleIds'])
  const _handleSubmit = () => {
    return new Promise((reslove) => {
      form.handleSubmit(() => {
        reslove(form.getValues('spaceRoleIds'))
      })() //要执行
    })
  }
  useImperativeHandle(ref, () => ({
    async handleSubmit() {
      return _handleSubmit()
    }
  })
  )

  const getSpaceRoleList = async () => {
    const params = {
      size: 100,
      current: 1,
      space_id: spaceId,
      name: keyword
    }
    setLoading(true)
    const { error, data } = await sysRolesPageGet(params)
    if (!error) {
      setList((data?.content || []).filter((item) => item.id !== 4))
    }
    setLoading(false)
  }
  const handleSearch = () => {
    getSpaceRoleList()
  }
  const onCheckedChange = (field: ControllerRenderProps<FormValues>, item: RolePageDetail, val: boolean) => {
    const _spaceRoleIds = [...spaceRoleIds];
    if (val) {
      // form.setValue('spaceRoleIds', [..._spaceRoleIds, item.id]);
      field.onChange([..._spaceRoleIds, item.id])
    } else {
      const result = _spaceRoleIds.filter((id) => id !== item.id)
      // form.setValue('spaceRoleIds', result);
      field.onChange(result)
    }
  }
  useEffect(() => {
    getSpaceRoleList()
  }, [])
  useEffect(() => {
    form.clearErrors()
  }, [i18n.language])
  useEffect(() => {
    form.setValue('spaceRoleIds', selectRoleIds)
  }, [selectRoleIds])
  return <div className={cn('mb-4 w-full p-4 mx-[4px] shadow-[0_2px_12px_0_rgba(0,0,0,0.06)]', className)}>

    <Form {...form}>
      <FormField
        control={form.control}
        name="spaceRoleIds"
        render={({ field }) => (
          <FormItem className="">
            <FormControl>
              <div className="flex flex-col gap-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-[18px] font-500">{t('page.space.modifySpaceRole')}</h2>
                  <div className="flex relative mt-2 w-[300px]">
                    <Input value={keyword} onChange={(e) => setKeyword(e.target.value || '')} className="pr-6" placeholder={t('page.space.pleaseInputRoleName')}></Input>
                    <span className="cursor-pointer absolute right-[6px] top-1/2 translate-y-[-50%]" onClick={() => { handleSearch() }}>
                      <SvgIcon className="text-text-regular" name="search" size={20}></SvgIcon>
                    </span>
                  </div>
                </div>
                {type === 'editMember' && <div className="text-text-regular">
                  {t('page.space.editSpaceRoleTips')}
                </div>}
                <div className="grid grid-cols-1 xl:grid-cols-4 lg:grid-cols-3 md:grid-cols-2 sm:grid-cols-2  gap-4  relative min-h-[180px]">
                  {list.map((item, index) => {
                    return <div key={index} className={cn("flex border transition-all border-transparent rounded-sm  gap-2 items-center p-4 py-[14px] bg-layout",
                      (spaceRoleIds.includes(item.id) || false) && 'bg-primary/5 border border-primary'

                    )}>
                      <div>
                        <Checkbox checked={spaceRoleIds.includes(item.id) || false} onCheckedChange={(val) => { onCheckedChange(field, item, val as boolean) }}></Checkbox>
                      </div>
                      <div className="min-w-12 w-12 h-12 overflow-hidden">
                        <img className="w-full h-full object-cover" src={SpaceMemberSpaceRolePng} alt="" />
                      </div>
                      <div>
                        <div className="w-full overflow-hidden">
                          <div className="text-base font-[500] truncate" title={item.name}>{item.name || '-'}</div>
                          <div className="text-text-regular truncate mt-2 flex-wrap flex gap-2">{item.type === 2 ?
                            <Tag type="warning" >{t('page.system.innerRole.customRole')}</Tag>
                            : <Tag type="success">{t('page.space.systemRole')}</Tag>} <Tag type='primary'>{t('page.space.memberAUth')}</Tag></div>
                        </div>
                      </div>

                    </div>
                  })}
                  {list.length === 0 && <EmptyComp></EmptyComp>}
                  <Loading loading={loading}></Loading>
                </div>
              </div>
            </FormControl>
            <FormMessage></FormMessage>
          </FormItem>
        )}
      />
    </Form>

  </div>
})

