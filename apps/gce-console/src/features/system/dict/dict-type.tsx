
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import CreateDictType from "./components/dict-type-operate-dialog";
import { useNavigate } from "@tanstack/react-router";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { Button, downloadBlob, Switch } from "@gce/ui";
import DictTypeImportDialog from './components/dict-type-import-dialog'
import { dictDataExportBaseInfoPost, dictTypePageGet, dictTypeUpdatePost, type DictTypePageGetParams, type DictTypeVO } from "@/servers";
import { Plus } from "lucide-react";
import SvgIcon from "@/components/common/svg-icon";
import AuthButton from "@/components/common/auth-button";
// type: system user
export default function DictType() {
  const { t } = useTranslation();
  const { confirm } = useConfirm()
  const navigate = useNavigate()
  const { toast, message } = useToast();

  const [rowChecks, setRowChecks] = useState<string[]>([])
  const { columns, pagination, searchParams, data: datalist, total, loading, setSearchParams, setData, setPage, search, reset, reload } = useTable({
    apiParams: {
      name: undefined,
      type: undefined
    },
    apiFn: dictTypePageGet,
    columns: [
      { key: 'name', title: t('page.system.dictType.name'), dataIndex: 'name' },
      { key: 'type', title: t('page.system.dictType.type'), dataIndex: 'type' },
      { key: 'remark', title: t('common.remark'), dataIndex: 'remark' },

      {
        key: 'statusEnum', title: t('common.status'), dataIndex: 'statusEnum', width: '100px', render(value, record) {
          // return <>
          //   {record?.['statusEnum'] === 'DISABLE' ? t('common.disable') : t('common.enable')}
          // </>
          return <AuthButton code={'system:dictType:disable/enable'} action="disable">
            <Switch checked={record?.['statusEnum'] !== 'DISABLE'} onCheckedChange={(val) => handleSwitch(record as DictTypeVO, val as boolean)}></Switch>
          </AuthButton>
        }
      },
      { key: 'createTime', title: t('common.createTime'), dataIndex: 'createTime', width: '180px' },

      // { key: 'creator', title: t('common.creator'), dataIndex: 'creator' },

      {
        key: 'op', title: t('common.operations'), dataIndex: 'op', width: 140, render(value, record, index) {
          const renderBtn = <div className="flex items-center gap-2">
            <AuthButton code='system:dictType:edit'>
              <Button variant="link" className="" onClick={() => handleEditClick(record)}>{t('common.edit')}</Button>

            </AuthButton>
            <AuthButton code='system:dictType:dictData'>
              <Button variant="link" onClick={() => handleDictDataClick(record)}> {t('page.system.dictType.dictData')}</Button>

            </AuthButton>
          </div>

          return renderBtn
        },
        fixed: 'right'
      }
    ]
  });

  const searchOptions: TableFormSearchConfig<DictTypePageGetParams> = {
    searchFields: [
      { label: t('page.system.dictType.name'), key: 'name', type: 'input', },
      { label: t('page.system.dictType.type'), key: 'type', type: 'input', },
    ]
  }
  const modelRef = useRef<any>(null);
  const importRef = useRef<any>(null);
  const handleSwitch = async (item: DictTypeVO, val: boolean) => {
    // console.log(val)
    // 修改状态
    // setData(())

    const { error, data } = await dictTypeUpdatePost({
      id: item.id,
      name: item.name,
      statusEnum: val ? 'ENABLE' : 'DISABLE'
    })
    if (!error) {
      message({
        type: 'success',
        title: t('common.operateSuccess')
      })
      // reload()
      setData((prev) => prev.map((ele) => ele.id === item.id ? ({ ...ele, statusEnum: val ? 'ENABLE' : 'DISABLE' }) : ele))
    }
  }
  // 编辑
  const handleEditClick = async (item: any) => {
    modelRef.current?.open(item)
  };
  // 编辑
  const handleDictDataClick = async (item?: DictTypeVO) => {
    navigate({
      to: '/sys-dict/data',
      search: {
        id: item?.id as string,
        type: item?.type as string,
        name: item?.name
      }
    })
  };
  const rowSelectionChange = (val: DictTypeVO[]) => {
    // rowChecks = val;
    setRowChecks(val.map((item) => item.id as string));
  }

  const handleExport = async () => {
    if (rowChecks.length === 0) {
      return toast.warning(t('page.system.dictType.pleaseSelectExportDict'))
    }
    // 处理数据，从当前页查找
    const selectRowDatas: (DictTypeVO | undefined)[] = rowChecks.map((dictId: string) => {
      const findItem = datalist.find((item) => dictId === item.id)
      return findItem
    }).filter(item => item)
    const { error, data } = await dictDataExportBaseInfoPost(
      {
        dictTypes: (selectRowDatas || []).map((item) => item?.type).join(',')
      },
      {
        responseType: 'blob'
      }
    )
    if (!error) {
      downloadBlob(data as unknown as Blob, '导出的字典数据.xlsx')
    }
  }

  const handleImport = () => {
    importRef.current?.open()
  }
  return <TableLayout
    title={t('page.system.dictManage.title')}
    description=""
    tableSearchRender={
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AuthButton code='system:dictType:import'>
            <Button variant={'outline'} onClick={() => { handleImport() }}>
              <SvgIcon name="import"></SvgIcon>
              {t('page.system.dictType.import')}
            </Button>
          </AuthButton>
          <AuthButton code='system:dictType:export'>
            <Button variant={'outline'} onClick={() => { handleExport() }}>
              <SvgIcon name="export"></SvgIcon>
              {t('page.system.dictType.export')}
            </Button>
          </AuthButton>
          <AuthButton code='system:dictType:add'>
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
      rowSelection
      onRowSelectionChange={(e) => rowSelectionChange(e)}
    ></Table>
    <CreateDictType ref={modelRef} onChange={reload} />
    <DictTypeImportDialog ref={importRef} onChange={reload}></DictTypeImportDialog>
  </TableLayout>
}
