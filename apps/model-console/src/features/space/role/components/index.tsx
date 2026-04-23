
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useState, useContext } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { Plus } from "lucide-react";
import { pageTypeContext, type pageTypeContextType } from "./context";
import { Button } from "@gce/ui";
import { spaceRoleDeletePost, spaceRolePageGet, type SpaceRolePageVO, type SpaceRolePageGetParams } from "@/servers";
import AuthButton from "@/components/common/auth-button";
import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";


/***
 *
 * 1内置空间角色、2空间角色
 *
 */
export default function SpaceRole() {
  const { t } = useTranslation();
  // pageType渲染的页面类型
  const { pageType, togglepageType, spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemRole = pageType === 'systemSpaceRole';
  const { confirm } = useConfirm()
  const navigate = useNavigate()
  const roleTypeOptions = [
    { value: 1, label: t('page.space.buildInSpaceRole') },
    { value: 2, label: t('page.space.customSpaceRole') },
  ]
  // const searchParams = {
  //   role_name: undefined,
  //   type: isBuildInSystemRole ? 1 : undefined,
  //   role_type: 1,//非空间角色

  // }
  const [rowChecks, setRowChecks] = useState<string[]>([])
  const { columns, pagination, searchParams, data: datalist, total, loading, setSearchParams, reset, setData, setPage, search, reload } = useTable({
    apiParams: {
      type: isBuildInSystemRole ? '1' : undefined, //自定义角色，默认不带参数
      name: undefined,
      spaceId: spaceId ? String(spaceId) : undefined
    },
    apiFn: spaceRolePageGet,
    columns: [
      { key: 'role_name', title: t('page.system.innerRole.name'), dataIndex: 'name', align: 'left', width: '400px' },

      {
        key: 'type', title: t('page.system.innerRole.roleType'), dataIndex: 'type', width: '300px', render(value) {
          return roleTypeOptions.find((item) => item.value === value)?.label || ''
        }
      },
      // { key: 'creator', title: t('common.creator'), dataIndex: 'creator' },
      { key: 'createdTime', title: t('common.createTime'), dataIndex: 'createdTime', minWidth: '180px' },

      {
        key: 'op', title: t('common.operations'), dataIndex: 'op', width: '200px', render(value, record, index) {
          // 空间所有者 4  空间管理员5 空间查看6 空间开发7
          const noDeleteIds = [4, 5, 6, 7, '4', '5', '6', '7'] //系统固定的空间角色ids
          const renderBtn = (record?.type === 2 && !isBuildInSystemRole || isBuildInSystemRole) && <div>
            <AuthButton code={['system:inner-space-role:edit', 'system:space-role:edit']}>
              <Button variant="link" className="" onClick={() => handleEditClick(record)}>{t('common.edit')}</Button>
            </AuthButton>
            {!noDeleteIds.includes(record?.id || 0) && <AuthButton code={['system:inner-space-role:delete', 'system:space-role:delete']}>
              <Button variant="link" className="" onClick={(e) => handleDelItemClick(record)}>{t('common.delete')}</Button>
            </AuthButton>}
          </div>

          return renderBtn
        },
        fixed: 'right'
      }
    ]
  });

  const searchOptions: TableFormSearchConfig<SpaceRolePageGetParams> = {
    searchFields: !isBuildInSystemRole ? [
      { label: t('page.system.innerRole.name'), key: 'name', type: 'input', },
      {
        label: t('page.system.innerRole.roleType'), key: 'type', type: 'select', options: roleTypeOptions
      },
    ] : [{ label: t('page.system.innerRole.name'), key: 'name', type: 'input', },],
  }
  const modelRef = useRef<any>(null);
  const { toast, message } = useToast();

  // 删除API
  const handleDeleteAPI = (ids: string[], flag = false) => {
    confirm({
      desc: t('page.system.innerRole.confirmDelete'),
      async onOk() {
        const { error } = await spaceRoleDeletePost({
          pks: ids,
          spaceId: spaceId as string
        })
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
  // 编辑
  const handleEditClick = async (item: any) => {
    handleAddOrEdit(item)
  };
  const rowSelectionChange = (val: SpaceRolePageVO[]) => {
    // rowChecks = val;
    setRowChecks(val.map((item) => item.id || ''));
  }
  // 删除点击
  const handleDelItemClick = (item?: any) => {
    if (item) {
      // 单个删除
      handleDeleteAPI([item.id as string])
    }
  }
  const handleAddOrEdit = (item?: any) => {
    if (isBuildInSystemRole) {
      // 内置空间角色页面
      navigate({
        to: '/inner-space-role/add',
        search: {
          id: item?.id || undefined
        }
      })
    } else {
      // 空间角色页面
      navigate({
        to: '/space/role/add',
        search: {
          id: item?.id || undefined
        }
      })
    }

  }
  if (!spaceId && !isBuildInSystemRole) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }
  return <TableLayout
    title={isBuildInSystemRole ? t('page.space.buildInSpaceRole') : t('page.space.spaceRole')}
    description=""
    tableSearchRender={
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex gap-2 items-center">
          {!isBuildInSystemRole && <AuthButton code={['system:inner-space-role:add', 'system:space-role:add']}>
            <Button variant={'default'} onClick={() => { handleAddOrEdit() }}>
              <Plus size={14}></Plus>
              {t('common.create')}
            </Button>
          </AuthButton>}
        </div>
        <SearchForm options={searchOptions} onChange={setSearchParams as any} onSearch={search} onReset={reset}></SearchForm>
      </div>
    }
    tableOperateBtnsRender={
      <>


      </>
    }
  >

    <Table loading={loading} data={datalist} rowSelection={null}
      pagination={pagination}
      columns={columns}
      onRowSelectionChange={(e) => rowSelectionChange(e)}
    ></Table>

  </TableLayout>
}
