
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useContext } from "react";
import { useTranslation } from "react-i18next";
import CreateRole from "./role-operate-dialog";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { pageTypeContext, type pageTypeContextType } from "./context";
import { Button } from "@gce/ui";
import MemberDialog from './member-dialog'
import { roleByIdDelPost, rolePageGet, roleByIdUpdateStatusPost, type RolePageGetParams, type RolePageVO } from "@/servers";
import { roleNoOperateIds } from "../../sys-user/components/user-operate-dialog";
import AuthButton from "@/components/common/auth-button";
import TableOpButtonGroup from "@/components/table/table-operate-button-group";
import { Plus } from "lucide-react";
// type: system user
export default function index() {
  const { t } = useTranslation();
  // pageType渲染的页面类型
  const { pageType, togglepageType } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemRole = pageType === 'system';
  const { confirm } = useConfirm()
  const roleTypeOptions = [
    { value: 1, label: t('page.system.innerRole.title') },
    { value: 2, label: t('page.system.innerRole.customRole') },
  ]

  const { columns, pagination, data: datalist, loading, setSearchParams, setData, search, reset, reload } = useTable({
    apiParams: {
      queryType: isBuildInSystemRole ? '1' : '2',
      name: undefined,
    },
    apiFn: rolePageGet,
    columns: [
      { key: 'role_name', title: t('page.system.innerRole.name'), dataIndex: 'name', align: 'left', },

      {
        key: 'type', title: t('page.system.innerRole.roleType'), dataIndex: 'roleClassification', render(value) {
          return roleTypeOptions.find((item) => item.value === value)?.label || '-'
        }
      },
      { key: 'createTime', title: t('common.createTime'), dataIndex: 'createTime', width: '180px' },

      {
        key: 'op', title: t('common.operations'), dataIndex: 'op', width: 120, render(value, record, index) {
          /**在此处系统内置的角色不可以被编辑和删除，只能查看。自定义角色（数据权限范围内）可以新增、修改、删除。 */
          const editBtnShow = () => {
            if (!isBuildInSystemRole && record?.roleClassification === 1) {
              return false //非内置页面且是内置角色不展示编辑
            }
            if (isBuildInSystemRole) {
              //内置页面展示所有编辑
              return true
            }
            if (!isBuildInSystemRole && !roleNoOperateIds.includes(record?.id as string) && record?.roleClassification === 2) {
              //非内置页面 只展示非内置角色的编辑
              return true
            }

            return false
          }
          const delBtnShow = () => {
            if (!isBuildInSystemRole && record?.roleClassification === 1) {
              return false //非内置页面 且是内置角色不展示删除
            }
            if (!roleNoOperateIds.includes(record?.id as string)) {
              return true
            }
            return false
          }
          const renderList = [
            {
              label: t('common.edit'),
              code: ['system:role:edit', 'system:inner-role:edit'],
              isShow: editBtnShow(),
              onClick() { handleEditClick(record) },
            },
            {
              label: t('common.delete'),
              code: ['system:role:delete', 'system:inner-role:delete'],
              isShow: delBtnShow(), //自定义显示
              onClick() { handleDelItemClick(record) }, // 点击事件
            },
            {
              label: t('common.memberManage'),
              code: ['system:role:member', 'system:inner-role:member'],
              onClick() { handleMemberClick(record) },
            },
          ]
          return <TableOpButtonGroup
            renderList={renderList}
          ></TableOpButtonGroup>

        },
        fixed: 'right'
      }
    ]
  });

  const searchOptions: TableFormSearchConfig<RolePageGetParams> = {
    searchFields: !isBuildInSystemRole ? [
      {
        label: t('page.system.innerRole.roleType'), key: 'roleClassification', type: 'select', options: roleTypeOptions
      },
      { label: t('page.system.innerRole.name'), key: 'name', type: 'input', },

    ] : [{ label: t('page.system.innerRole.name'), key: 'name', type: 'input', },],
  }
  const modelRef = useRef<any>(null);
  const memberRef = useRef<any>(null);
  const { toast, message } = useToast();
  const statusChange = async (val: boolean, record: RolePageVO) => {
    const nextStatus = val ? 1 : 0;
    const { error } = await roleByIdUpdateStatusPost(record['id'] as string);
    if (!error) {
      message({
        description: t('common.updateSuccess'),
        variant: 'success'
      })
      setData((prev) => prev.map((item) => item.id === record.id ? { ...item, status: nextStatus } : item))
    }
  }
  // 删除API
  const handleDeleteAPI = (ids: string[], flag = false) => {
    confirm({
      desc: t('page.system.innerRole.confirmDelete'),
      async onOk() {
        const { error } = await roleByIdDelPost(ids[0])
        if (!error) {
          message({
            description: t('common.deleteSuccess'),
            // title: t('common.tip'),
            variant: 'success'
          })
          reload();
        }
      },
    });
  };
  //成员管理
  const handleMemberClick = async (item: any) => {
    memberRef.current?.open(item)
  };
  // 编辑
  const handleEditClick = async (item: any) => {
    modelRef.current?.open(item)
  };
  // 删除点击
  const handleDelItemClick = (item?: RolePageVO) => {
    if (item) {
      // 单个删除
      handleDeleteAPI([item.id as string])
    }
  }

  return <TableLayout
    title={pageType === 'system' ? t('page.system.innerRole.pageTitle') : t('page.system.innerRole.pageTitle1')}
    description=""
    tableSearchRender={
      <div className="flex items-center justify-between flex-wrap gap-4">
        <AuthButton code={['system:role:add', 'system:inner-role:add']}>
          <Button variant={'default'} onClick={() => { modelRef.current.open() }}>
            <Plus size={14}></Plus>
            {t('common.create')}
          </Button>
        </AuthButton>
        <SearchForm options={searchOptions} onChange={setSearchParams as any} onSearch={search as any} onReset={reset}></SearchForm>
      </div>
    }
  >

    <Table loading={loading} data={datalist} rowSelection={null}
      pagination={pagination}
      columns={columns}
    ></Table>
    <CreateRole ref={modelRef} onChange={reload} />
    <MemberDialog ref={memberRef} onChange={reload} />

  </TableLayout>
}
