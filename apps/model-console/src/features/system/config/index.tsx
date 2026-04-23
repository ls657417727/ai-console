
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useState, useContext } from "react";
import { useTranslation } from "react-i18next";
import CreateConfig from "./config-operate-dialog";
import { useNavigate } from "@tanstack/react-router";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { Button, downloadBlob, Switch } from "@gce/ui";
import { configPageGet, configUpdatePost, type ConfigPageGetParams, type ConfigPageVO } from "@/servers";
import { Plus } from "lucide-react";

import { useDict } from "@/hooks/use-dict";
import { useDataOptions } from "./data";
import AuthButton from "@/components/common/auth-button";



// type: system user
export default function index() {
  const { t } = useTranslation();
  const { confirm } = useConfirm()
  const navigate = useNavigate()
  const { toast, message } = useToast();
  const [rowChecks, setRowChecks] = useState<string[]>([])
  const { systemTypes } = useDataOptions();
  const { columns, pagination, searchParams, data: datalist, total, loading, setSearchParams, setData, setPage, search, reset, reload } = useTable({
    apiParams: {
      name: undefined,
      type: undefined
    },
    apiFn: configPageGet,
    columns: [
      { key: 'name', title: t('page.system.systemConfig.name'), dataIndex: 'name' },
      {
        key: 'typeEnum', title: t('page.system.systemConfig.type'), dataIndex: 'typeEnum', render(value) {

          return systemTypes.find((item) => item.value === value)?.label || ''
        }
      },
      { key: 'key', title: t('page.system.systemConfig.key'), dataIndex: 'key' },
      // { key: 'value', title: t('page.system.systemConfig.value'), dataIndex: 'value' },
      {
        key: 'visible', title: t('common.status'), dataIndex: 'visible', render(value, record) {
          // return value ? t('page.system.systemConfig.showVisible') : t('page.system.systemConfig.hidenVisible')
          return <AuthButton code='system:config:disable/enable' action="disable">
            {/* @ts-ignore texts={[t('common.enable'), t('common.disable')]} */}
            <Switch checked={!!value} onCheckedChange={(e) => statusChange(e, record)}></Switch>
          </AuthButton>
        }
      },
      { key: 'createTime', title: t('common.createTime'), dataIndex: 'createTime' },
      { key: 'remark', title: t('common.remark'), dataIndex: 'remark' },
      {
        key: 'op', title: t('common.operations'), dataIndex: 'op', width: 120, render(value, record, index) {
          const renderBtn = <div>
            <AuthButton code='system:config:edit'>
              <Button variant="link" className="" onClick={() => handleEditClick(record)}>{t('common.edit')}</Button>
            </AuthButton>
          </div>

          return renderBtn
        },
        fixed: 'right'
      }
    ]
  });

  const searchOptions: TableFormSearchConfig<ConfigPageGetParams> = {
    searchFields: [
      { label: t('page.system.systemConfig.name'), key: 'name', type: 'input', },
      {
        label: t('page.system.systemConfig.type'), key: 'type', type: 'select', options: systemTypes
      },
      { label: t('page.system.systemConfig.key'), key: 'key', type: 'input', },
    ]
  }
  const modelRef = useRef<any>(null);
  const importRef = useRef<any>(null);
  const statusChange = async (val: boolean, record: any) => {
    const nextStatus = val ? 1 : 0;
    const { error } = await configUpdatePost({
      ...record,
      id: record.id,
      visible: val
    });
    if (!error) {
      message({
        description: t('common.updateSuccess'),
        // title: t('common.tip'),
        variant: 'success'
      })
      setData((prev) => prev.map((item) => item.id === record.id ? { ...item, visible: val } : item))
    }
  }
  // 编辑
  const handleEditClick = async (item?: ConfigPageVO) => {
    modelRef.current?.open(item)
  };
  return <TableLayout
    title={t('page.system.systemConfig.systemCong')}
    description=""
    tableSearchRender={
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex gap-2 items-center">
          <AuthButton code={'system:config:add'}>
            <Button variant={'default'} onClick={() => { modelRef.current.open() }}>
              <Plus size={14}></Plus>
              {t('common.create')}
            </Button>
          </AuthButton>
        </div>
        <SearchForm options={searchOptions} onChange={setSearchParams} onSearch={search} onReset={reset}></SearchForm>
      </div>

    }
  >

    <Table loading={loading} data={datalist}
      pagination={pagination}
      columns={columns}
      rowSelection={null}
    ></Table>
    <CreateConfig ref={modelRef} onChange={reload} />
  </TableLayout>
}
