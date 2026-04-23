import { TableLayout } from "@/components/table/table-layout";
import { pageTypeContext, PageTypeProvider } from "./components/context";
import BreadcrumbComp from "@/components/breadcrumb";
import { Button, Checkbox, Form, FormControl, FormField, FormItem, FormMessage, FormRequiredLabel, Input, Step, Tabs, TabsList, TabsTrigger } from "@gce/ui";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import { spaceSpaceDownloadGroupLogoGet, type SpacePageResponseDetail } from "@/servers";
// 组织树选择
import { useToast } from "@/hooks/use-toast";
import UserList from "./components/user-list";
import spaceMemberShowMemberPagePng from '@/assets/imgs/spaceMemberShowMemberPage.png'
import orgSVG from '@/assets/svgs/org.svg'
import SpaceMemberSpaceRolePng from '@/assets/imgs/SpaceMemberSpaceRole.png'
import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";
import spaceMemberSysUserLabelPng from '@/assets/imgs/spaceMemberSysUserLabel.png'
import { useAuth } from "@/context/auth-provider";
import { fetchSpaceDetailById } from "@/lib/space-cache";
export default function ShowUserPage() {
  // const [url, setUrl] = useState<string | undefined>(spaceMemberShowMemberPagePng)
  const [spaceDetails, setSpaceDetails] = useState<undefined | SpacePageResponseDetail>(undefined)
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? 0;
  const { type, dataId, pageTitle = '' } = useSearch({ from: '/_authenticated/space/member/show-member' })
  const { t } = useTranslation();
  const { message } = useToast()
  const navigate = useNavigate();
  const _backUrl = '/space/member';
  const activeTab = type || '1'

  const backUrl = _backUrl + `?type="${activeTab}"`;
  const [currentStep, setCurrentStep] = useState<number>(1);
  const spaceRoleRef = useRef<any>(null)
  const getBreadcrumbList = useCallback(() => {
    const lastTo = '/space/member/show-user?' + `?type="${activeTab}"&dataId=${dataId}`
    if (type === '2') {
      return [
        { name: t('page.space.org'), to: backUrl },
        { name: t('page.space.orgUserManage'), to: lastTo }
      ]
    } else if (type === '3') {
      return [
        { name: t('page.space.label'), to: backUrl },
        { name: t('page.space.labelUserManage'), to: lastTo }
      ]
    } else if (type === '4') {
      return [
        { name: t('page.space.systemRole'), to: backUrl },
        { name: t('page.space.roleMemeberManage'), to: lastTo }
      ]
    } else {
      return []
    }
  }, [])
  const breadcrumbList = [
    { name: t('page.space.memberManage'), to: _backUrl },
    ...getBreadcrumbList()
  ]
  /**页面详情,组织，标签，角色 */
  const [pageDetails, setPageDetails] = useState<any>({
    name: pageTitle
  })
  const back = () => [
    navigate({
      to: _backUrl,
      search: {
        type: activeTab
      }
    })
  ]
  const getTitle = () => {
    const text = type === '2' ? t('page.space.currentOrg') : type === '3' ? t('page.space.currentTag') : t('page.space.currentRole')
    return <span>
      {text}: {pageDetails?.name || '-'}
    </span>
  }
  const getLogoUrl = () => {
    // return  spaceMemberShowMemberPagePng
    return type === '2' ? orgSVG : type === '3' ? spaceMemberSysUserLabelPng : SpaceMemberSpaceRolePng
  }
  const getSpaceDetails = async () => {
    const detail = await fetchSpaceDetailById(spaceId, activeSpace?.type)
    setSpaceDetails(detail)
  }
  const getPageDetails = async () => {

  }
  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }
  useEffect(() => {
    getSpaceDetails()
    getPageDetails()
    // getSpaceImageUrlById(spaceId)
  }, [activeSpace?.type, spaceId])
  return <PageTypeProvider spaceId={spaceId} spaceDetails={spaceDetails}>
    <TableLayout
      className=""
      title={
        <div className="flex items-center justify-between flex-wrap gap-2">
          <BreadcrumbComp backUrl={backUrl} list={breadcrumbList}></BreadcrumbComp>
          <div className="px-4 flex items-center gap-2 py-2 rounded-[6px] shadow-[0_2px_12px_0_rgba(0,0,0,0.06)] dark:shadow-[0_2px_12px_0_rgba(255,255,255,0.1)] mt-[2px] mr-[2px] dark:bg-[linear-gradient(90deg,#000_0%,#222_22.76%,#444_49.04%,#445_77.93%,#444_100%)]">
            <div className="w-8 h-8 overflow-hidden rounded-sm bg-layout">
              <img src={getLogoUrl()} className="object-cover h-full w-full"></img>
            </div>
            <div className="text-base bold-[500] max-w-[300px] truncate" title={spaceDetails?.name}>
              {getTitle()}
            </div>
          </div>
        </div>
      }>
      <UserList type={type as any} dataId={dataId as string} showButtons={['setManager']}></UserList>
    </TableLayout>
  </PageTypeProvider>
}

