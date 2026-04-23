

import { useConfirm } from "@/hooks/use-confirm";
import { Button } from "@gce/ui/components/button";
import { useToast } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useState, useContext, useEffect } from "react";
import { useTranslation } from "react-i18next";
import UserOperateDialog, { plaftFormManageId } from "./user-operate-dialog";
import CreateUserById from "./user-create-studentId-dialog";
import ImportUser from './import-user'
import ResetPwd from "./reset-pwd";
import TeamSpace from "./team-space";
import { useNavigate } from "@tanstack/react-router";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from "@/components/table/table-form-search";
import { Plus } from "lucide-react";
import { Switch } from "@gce/ui/components/switch";
import { pageTypeContext, type pageTypeContextType } from "./context";
import Tag from "@gce/ui/custom/tag";
import { sysUserByIdUpdateStatusPost, sysUserPageGet, roleListGet, sysUserDelPost, type SysUserPageVO, type SysUserPageGetParams, } from "@/servers";
import { TableLayout } from "@/components/table/table-layout";
import { isNotEmpty } from "@gce/ui";
import UserInfoTable from "@/components/common/user-info-table";
import SvgIcon from "@/components/common/svg-icon";
import TableOpButtonGroup from "@/components/table/table-operate-button-group";
import AuthButton from "@/components/common/auth-button";

/*
伍春光 9/29 13:52:07
    """
    内置角色 1平台管理 2二级管理 3个人空间 4空间所有者 5空间管理员 6空间查看 7空间开发
    """
    ROOT_MANAGE = 1
    TWO_LEVEL_MANAGE = 2
    PERSON_SPACE_USER = 3
    SPACE_OWNER = 4
    SPACE_ADMIN = 5
    SPACE_VIEW = 6
    SPACE_BUILD = 7
*/
// type: system user
export default function User() {
  const { confirm } = useConfirm()
  const { t } = useTranslation();
  // pageType渲染的页面类型
  // 后端根据当前登录用户的角色来判断是否是内置用户和非内置用户，前端内置用户和系统用户不需要处理页面渲染的类型来条件判断了
  const { pageType, togglepageType } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemUser = pageType === 'system'
  const [roleList, setRoleList] = useState<any[]>([])
  const modelRef = useRef<any>(null);
  const resetPwdRef = useRef<any>(null);
  const modelByIdRef = useRef<any>(null);
  const teamSpaceRef = useRef<any>(null);
  const importUserRef = useRef<any>(null);
  const { message } = useToast();
  const { columns, pagination, data: datalist, loading, setData, search, reset, reload, setSearchParams } = useTable({
    apiParams: {
      queryType: pageType === 'system' ? '1' : '2',
      status: undefined,
      roleIds: undefined,
      orgName: undefined,
      name: undefined,
      keyword: undefined,
    },
    apiFn: (param: SysUserPageGetParams) => {
      // 如果有数组转化成字符串，在请求参数拦截了返回api
      param.roleIds && (param.roleIds = (param.roleIds as any).join(','))
      return sysUserPageGet(param)
    },
    columns: [
      {
        key: 'username', title: t('page.system.innerUser.presonel'), dataIndex: 'username', render(value, record, index) {
          return <UserInfoTable username={record?.username} name={record?.name} sourceUserId={record?.sourceUserId}></UserInfoTable>
        }
      },
      {
        key: 'orgInfoList', title: t('page.space.org'), dataIndex: 'orgInfoList', render(value?: any[]) {
          return (value || []).map((item) => item.name).join(',') || '-'
        }
      },

      {
        key: 'roleInfoList', title: t('page.system.innerRole.role'), dataIndex: 'roleInfoList', width: '200px', render(value, record, index) {
          // return JSON.stringify(value)
          const dom = (value || []).map((item: any, index: number) => {
            return <Tag key={'roleList' + index} type="success" className="mr-1 mb-1">{item.name}</Tag>
          })
          return isNotEmpty(dom) ? dom : '-'
        }
      },
      { key: 'mobile', title: t('page.system.innerUser.mobile'), dataIndex: 'mobile', width: '140px' },
      { key: 'email', title: t('page.system.innerUser.email'), dataIndex: 'email', width: '120px' },
      {
        key: 'status', title: t('common.status'), dataIndex: 'status', width: '100px', render(value, record, _index) {
          return <AuthButton code={['system:user:disable/enable', 'system:inner-user:disable/enable']} action="disable">
            {/* @ts-ignore texts={[t('common.enable'), t('common.disable')]} */}
            <Switch checked={!!value} onCheckedChange={(e) => statusChange(e, record)}></Switch>
          </AuthButton>
        }
      },
      { key: 'createTime', title: t('common.createTime'), dataIndex: 'createTime' },
      { key: 'creatorName', title: t('common.creator'), dataIndex: 'creatorName' },

      {
        key: 'op', title: t('common.operations'), dataIndex: 'op', width: 160, render(value, record, index) {
          const roleIds = record?.roleInfoList?.map((item) => item.id) || []
          const editBtnShow = () => {
            if (isBuildInSystemUser) {
              return true
            }
            if (!roleIds.includes(plaftFormManageId) && !isBuildInSystemUser) {
              return true
            }
            return false
          }
          const resetPwdShow = () => {
            if (isBuildInSystemUser) {
              return true
            }
            if (!roleIds.includes(plaftFormManageId) && !isBuildInSystemUser) {
              return true
            }
            return false
          }
          const delBtnShow = () => {
            if (isBuildInSystemUser) {
              return true
            }
            if (!roleIds.includes(plaftFormManageId) && !isBuildInSystemUser) {
              return true
            }
            return false
          }

          const renderList = [
            {
              label: t('common.edit'),
              code: ['system:user:edit', 'system:inner-user:edit'],
              isShow: editBtnShow(),
              onClick() { handleEditClick(record) },
            },
            {
              label: t('page.system.modifyPwd'),
              code: ['system:user:modifyPwd', 'system:inner-user:modifyPwd'],
              isShow: resetPwdShow(),
              onClick() { handleResetPawword(record) },
            },
            {
              label: t('common.delete'),
              code: ['system:user:delete', 'system:inner-user:delete'],
              isShow: delBtnShow(), //自定义显示
              // className: 'text-error', // 按钮字体颜色
              onClick() { handleDelItemClick(record) }, // 点击事件
            },

            {
              label: t('page.system.innerUser.teamOq'),
              code: ['system:user:teamSpace', 'system:inner-user:teamSpace'],
              onClick() { handleTeamSpaceClick(record) },
            },
          ]
          return <TableOpButtonGroup
            renderList={renderList}
          ></TableOpButtonGroup>
        },
        fixed: 'right'
      }
    ]
  },
  );

  const searchOptions: TableFormSearchConfig<SysUserPageGetParams> = {
    searchFields: [
      { label: t('page.system.innerUser.usernameOrWordId'), key: 'keyword', type: 'input' },
      { label: t('page.system.innerUser.name'), key: 'name', type: 'input' },
      { label: t('page.space.orgName'), key: 'orgName', type: 'input' },
      {
        label: t('common.status'), key: 'status', type: 'select', options: [
          { label: t('common.enable'), value: true },
          { label: t('common.disable'), value: false }
        ]
      },
      {
        label: t('page.space.systemRole'), key: 'roleIds', type: 'multiSelect', options: roleList.map((item) => ({ label: item.name, value: item.id })),
      },
    ]
  }
  useEffect(() => {
    getBuildInRoleList()
  }, [])
  const statusChange = async (val: boolean, record: SysUserPageVO) => {
    const nextStatus = val ? 1 : 0;
    const { error } = await sysUserByIdUpdateStatusPost(record['id'] as string);
    if (!error) {
      message({
        description: t('common.updateSuccess'),
        variant: 'success'
      })
      setData((prev) => prev.map((item) => item.id === record.id ? { ...item, status: nextStatus } : item))
    }
  }
  const getBuildInRoleList = async () => {
    const { error, data } = await roleListGet({})
    if (!error) {
      setRoleList(data?.content || [])
    }
  }
  const handleSearchClick = (val: any = undefined) => {
    search(val)
  }
  // 删除API
  const handleDeleteAPI = (ids: string[] = [], flag = false) => {
    confirm({
      desc: t('page.system.innerUser.confirmDelete') + '?',
      async onOk() {
        const { error } = await sysUserDelPost(ids);
        if (!error) {
          message({
            description: t('common.deleteSuccess'),
            variant: 'success'
          })
          reload()
        }
      },
    });
  };
  // 编辑
  const handleEditClick = async (item?: any) => {
    modelRef.current.open(item)
  };

  // 删除点击
  const handleDelItemClick = (item?: SysUserPageVO) => {
    if (item) {
      // 单个删除
      handleDeleteAPI([item.id] as string[])
    }
  }
  // 重置密码
  const handleResetPawword = (item: any) => {
    resetPwdRef.current.open(item)
  }
  // 团队空间
  const handleTeamSpaceClick = (item: any) => {
    teamSpaceRef.current.open(item)
  }
  // 导入用户
  const importUserClick = (item: any = undefined) => {
    importUserRef.current.open(item)
  }
  return (
    <TableLayout
      title={pageType === 'system' ? t('page.system.innerUser.pageTitle') : t('page.system.innerUser.pageTitle1')}
      tableSearchRender={

        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex gap-2 items-center">
            <AuthButton code={['system:user:import', 'system:inner-user:import']}>
              <Button variant='outline' onClick={() => { importUserClick() }}><SvgIcon name="import"></SvgIcon> {t('common.import')}</Button>
            </AuthButton>
            <AuthButton code={['system:user:addById', 'system:inner-user:addById']}>
              <Button variant='outline' onClick={() => { modelByIdRef.current.open() }}>{t('page.system.innerUser.addUserByStudentId')}</Button>
            </AuthButton>
            <AuthButton code={['system:user:add', 'system:inner-user:add']}>
              <Button onClick={() => { handleEditClick() }}>
                <Plus></Plus>
                {t('common.create')}
              </Button>
            </AuthButton>
          </div>
          <SearchForm options={searchOptions} visibleThreshold={4} onChange={setSearchParams as any} onSearch={search as any} onReset={reset} labelWidth="85px"></SearchForm>
        </div>}
    // <SearchForm options={searchOptions} visibleThreshold={4} onChange={setSearchParams as any} onSearch={search as any} onReset={reset} labelWidth="85px"></SearchForm>}
    >

      <Table loading={loading} data={datalist} rowSelection={null} rowKey="user_id"
        pagination={pagination}
        columns={columns}
      ></Table>
      <UserOperateDialog ref={modelRef} onChange={reload} />
      <CreateUserById ref={modelByIdRef} onChange={reload} />
      <ResetPwd ref={resetPwdRef}></ResetPwd>
      <TeamSpace ref={teamSpaceRef}></TeamSpace>
      <ImportUser ref={importUserRef} onChange={reload}></ImportUser>
    </TableLayout>
  );
}
