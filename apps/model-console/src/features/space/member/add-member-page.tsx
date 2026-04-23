import { TableLayout } from "@/components/table/table-layout";
import { pageTypeContext, PageTypeProvider } from "./components/context";
import BreadcrumbComp from "@/components/breadcrumb";
import { Button, Checkbox, Form, FormControl, FormField, FormItem, FormMessage, FormRequiredLabel, Input, Step, Tabs, TabsList, TabsTrigger } from "@gce/ui";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import { spaceMemberAddMemberPost, spaceDownloadGroupLogoGet, spaceMemberQuerySpaceMemberDataIdsPost,  type SpaceAddMemberQO, type SpacePageResponseDetailVO, spaceRolePageGet } from "@/servers";
import SectionTitle from "@gce/ui/custom/section-title";
import { cn } from "@/lib/utils";
import { useForm, type ControllerRenderProps } from "react-hook-form";
import SpaceMemberSpaceRolePng from '@/assets/imgs/SpaceMemberSpaceRole.png'
// 组织树选择
import SystemUserDrillingTree from "./components/drilling-tree/system-user-drilling-tree";
import OrgUserTreeDrillingTree from "./components/drilling-tree/org-user-drilling-tree";
import OrgTreeDrillingTree from "./components/drilling-tree/org-drilling-tree";
import UserLabelDrillingTree from "./components/drilling-tree/user-label-drilling-tree";
import SysRoleDrillingTree from "./components/drilling-tree/sys-role-drilling-tree";
import { useToast } from "@/hooks/use-toast";
import SvgIcon from "@/components/common/svg-icon";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Loading from "@/components/common/loading";
import EmptyComp from "@/components/common/empty-comp";
import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";
import { useAuth } from "@/context/auth-provider";
import { fetchSpaceDetailById } from "@/lib/space-cache";
import { ViewLayout } from "@/components/layout/view-layout";
import FixedActionBar from "@/components/common/fixed-action-bar";

type UserRenderProps = {
  className?: string;
  systemUserIds?: string[];
  orgUserIds?: string[];
  orgIds?: string[];
  systemRoleIds?: string[];
  labelIds?: string[];
  /**激活的tab */
  activeTab?: string;

  // 获取数据，禁用的数据
  disabledSystemUserIds?: string[];
  disabledOrgUserIds?: string[];
  disabledSystemRoleIds?: string[];
  disabledLabelIds?: string[];
  disabledOrgIds?: string[];

  onSystemUserChange?: (...rest: any[]) => void;
  onOrgUserChange?: (...rest: any[]) => void;
  onOrgChange?: (...rest: any[]) => void;
  onUserLabelChange?: (...rest: any[]) => void;
  onSysRoleChange?: (...rest: any[]) => void;
}
// 用户渲染第一步
const UserRender = ({ activeTab = '1', className = '', systemUserIds = [], orgUserIds = [], orgIds = [], labelIds = [], systemRoleIds = [],
  disabledSystemUserIds = [], disabledOrgUserIds = [], disabledSystemRoleIds = [], disabledLabelIds = [], disabledOrgIds = [],
  onSystemUserChange, onOrgUserChange, onOrgChange, onUserLabelChange, onSysRoleChange }: UserRenderProps) => {
  const [tabActive, setTabActive] = useState(activeTab || '1');
  const [userActive, setUserActive] = useState('1');
  const { t } = useTranslation()
  const tabList = [
    { value: '1', label: t('page.space.user') },
    { value: '2', label: t('page.space.org') },
    { value: '3', label: t('page.space.personnelTag') },
    { value: '4', label: t('page.space.systemRole') },
  ]
  const userTypes = [
    { value: '1', label: t('page.space.systemUser') },
    { value: '2', label: t('page.space.orgUser') }
  ]
  /**外部控制状态,作回显 */
  // const [systemUserIds, setSystemUsers] = useState<string[]>([])
  // const [orgUserIds, setOrgUsers] = useState<string[]>([])
  // const [orgIds, setOrgIds] = useState<string[]>([])
  // const [systemRoleIds, setRoleIds] = useState<string[]>([])
  // const [labelIds, setUserLabelIds] = useState<string[]>([])
  const systemUserChange = (...rest: any[]) => {
    // setSystemUsers(rest?.[0] || [])
    onSystemUserChange?.(rest?.[0] || [])
  }
  const orgUserChange = (...rest: any[]) => {
    // setOrgUsers(rest?.[0] || [])
    onOrgUserChange?.(rest?.[0] || [])
  }
  const orgChange = (...rest: any[]) => {
    // setOrgIds(rest?.[0] || [])
    onOrgChange?.(rest?.[0] || [])
  }
  const userLabelChange = (...rest: any[]) => {
    // setUserLabelIds(rest?.[0] || [])
    onUserLabelChange?.(rest?.[0] || [])
  }
  const sysRoleChange = (...rest: any[]) => {
    // setRoleIds(rest?.[0] || [])
    onSysRoleChange?.(rest?.[0] || [])
  }

  return <div className={cn('flex flex-col overflow-auto gap-4 flex-1', className)}>
    <div className="flex justify-between items-center">
      <SectionTitle>{t('page.space.selectMember')}</SectionTitle>
      <Tabs value={tabActive} onValueChange={setTabActive}>
        <TabsList>
          {tabList.map((item) => (
            <TabsTrigger
              key={item.value}
              value={item.value}
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>

    <div>

    </div>
    <div className={cn("bg-layout p-4 hidden flex-col gap-4", tabActive === '1' && 'flex')}>
      {/* 用户类型 */}
      <div className="flex items-center gap-8">
        {userTypes.map((item, index) => {
          return <div key={index} className={cn('cursor-pointer pb-[6px]  border-b-[2px] border-b-transparent  transition-all',
            item.value === userActive && 'border-b-primary text-primary')}
            onClick={() => { setUserActive(item.value) }}>
            {item.label}
          </div>
        })}
      </div>
      <div className={cn('hidden', userActive === '1' && 'block')}>

        <SystemUserDrillingTree className='bg-none!' selectedData={systemUserIds} disabledData={disabledSystemUserIds} onChange={systemUserChange}></SystemUserDrillingTree>
      </div>
      <div className={cn('hidden', userActive === '2' && 'block')}>
        <OrgUserTreeDrillingTree selectedData={orgUserIds} disabledData={disabledOrgUserIds} onChange={orgUserChange}></OrgUserTreeDrillingTree>
      </div>
    </div>

    {tabActive === '2' && <div className="bg-layout p-4 flex-col gap-4">
      <OrgTreeDrillingTree selectedData={orgIds} disabledData={disabledOrgIds} onChange={orgChange}></OrgTreeDrillingTree>
    </div>}
    {tabActive === '3' && <div className="bg-layout p-4 flex-col gap-4">
      <UserLabelDrillingTree selectedData={labelIds} disabledData={disabledLabelIds} onChange={userLabelChange}></UserLabelDrillingTree>
    </div>}
    {tabActive === '4' && <div className="bg-layout p-4 flex-col gap-4">
      <SysRoleDrillingTree selectedData={systemRoleIds} disabledData={disabledSystemRoleIds} onChange={sysRoleChange}></SysRoleDrillingTree>
    </div>}
  </div>
}
// 角色渲染第二步
 const SpaceRoleRender = forwardRef(({ type = 'addUser', className = '', spaceRoleIds: selectRoleIds = [] }:
  { className?: string; spaceRoleIds?: string[]; type?: 'addUser' | 'editMember' }, ref
) => {
  const { spaceId } = useContext(pageTypeContext)
  const { t, i18n } = useTranslation()
  const [list, setList] = useState<any[]>([])
  const [keyword, setKeyword] = useState('')

  const formSchema = z.object({
    "spaceRoleIds": z.array(z.string()).min(1, t('page.space.pleaseSelectSpaceRole')),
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
    const { error, data } = await spaceRolePageGet(params)
    if (!error) {
      setList((data?.content || []).filter((item) => item.id !== '4'))
    }
    setLoading(false)
  }
  const handleSearch = () => {
    getSpaceRoleList()
  }
  const onCheckedChange = (field: ControllerRenderProps<FormValues>, item: any, val: boolean) => {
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
  return <div className={cn('flex-1 overflow-auto mb-4 w-full', className)}>
    <Form {...form}>
      <FormField
        control={form.control}
        name="spaceRoleIds"
        render={({ field }) => (
          <FormItem className="">
            {type === 'addUser' && <FormRequiredLabel>{t('page.space.selectAuthSpaceRole')}：</FormRequiredLabel>}
            {type === 'editMember' && <FormRequiredLabel>{t('page.space.modifySpaceRole')}：</FormRequiredLabel>}
            <FormControl>
              <div className="flex flex-col gap-4">
                <div className="flex relative mt-2 w-[300px]">
                  <Input value={keyword} onChange={(e) => setKeyword(e.target.value || '')} className="pr-6" placeholder={t('page.space.pleaseInputRoleName')}></Input>
                  <span className="cursor-pointer absolute right-[6px] top-1/2 translate-y-[-50%]" onClick={() => { handleSearch() }}>
                    <SvgIcon className="text-text-regular" name="search" size={20}></SvgIcon>
                  </span>
                </div>
                {type === 'editMember' && <div className="text-text-regular">
                  {t('page.space.editSpaceRoleTips')}
                </div>}
                <div className="flex gap-4 flex-wrap relative min-h-[180px]">
                  {/* {JSON.stringify(spaceRoleIds)} */}
                  {list.map((item, index) => {
                    return <div key={index} className="flex flex-col gap-2 items-center p-4 w-[184px] bg-layout">
                      <div className="w-16 h-16 overflow-hidden">
                        <img className="w-full h-full object-cover" src={SpaceMemberSpaceRolePng} alt="" />
                      </div>
                      <div className="text-center w-full">
                        <div className="text-base font-[500] truncate" title={item.name}>{item.name || '-'}</div>
                        <div className="text-text-regular truncate">{item.type === 2 ? t('page.system.innerRole.customRole') : t('page.space.systemRole')} {t('page.space.memberAUth')}</div>
                      </div>
                      <div>
                        <Checkbox checked={spaceRoleIds.includes(item.id) || false} onCheckedChange={(val) => { onCheckedChange(field, item, val as boolean) }}></Checkbox>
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
/**页面 */
export default function AddUserPage() {
  const [url, setUrl] = useState<string | undefined>(undefined)
  const [spaceDetails, setSpaceDetails] = useState<undefined | SpacePageResponseDetailVO>(undefined)
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  // const spaceId: number = JSON.parse(localStorage.getItem('active_space_id') || 'null') ?? 0; //获取空间id
  const { type } = useSearch({ from: '/_authenticated/space/member/add-member' })
  const { t } = useTranslation();
  const { message } = useToast()
  const navigate = useNavigate();
  const _backUrl = '/space/member';
  const activeTab = type || '1'

  const backUrl = _backUrl + `?type="${activeTab}"`;
  const [currentStep, setCurrentStep] = useState<number>(1);
  const spaceRoleRef = useRef<any>(null)
  const breadcrumbList = [
    { name: t('page.space.memberManage'), to: backUrl },
    { name: t('page.space.addMember'), to: '/space/member/add-member' }
  ]
  const [loading, setLoading] = useState(false);
  const _initForm = () => {
    return {
      spaceId: spaceId,
      "systemUserIds": [], //系统用户ids
      "orgUserIds": [], //组织人员用户ids
      "systemRoleIds": [], // 系统角色ids
      "labelIds": [], // 人员标签ids
      "orgIds": [], // 组织ids
      "spaceRoleIds": ['6'] // 空间角色ids ,默认选中
    } as Record<string, any>
  }
  const form = useForm({
    defaultValues: {
      ..._initForm()
    }
  })
  const disabledForm = useForm({
    defaultValues: {
      "systemUserIds": [], //系统用户ids
      "orgUserIds": [], //组织人员用户ids
      "systemRoleIds": [], // 系统角色ids
      "labelIds": [], // 人员标签ids
      "orgIds": [], // 组织ids
    }
  } as Record<string, any>)
  const [disabledSystemUserIds, disabledOrgUserIds, disabledSystemRoleIds, disabledLabelIds, disabledOrgIds] = disabledForm.watch(['systemUserIds', 'orgUserIds', 'systemRoleIds', 'labelIds', 'orgIds'])
  const [systemUserIds, orgUserIds, systemRoleIds, labelIds, orgIds, spaceRoleIds] =
    form.watch(['systemUserIds', 'orgUserIds', 'systemRoleIds', 'labelIds', 'orgIds', 'spaceRoleIds'])
  const back = () => [
    navigate({
      to: _backUrl,
      search: {
        type: activeTab
      }
    })
  ]
  // 上一步
  const handlePreStep = () => {

    if (currentStep === 1) return;
    setCurrentStep((pre) => pre - 1)
  }
  // 下一步
  const handleNextStep = () => {
    const systemUserIds = form.getValues('systemUserIds')
    const orgUserIds = form.getValues('orgUserIds')
    const labelIds = form.getValues('labelIds')
    const orgIds = form.getValues('orgIds')
    if ([...labelIds, ...orgIds].length === 0 && [...systemUserIds, ...orgUserIds].length === 0) {
      return message({
        type: 'warning',
        // title: t('page.system.innerUser.selectUserByStudent')
        title: t('page.space.pleaseSelectUserOrOrgOrLabelOrSysRole')
      })
    }
    if (currentStep === 2) return;
    setCurrentStep((pre) => pre + 1)
  }
  const handleSubmit = async () => {
    const spaceRoleIds = await spaceRoleRef.current.handleSubmit()
    form.setValue('spaceRoleIds', spaceRoleIds)
    const formData = form.getValues()
    const _getIdList = (diabledList:string[] = [],selectList:string[] = []) => {
      return selectList?.filter(item => !diabledList?.includes(item)) || []
    }
    const params = {
      ...formData,
      spaceRoleIds,
      systemUserIds: _getIdList(disabledSystemUserIds,formData.systemUserIds),
      orgUserIds: _getIdList(disabledOrgUserIds,formData.orgUserIds),
      orgIds: _getIdList(disabledOrgIds,formData.orgIds),
      labelIds: _getIdList(disabledLabelIds,formData.labelIds),
      systemRoleIds: _getIdList(disabledSystemRoleIds,formData.systemRoleIds),
    };
    // disabledSystemUserIds, disabledOrgUserIds, disabledSystemRoleIds, disabledLabelIds, disabledOrgIds
    setLoading(true);
    const { error, data } = await spaceMemberAddMemberPost({
      spaceId: spaceId,
      ...params
    } as SpaceAddMemberQO)
    if (!error) {
      message({
        type: 'success',
        title: t('common.addSuccess')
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
  const getSpaceImageUrlById = async (id: string) => {
    try {
      const { data, error } = await spaceDownloadGroupLogoGet(
        { space_id: id },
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
  /**获取详情空间成员、角色、标签 */
  const getSpaceMemberDetails = async (spaceId: string) => {
    const _getSystemUserIds = async () => {
      const { error, data } = await spaceMemberQuerySpaceMemberDataIdsPost({
        spaceId,
        type: 1
      })
      if (!error) {
        form.setValue('systemUserIds', data || [])
        disabledForm.setValue('systemUserIds', data || [])
      }
    }
    const _getOrgUserIds = async () => {
      const { error, data } = await spaceMemberQuerySpaceMemberDataIdsPost({
        spaceId,
        type: 5
      })
      if (!error) {
        form.setValue('orgUserIds', data || [])
        disabledForm.setValue('orgUserIds', data || [])
      }
    }
    const _getOrgIds = async () => {
      const { error, data } = await spaceMemberQuerySpaceMemberDataIdsPost({
        spaceId,
        type: 2
      })
      if (!error) {
        form.setValue('orgIds', data || [])
        disabledForm.setValue('orgIds', data || [])
      }
    }
    const _getUserLabelIds = async () => {
      const { error, data } = await spaceMemberQuerySpaceMemberDataIdsPost({
        spaceId,
        type: 3
      })
      if (!error) {
        form.setValue('labelIds', data || [])
        disabledForm.setValue('labelIds', data || [])
      }
    }
    const _getSystemRoleIds = async () => {
      const { error, data } = await spaceMemberQuerySpaceMemberDataIdsPost({
        spaceId,
        type: 4
      })
      if (!error) {
        form.setValue('systemRoleIds', data || [])
        disabledForm.setValue('systemRoleIds', data || [])
      }
    }
    _getSystemUserIds()
    _getOrgUserIds()
    _getOrgIds()
    _getUserLabelIds()
    _getSystemRoleIds()
  }
  const onSystemUserChange = (rest: any[]) => {
    form.setValue('systemUserIds', rest || [])
  }
  const onOrgUserChange = (rest: any[]) => {

    form.setValue('orgUserIds', rest || [])
  }
  const onOrgChange = (rest: any[]) => {

    form.setValue('orgIds', rest || [])
  }
  const onUserLabelChange = (rest: any[]) => {

    form.setValue('labelIds', rest || [])
  }
  const onSysRoleChange = (rest: any[]) => {

    form.setValue('systemRoleIds', rest || [])
  }
  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }
  useEffect(() => {
    getSpaceDetails()
    getSpaceImageUrlById(spaceId)
    getSpaceMemberDetails(spaceId)
  }, [activeSpace?.type, spaceId])
  return <PageTypeProvider spaceId={spaceId} spaceDetails={spaceDetails}>
    <ViewLayout
      // loading={loading}
      // className="h-[calc(100vh-104px)]"
      scrollable={false}
      header={
        <div className="pb-4 border-b flex items-center justify-between  flex-wrap gap-2">
          <BreadcrumbComp backUrl={backUrl} list={breadcrumbList}></BreadcrumbComp>
          <div className="px-4 flex items-center gap-2 py-2 rounded-[6px] shadow-[0_2px_12px_0_rgba(0,0,0,0.06)] dark:shadow-[0_2px_12px_0_rgba(255,255,255,0.1)] mt-[2px] mr-[2px]">
            <div className="w-8 h-8 overflow-hidden rounded-sm bg-layout">
              {url && <img src={url} className="object-cover h-full w-full"></img>}
            </div>
            <div className="text-base bold-[500] max-w-[300px] truncate" title={spaceDetails?.name}>
              {t('page.space.currentSpace')}: {spaceDetails?.name || ''}
            </div>
          </div>
        </div>
      }>

      <div className='mb-14 flex-1 flex flex-col gap-1 overflow-hidden select-none'>
        <Step
          className="w-[65%] mx-[auto]"
          steps={2}
          currentStep={currentStep}
          align="center"
          labels={[t('page.space.selectSpaceMember'), t('page.space.selectSpaceRoleByFix')]}
        ></Step>
        <div className={cn("flex-1 flex-col overflow-auto  pl-[200px] pr-[200px] ", currentStep === 1 ? 'flex-col' : 'hidden')}>
          <UserRender
            activeTab={activeTab}

            systemUserIds={systemUserIds}
            orgUserIds={orgUserIds}
            orgIds={orgIds}
            labelIds={labelIds}
            systemRoleIds={systemRoleIds}

            disabledSystemUserIds={disabledSystemUserIds}
            disabledOrgUserIds={disabledOrgUserIds}
            disabledOrgIds={disabledOrgIds}
            disabledLabelIds={disabledLabelIds}
            disabledSystemRoleIds={disabledSystemRoleIds}
            onSystemUserChange={onSystemUserChange}
            onOrgUserChange={onOrgUserChange}
            onOrgChange={onOrgChange}
            onUserLabelChange={onUserLabelChange}
            onSysRoleChange={onSysRoleChange}
          ></UserRender>
        </div>
        <SpaceRoleRender ref={spaceRoleRef} spaceRoleIds={spaceRoleIds} className={cn(currentStep === 2 ? 'block' : 'hidden')} ></SpaceRoleRender>
      </div>
      <FixedActionBar >
        <Button variant={'outline'} onClick={() => { back() }}>{t('common.cancel')}</Button>
        {currentStep === 1 && <Button onClick={() => { handleNextStep() }}>{t('common.nextStep')}</Button>
        }
        {currentStep === 2 && <>
          <Button onClick={() => { handlePreStep() }}>{t('common.preStep')}</Button>
          <Button onClick={() => { handleSubmit() }}>{t('common.confirm')}</Button>
        </>}

      </FixedActionBar>
    </ViewLayout>
  </PageTypeProvider>
}

