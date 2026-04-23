

import { useConfirm } from "@/hooks/use-confirm";
import { Button, Switch } from "@gce/ui";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import MenuOperateDialog from "./menu-operate-dialog";
import { useNavigate } from "@tanstack/react-router";
import SearchForm, { type TableFormSearchConfig } from "@/components/table/table-form-search";
import Table from "@/components/table";
import { Plus } from "lucide-react";
import Tag from '@gce/ui/custom/tag'
import { sysMenuDelPost, sysMenuTreeGet, sysMenuUpdateStatusPost, type SysMenuTreeGetParams, type SysMenuTreeVO } from "@/servers";
import { TableLayout } from "@/components/table/table-layout";
import type { TableColumn } from "@/components/table/type";
import MoreOperate from "@/components/table/more-operate";
import AuthButton from "@/components/common/auth-button";
export default function SysMenu() {
  const { t } = useTranslation();
  const searchParams = {
    name: undefined,
    status: undefined,
    linkUrl: undefined
  }
  const [rowChecks, setRowChecks] = useState([])
  const searchOptions: TableFormSearchConfig<SysMenuTreeGetParams> = {
    searchFields: [
      { label: t('page.system.menu.name'), key: 'menuName', type: 'input', },
      { label: t('page.system.menu.linkUrl'), key: 'linkUrl', type: 'input', },
      {
        label: t('common.status'), key: 'status', type: 'select', options: [
          { label: t('common.enable'), value: 1 },
          { label: t('common.disable'), value: 0 }
        ]
      },

    ],
  }
  const columns: TableColumn<SysMenuTreeVO>[] = [
    {
      key: 'name', title: t('page.system.menu.name1'), dataIndex: 'name', align: 'left', width: '220px'
    },
    {
      key: 'type', title: t('page.system.database.databaseType'), dataIndex: 'type', render(value, record, index) {
        const type = value === 1 ? 'primary' : value === 2 ? 'success' : 'warning'
        const text = value === 1 ? t('page.system.menu.dir') : value === 2 ? t('page.system.menu.menu') : t('page.system.menu.btn')
        return <Tag type={type}>{text}</Tag>
        // return text
      }
    },
    { key: 'linkUrl', title: t('page.system.menu.linkUrl'), dataIndex: 'linkUrl', width: '220px' },
    {
      key: 'status', title: t('common.status'), dataIndex: 'status', render(value, record, index) {
        return <AuthButton code='system:menu:disable/enable' action="disable">
          <Switch checked={value === 1 ? true : false} onCheckedChange={(e) => statusChange(e, record, index as number)}></Switch>
        </AuthButton>
      }
    },
    {
      key: 'op', title: t('common.operations'), dataIndex: 'op', width: 140, render(value, record, index) {
        return <div className="flex items-center gap-2">
          <AuthButton code='system:menu:edit'>
            <Button variant="link" className="" onClick={() => { console.log('open'); modelRef.current?.open(record) }}>{t('common.edit')}</Button>

          </AuthButton>
          <AuthButton code='system:menu:delete'>
            <Button variant="link" className="" onClick={(e) => handleDelItemClick(record)}>{t('common.delete')}</Button>

          </AuthButton>
          {/* 开发模式下面展示添加子菜单 */}

          {import.meta.env.DEV && record?.type !== 3 && <MoreOperate renderList={[
            {
              label: '添加子菜单', onClick() {
                modelRef.current?.open(record, 'addChild')
              }
            }
          ]}>

          </MoreOperate>}
        </div>
      },
      fixed: 'right'
    }
  ]
  const [loading, setLoading] = useState(false);
  const [datalist, setDatalist] = useState<SysMenuTreeVO[]>([])
  const navigate = useNavigate()
  const modelRef = useRef<{ open: (menu?: SysMenuTreeVO, type?: string) => void }>(null);
  const { message } = useToast();
  const statusChange = async (e: boolean, record: any, index: number) => {
    const status = e ? 1 : 0;
    const { error, data } = await sysMenuUpdateStatusPost({
      id: record.id,
      status
    })
    if (!error) {
      record['status'] = status;
      getListAPI()
      message({
        type: 'success',
        description: t('common.operateSuccess')
      })
    }
  }
  const reload = () => {
    getListAPI()
  }
  const getListAPI = () => {
    setLoading(true)
    sysMenuTreeGet({ ...searchParams }).then((res) => {
      setDatalist(res.data?.content || [])
    }).finally(() => {
      setLoading(false)
    }
    )
  }

  const { confirm } = useConfirm()
  // 删除API
  const handleDeleteAPI = (ids: string[] = [], flag = false) => {
    confirm({
      desc: (!flag ? t('page.system.menu.confirmDelete') : t('page.system.menu.confirmBatchDelete')) + '?',
      async onOk() {
        const { error } = await sysMenuDelPost(ids)
        if (!error) {
          message({
            type: 'success',
            // title: t('common.tip'),
            description: !flag ? t('common.deleteSuccess') : t('common.batchDeleteSuccess')
          })
          reload()
        }
      },
    });
  };
  const rowSelectionChange = (val: any) => {
    // rowChecks = val;
    setRowChecks(val);
  }
  // 删除点击
  const handleDelItemClick = (item?: SysMenuTreeVO) => {
    if (item) {
      // 单个删除
      handleDeleteAPI([item.id])
    } else {
      // 批量删除
      if (!rowChecks.length) {
        return message({
          description: t('page.system.menu.selectDeleteMenu'),
          // title: t('common.tip'),
          variant: 'warning'
        })
      }
      handleDeleteAPI(rowChecks.map((item: any) => item.id), true)
    }
  }
  // 拖拽排序
  const handelDragSortClick = () => {
    navigate({
      to: '/menu/sort'
    })
  }
  const reset = () => {
    Object.assign(searchParams, {})
    handleOnSearchClick()
  }
  const handleOnSearchClick = (val?: Record<string, any>) => {
    Object.assign(searchParams, val || {})
    getListAPI()
  }
  useEffect(() => {
    getListAPI()
  }, [])

  return <TableLayout
    title={t('page.system.menu.title')}
    description=""
    tableSearchRender={
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AuthButton code='system:menu:batchDelete' action='hidden'>
            <Button variant="outline" onClick={() => { handleDelItemClick() }}>{t('common.batchDelete')}</Button>
          </AuthButton>
          <AuthButton code='system:menu:dragSort'>
            <Button variant="outline" onClick={() => { handelDragSortClick() }}>{t('page.system.menu.dragsort')}</Button>
          </AuthButton>
          <AuthButton code='system:menu:add'>
            <Button onClick={() => { modelRef.current?.open() }}>
              <Plus></Plus>
              {t('common.create')}
            </Button>
          </AuthButton>
        </div>
        <SearchForm options={searchOptions} onSearch={(val) => { handleOnSearchClick(val) }} onReset={reset}></SearchForm>
      </div>
    }
  >
    <Table loading={loading} data={datalist}
      rowKey='id'
      rowSelection
      treeTable
      // defaultExpandAll
      columns={columns}
      onRowSelectionChange={(e) => rowSelectionChange(e)}
    >
    </Table>
    <MenuOperateDialog ref={modelRef} onChange={() => { getListAPI() }}></MenuOperateDialog>
  </TableLayout>
}
