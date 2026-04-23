import TableFormSearch, { type TableFormSearchConfig } from "@/components/table/table-form-search";
import { TableLayout } from "@/components/table/table-layout";
import { useTable } from "@/hooks/use-table";
import { roleListGet, spaceMemberDeleteMembersPost, spaceMemberMemberPageUserPost, spaceRolePageGet, type RoleListVO, spaceMemberMemberPageOtherUserPost, type SpaceMemberPageQO } from "@/servers";
import { Button, Tabs, TabsList, TabsTrigger } from "@gce/ui";
import { Plus } from "lucide-react";
import { forwardRef, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Table from '@/components/table'
import { pageTypeContext } from "./context";
import SetManagerDialog from "./dialog/set-manager-dialog";
import TransferSpaceDialog from "./dialog/transfer-space-dialog";
import { useConfirm } from "@/hooks/use-confirm";
import DialogComp from "@/components/common/dialog";
import DeleteSpaceDialog from "./dialog/delete-space-dialog";
import ImportUserDialog from "./dialog/import-user";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "@tanstack/react-router";
import SvgIcon from "@/components/common/svg-icon";
import UserInfoTable from "@/components/common/user-info-table";
import Tag from "@gce/ui/custom/tag";
import AuthButton from "@/components/common/auth-button";

type Props = {
  dataId?: string;
  /**查看成员的类型默认 user */
  type?: '1' | '2' | '3' | '4';
  /**显示的按钮组 */
  showButtons?: ('delete' | 'transfer' | 'setManager' | 'import' | 'batchRemove' | 'addMember' | 'edit' | 'remove')[]
  /* 按钮类型,一一对应 */
}
function UserList({ type = '1', dataId = '', showButtons = ['delete', 'transfer', 'setManager', 'import', 'batchRemove', 'addMember', 'edit', 'remove'] }: Props, ref?: any) {
  const { message } = useToast()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { spaceId } = useContext(pageTypeContext)
  const [spaceRoleList, setSpaceRoleList] = useState<any[]>([])
  const [sysRoleList, setSysRoleList] = useState<RoleListVO[]>([])
  const setManagerRef = useRef<any>(null)
  const transferSpaceRef = useRef<any>(null)
  const deleteSpaceRef = useRef<any>(null)
  const importUserRef = useRef<any>(null)
  const { confirm } = useConfirm()
  const { columns, pagination, searchParams, data: datalist, total, loading, setSearchParams, reset, setData, setPage, search, reload } = useTable({
    apiParams: {
      dataId: dataId,
      type: Number(type),
      // user_name: undefined,
      spaceId: String(spaceId),
      keyword: undefined,
      systemRoleIds: [],
      spaceRoleIds: [],
      orgIds: []
    },
    apiFn: (params: SpaceMemberPageQO & { type: number; dataId: string }) => {
      if (type === '1') {
        const _params = {
          ...params,
          type: undefined,
          dataId: undefined
        }
        return spaceMemberMemberPageUserPost(_params)
      }
      return spaceMemberMemberPageOtherUserPost(params)

    }, //spaceMemberMemberPageOtherUserPost
    columns: [
      {
        key: 'userName', title: t('page.space.personnel') /* t('page.system.innerUser.username') */, dataIndex: 'userName', render(value, record, index) {
          return <UserInfoTable name={record?.fullName} sourceUserId={record?.sourceUserId} username={record?.userName}></UserInfoTable>
        },
      },
      // { key: 'fullName', title: t('page.system.innerUser.name'), dataIndex: 'fullName' },
      { key: 'phoneNumber', title: t('page.system.innerUser.mobile'), dataIndex: 'phoneNumber' },
      { key: 'email', title: t('page.system.innerUser.email'), dataIndex: 'email' },
      // { key: 'sourceUserId', title: t('page.system.innerUser.workId'), dataIndex: 'sourceUserId' },
      { key: 'orgName', title: t('page.space.orgName'), dataIndex: 'orgName' },
      {
        key: 'systemRoleName', title: t('page.space.systemRole'), dataIndex: 'systemRoleName', render(value) {
          return value?.join(',')
        }
      },
      {
        key: 'spaceRoleDetails', title: t('page.space.spaceRole'), dataIndex: 'spaceRoleDetails', render(value) {
          if (!value || value.length === 0) return '-'
          return <div className="flex items-center gap-1 flex-wrap">
            {value?.map((item: { roleName: string }, index: number) => <Tag key={index} type='success'>{item.roleName}</Tag>)}
          </div>
        }
      },
      { key: 'updatedTime', title: t('common.modifyTime'), dataIndex: 'updatedTime', width: 150 },
      {
        key: 'op', title: t('common.operations'), dataIndex: 'op', width: 100, render(value, record, index) {
          const spaceRoleIds = record?.spaceRoleDetails?.map((item) => item.roleId) || []
          return (
            <>
              <AuthButton code={['space:member:editMember', 'space:member:editMemberByShowMember']}>
                <Button variant={'link'} onClick={() => { handleEdit(record as any) }}>{t('common.edit')}</Button>
              </AuthButton>
              {/* 空间所有者不能移除按钮 */}
              <AuthButton code={['space:member:removeMember', 'space:member:removeMemberByShowMember']}>
                {!spaceRoleIds.includes('4') && <Button variant={'link'} onClick={() => { handleRemove([record?.dataId ?? '']) }}>{t('common.remove')}</Button>}
              </AuthButton>
            </>
          )
        },
        fixed: 'right'
      }
    ]
  });
  const searchOptions: TableFormSearchConfig<any> = {
    searchFields: [
      { label: t('common.keyword'), key: 'keyword', type: 'input', placeholder: t('page.space.pleaseInputUserNameOrNameOrStundenId') },
      { label: t('page.space.org'), key: 'orgIds', type: 'multiOrgTree' },
      { label: t('page.space.systemRole'), key: 'systemRoleIds', type: 'multiSelect', options: sysRoleList.map((item) => ({ label: item.name as string, value: item.id as string })) },
      { label: t('page.space.spaceRole'), key: 'spaceRoleIds', type: 'multiSelect', options: spaceRoleList.map((item) => ({ label: item.name, value: item.id })) },
    ]
  }

  useImperativeHandle(ref, () => ({
    getList() {
      reload()
    }
  }))
  //空间角色
  const getSpaceRoleList = async () => {
    if (!spaceId) return;
    const { error, data } = await spaceRolePageGet({
      size: 100,
      current: 1,
      // type: 2,
      spaceId: spaceId
    })
    if (!error) {
      setSpaceRoleList(data?.content || [])
    }
  }
  // 系统角色
  const getSystemRoleList = async () => {
    if (!spaceId) return;
    const { error, data } = await roleListGet({

    })
    if (!error) {
      setSysRoleList(data?.content || [])
    }
  }
  const [rowChecks, setRowChecks] = useState<string[]>([])
  const rowSelectionChange = (e: any[]) => {
    setRowChecks(e.map((item) => item.dataId))
  }
  // 移除
  const handleRemove = async (ids: string[], flag = false) => {
    const text = flag ? t('page.space.confirmBatchSpaceUser') : t('page.space.confirmRomoveUser')

    confirm({
      title: t('common.tip'),
      desc: text,
      async onOk() {
        const { error, data } = await spaceMemberDeleteMembersPost({
          type: Number(type),
          spaceId: spaceId,
          dataIds: ids.map((item) => item)
        })
        if (!error) {
          message({
            type: 'success',
            title: t('common.removeSuccess')
          })
          reload()
        }
      },
    })
  }
  const handleBatchRemove = () => {
    if (!rowChecks.length) {
      return message({
        type: 'warning',
        title: t('page.space.pleaseSelectNeedRemoveUser')
      })
    }
    handleRemove(rowChecks, true)
  }
  const handleEdit = (item: any) => {
    navigate({
      to: '/space/member/edit-member',
      search: {
        type: /* type ||  */'1', //这是用户成员一直是 1
        memberId: item.dataId
      }
    })
  }
  const handleAdd = () => {
    navigate({
      to: '/space/member/add-member',
      search: {
        type: type || '1'
      }
    })
  }
  useEffect(() => {
    getSpaceRoleList()
    getSystemRoleList()
  }, [])
  return (
    <TableLayout
      className="max-h-full"
      tableOperateBtnsRender={<>


      </>}
      tableSearchRender={
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex gap-2 items-center">
            {/* {showButtons.includes('delete') && <AuthButton code='space:member:deleteSpace'>
          <Button variant='outline' onClick={() => { deleteSpaceRef.current?.open() }}>{t('page.space.deleteSpace')}</Button></AuthButton>}
        {showButtons.includes('transfer') && <AuthButton code={'space:member:transferSpace'}>
          <Button variant='outline' onClick={() => { transferSpaceRef.current?.open() }}>{t('page.space.transferSpace')}</Button>
        </AuthButton>}
        {showButtons.includes('setManager') && <AuthButton code={['space:member:setManager', 'space:member:setManagerByShowMember']}>
          <Button variant={type !== '1' ? 'default' : 'outline'} onClick={() => { setManagerRef.current?.open() }}>{t('page.space.setAdmin')}</Button></AuthButton>} */}
            {showButtons.includes('setManager') && <AuthButton code={['space:member:setManagerByShowMember']}>
              <Button variant={type !== '1' ? 'default' : 'outline'} onClick={() => { setManagerRef.current?.open() }}>{t('page.space.setAdmin')}</Button></AuthButton>}
            {showButtons.includes('import') && <AuthButton code='space:member:import'>
              <Button variant='outline' onClick={() => { importUserRef.current?.open() }}> <SvgIcon name="import"></SvgIcon> {t('common.import')}</Button>
            </AuthButton>}

            {showButtons.includes('batchRemove') && <AuthButton code='space:member:batchRemoveMember'>
              <Button variant='outline' onClick={() => { handleBatchRemove() }}>{t('page.system.menu.batchDel')}</Button>
            </AuthButton>}
            {showButtons.includes('addMember') && <AuthButton code='space:member:addMember'>
              <Button variant='default' onClick={() => { handleAdd() }}>
                <Plus size={14}></Plus>
                {t('page.space.addMember')}
              </Button>
            </AuthButton>}
          </div>
          <TableFormSearch options={searchOptions} onChange={setSearchParams as any} onReset={reset} onSearch={search as any}></TableFormSearch>
        </div>
      }

    >

      <Table
        rowKey="dataId"
        loading={loading}
        data={datalist}
        columns={columns}
        pagination={pagination}
        rowSelection={{
          // 禁用多选
          disabledFn(record) {
            const spaceRoleIds = record?.spaceRoleDetails?.map((item) => item.roleId) || []
            return spaceRoleIds.includes('4')
          }
        }}
        onRowSelectionChange={(e) => rowSelectionChange(e)}
      ></Table>

      {/* <SetManagerDialog ref={setManagerRef} onChange={() => { reload() }}></SetManagerDialog>
      <TransferSpaceDialog ref={transferSpaceRef} onChange={() => { reload() }}></TransferSpaceDialog>

      <DeleteSpaceDialog ref={deleteSpaceRef} onChange={() => { navigate({ to: '/' }) }}></DeleteSpaceDialog> */}
      <ImportUserDialog ref={importUserRef} onChange={() => { reload() }}></ImportUserDialog>
    </TableLayout >
  )
}

export default forwardRef(UserList)
