import { TableLayout } from "@/components/table/table-layout";
import { Button, Tabs, TabsList, TabsTrigger } from "@gce/ui";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import UserList from "./components/user-list";
import RoleList from './components/role-list';
import UserLabelList from './components/user-label-list'
import OrgList from './components/org-list'
import { PageTypeProvider } from "./components/context";
import { type SpacePageResponseDetailVO } from "@/servers";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { Edit } from "lucide-react";
import { CreateTeamSpace } from "@/features/system/team-space/team-space-operate-dialog";
import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";
import { useAuth } from "@/context/auth-provider";
import AuthButton from "@/components/common/auth-button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import SetManagerDialog from "./components/dialog/set-manager-dialog";
import TransferSpaceDialog from "./components/dialog/transfer-space-dialog";
import DeleteSpaceDialog from "./components/dialog/delete-space-dialog";
import { fetchSpaceDetailById, refreshUserSpaceCache } from "@/lib/space-cache";
/**空间所有者 4  空间管理员5 空间查看6 空间开发7 */
export default function SpaceMember() {
  const { type } = useSearch({ from: '/_authenticated/space/member/' })
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  const [spaceDetails, setSpaceDetails] = useState<undefined | SpacePageResponseDetailVO>(undefined)
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [tabActive, setTabActive] = useState(String(type || '1'))
  const navigate = useNavigate()
  const queryClient = useQueryClient();
  const memberTypes = [
    { value: '1', label: t('page.space.user') },
    { value: '2', label: t('page.space.org') },
    { value: '3', label: t('page.space.personnelTag') },
    { value: '4', label: t('page.space.systemRole') },
  ]
  const { message } = useToast()

  const handleTabChange = (value: string) => {
    setTabActive(value);
    navigate({ //设置query数据
      to: '/space/member',
      replace: true,
      search: {
        type: value
      }
    })
  }
  const getSpaceDetails = async () => {
    const detail = await fetchSpaceDetailById(spaceId, activeSpace?.type)
    setSpaceDetails(detail)
  }
  const getSpaceList = async () => {
    const spaceRes = await refreshUserSpaceCache(queryClient)
    if (spaceRes.error) {
      message({
        description: t('common.loadFailed') || '获取空间列表失败',
        variant: 'warning',
      })
    }
  }
  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }
  const userListRef = useRef<any>(null);
  const setManagerRef = useRef<any>(null);
  const deleteSpaceRef = useRef<any>(null);
  const transferSpaceRef = useRef<any>(null);
  useEffect(() => {
    getSpaceDetails()
  }, [activeSpace?.type, spaceId])
  const reload = () => {
    userListRef.current?.getList?.()
  }
  return (
    <TableLayout title={
      <div className="flex flex-1  items-center justify-between flex-wrap gap-4">
        <Tabs value={tabActive} onValueChange={handleTabChange}>
          <TabsList>
            {memberTypes.map((item) => (
              <TabsTrigger
                key={item.value}
                value={item.value}
              >
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex items-center flex-wrap gap-4">
          <div className="flex gap-2 items-center">
            <AuthButton code='space:member:deleteSpace'>
              <Button variant='outline' onClick={() => { deleteSpaceRef.current?.open() }}>{t('page.space.deleteSpace')}</Button></AuthButton>
            <AuthButton code={'space:member:transferSpace'}>
              <Button variant='outline' onClick={() => { transferSpaceRef.current?.open() }}>{t('page.space.transferSpace')}</Button>
            </AuthButton>
            <AuthButton code={['space:member:setManager', 'space:member:setManagerByShowMember']}>
              <Button variant={'outline'} onClick={() => { setManagerRef.current?.open() }}>{t('page.space.setAdmin')}</Button></AuthButton>
          </div>
          <AuthButton code={'space:member:editSpace'}>
            <Button
              className="bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] hover:opacity-80"
              onClick={() => setOpen(true)}
            >
              {t('page.space.currentSpace')}：
              {spaceDetails?.name || ''}
              <Edit></Edit>
            </Button>
          </AuthButton>
        </div>

      </div>
    }
      description=""
    >
      <PageTypeProvider spaceId={spaceId} spaceDetails={spaceDetails}>
        {tabActive === '1' && <UserList ref={userListRef}></UserList>}
        {tabActive === '2' && <OrgList></OrgList>}
        {/* toDo 延后 */}
        {tabActive === '3' && <UserLabelList></UserLabelList>}
        {tabActive === '4' && <RoleList></RoleList>}

        <SetManagerDialog ref={setManagerRef} onChange={() => { reload() }}></SetManagerDialog>
        <TransferSpaceDialog ref={transferSpaceRef} onChange={() => { reload() }}></TransferSpaceDialog>

        <DeleteSpaceDialog ref={deleteSpaceRef} onChange={() => { navigate({ to: '/' }) }}></DeleteSpaceDialog>
      </PageTypeProvider>

      <CreateTeamSpace
        spaceId={spaceId}
        spaceItem={spaceDetails}
        open={open}
        setOpen={setOpen}
        onSubmit={() => { getSpaceDetails(); getSpaceList() }}
      />


    </TableLayout>
  )
}
