
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import CreateDictDataType from "./components/dict-data/dict-data-operate-dialog";
import { useNavigate, useSearch } from "@tanstack/react-router";
import Table from "@/components/table";
import { TableLayout } from '@/components/table/table-layout'
import { Button, downloadBlob, Input, isNotEmpty, Switch } from "@gce/ui";
import { dictDataDelPost, dictDataExportBaseInfoPost, dictDataPageGet, dictDataUpdateBatchPost, dictDataUpdatePost, type DictDataPageVO, type DictDataUpdateBatchReqDTO, type DictTypePageGetParams, type DictTypeVO } from "@/servers";
import BreadcrumbComp from "@/components/breadcrumb";
import { Plus } from "lucide-react";
import SvgIcon from "@/components/common/svg-icon";
import AuthButton from "@/components/common/auth-button";
import LineClampTooltip from "@/components/common/line-clamp-tooltip";
// type: system user
type EditCacheProps = {
  'id'?: string; 'sort'?: number; 'value'?: string; 'remark'?: string; 'labelEn'?: string; 'label'?: string;
} & DictDataUpdateBatchReqDTO;
type ErrorProps = {

  [x: string]: {
    value?: boolean;
    label?: boolean;
  }
}
export default function DictData() {
  const { t } = useTranslation();
  const { confirm } = useConfirm()
  const { toast, message } = useToast();
  const { id, name, type } = useSearch({ from: '/_authenticated/sys-dict/data/' })
  const [rowChecks, setRowChecks] = useState<string[]>([])
  //错误文字
  const errorMessage = {
    'label': t('page.system.dictData.pleaseDictLabel'),
    'value': t('page.system.dictData.pleaseInputDictValue')
  }
  /**是否有错误 */
  const [errors, setErrors] = useState<ErrorProps>({})
  const [isEdit, setIsEdit] = useState(false);
  const { columns, pagination, searchParams, data: datalist, page, pageSize, total, loading, setLoading, setSearchParams, setData, setPage, search, reset, reload } = useTable({
    apiParams: {
      dictType: type
    },
    apiFn: dictDataPageGet,
    columns: [
      {
        key: 'sort', title: t('page.system.dictData.order'), dataIndex: 'sort', width: '100px', render(value, record, index) {

          if (!isEdit) return value ?? '-';
          const editedSort = editCache[record?.id as string]?.sort ?? value;
          return (
            <Input
              type="number"
              min={0}
              value={editedSort}
              onChange={e => handleInputChange(
                e.target.value ? parseInt(e.target.value) : 0,
                'sort',
                record as DictDataPageVO
              )}
            />
          );
        },
      },

      {
        key: 'label', title: isEdit ? <><span className="text-error">*</span> {t('page.system.dictData.label')}</> : t('page.system.dictData.label'), dataIndex: 'label', width: '170px', render(value, record, index) {

          if (isEdit) {
            const editLabel = editCache[record?.id as string]?.label ?? value;
            return <div className="flex flex-col gap-1">
              <Input
                value={editLabel}
                placeholder={t('common.pleaseInput')}
                onChange={(e) => { handleInputChange(e.target.value, 'label', record as DictDataPageVO) }}>
              </Input>
              <LineClampTooltip className="text-xs text-error">{errors[record?.id || '']?.label && errorMessage['label']}</LineClampTooltip>
            </div>
          }
          return value || '-'
        },
      },
      {
        key: 'labelEn', title: t('page.system.dictData.labelEn'), dataIndex: 'labelEn', width: '170px', render(value, record, index) {

          if (isEdit) {
            const editLabelEn = editCache[record?.id as string]?.labelEn ?? value;
            return <Input
              value={editLabelEn}
              placeholder={t('common.pleaseInput')}
              onChange={(e) => { handleInputChange(e.target.value, 'labelEn', record as DictDataPageVO) }}>
            </Input>
          }
          return value || '-'
        },
      },
      {
        key: 'value', title: isEdit ? <><span className="text-error">*</span> {t('page.system.dictData.value')}</> : t('page.system.dictData.value'), dataIndex: 'value', width: '170px', render(value, record, index) {

          if (isEdit) {
            const editValue = editCache[record?.id as string]?.value ?? value;
            return <div className="flex-col flex gap-1">
              <Input
                value={editValue}
                placeholder={t('common.pleaseInput')}
                onChange={(e) => { handleInputChange(e.target.value, 'value', record as DictDataPageVO) }}>
              </Input>
              <LineClampTooltip className="text-xs text-error">{errors[record?.id || '']?.value && errorMessage['value']}</LineClampTooltip>
            </div>
          }
          return value || '-'
        },
      },
      // { key: 'dictType', title: t('page.system.dictType.type'), dataIndex: 'dictType' },

      {
        key: 'remark', title: t('common.remark'), dataIndex: 'remark', width: '170px', render(value, record, index) {

          if (isEdit) {
            const editRemark = editCache[record?.id as string]?.remark ?? value;
            return <Input
              value={editRemark}
              placeholder={t('common.pleaseInput')}
              onChange={(e) => { handleInputChange(e.target.value, 'remark', record as DictDataPageVO) }}>
            </Input>
          }
          return value || '-'
        },
      },
      {
        key: 'statusEnum', title: t('common.status'), dataIndex: 'statusEnum', width: '100px', render(value, record) {
          // return <>
          //   {record?.['statusEnum'] === 'DISABLE' ? t('common.disable') : t('common.enable')}
          // </>
          return <AuthButton code='system:dictData:disable/enable' action="disable">
            <Switch checked={record?.['statusEnum'] !== 'DISABLE'} onCheckedChange={(val) => handleSwitch(record as DictDataPageVO, val as boolean)}></Switch>
          </AuthButton>
        }
      },
      {
        key: 'dictBy', title: t('page.system.dictData.dictBy'), dataIndex: 'dictType', render(value, record, index) {
          return <>
            {name}{/* /{value} */}
          </>
        },
      },

      // { key: 'creator', title: t('common.creator'), dataIndex: 'creator' },
      { key: 'createTime', title: t('common.createTime'), dataIndex: 'createTime', width: '180px' },

      {
        key: 'op', title: t('common.operations'), dataIndex: 'op', width: 120, render(value, record, index) {
          const renderBtn = <div>
            <AuthButton code='system:dictData:edit'>
              <Button variant="link" className="" onClick={() => handleEditClick(record)}>{t('common.edit')}</Button>
            </AuthButton>
            <AuthButton code='system:dictData:delete'>
              <Button variant="link" onClick={() => handleDelete(record)}> {t('common.delete')}</Button>
            </AuthButton>
            {/* 平台管理员角色不展示删除按钮 */}
          </div>

          return renderBtn
        },
        fixed: 'right'
      }
    ]
  });
  const modelRef = useRef<any>(null);

  // 状态
  const [editCache, setEditCache] = useState<Record<string, EditCacheProps>>({});

  // 输入处理
  const handleInputChange = (value: any, field: keyof DictDataPageVO, record: DictDataPageVO) => {
    const { id } = record;
    if (!id) return;
    setEditCache(prev => {
      const result = {
        ...prev,
        [id]: { ...prev[id], [field]: value ?? '' }
      }
      // 不为空执行校验
      isNotEmpty(errors) && validate(Object.values(result))
      return result
    });
  };
  const handleSwitch = async (item: DictDataPageVO, val: boolean) => {
    // console.log(val)
    // 修改状态
    // setData(())

    const { error, data } = await dictDataUpdatePost({
      ...item,
      id: item.id,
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

  const rowSelectionChange = (val: any[]) => {
    // rowChecks = val;
    setRowChecks(val.map((item) => item.id as string));
  }

  const handleExport = async () => {
    const { error, data } = await dictDataExportBaseInfoPost(
      {
        dictType: type,
      },
      {
        responseType: 'blob'
      }
    )
    if (!error) {
      downloadBlob(data as unknown as Blob, `导出-${name ? name + '-' : ''}字典数据.xlsx`)
    }
  }
  const handleDelete = (item?: any) => {
    const isBatch = item ? false : true
    const ids = isBatch ? rowChecks : [item.id]
    confirm({
      desc: isBatch ? t('page.system.dictData.confirmBatchDelText') : t('page.system.dictData.confirmDelText'),
      async onOk() {
        const { error } = await dictDataDelPost(ids, { ids: id });
        if (!error) {
          message({
            description: isBatch ? t('common.batchDeleteSuccess') : t('common.deleteSuccess'),
            // title: t('common.tip'),
            variant: 'success'
          })
          reload()
        }
      },
    });
  }
  const handleBatchDelete = () => {
    if (rowChecks.length === 0) {
      return toast.warning(t('page.system.dictData.pleaseSelectDelDictData'))
    }
    handleDelete()
  }
  // 校验
  const validate = (list: any[]) => {
    const validateErrors: ErrorProps = {};
    list.forEach((item) => {
      if (!item.value || !item.label) {
        if (item.id) {
          Object.assign(validateErrors, {
            [item.id]: {
              value: Boolean(!item.value),
              label: Boolean(!item.label)
            }
          })
        }
      }
    })
    setErrors(validateErrors)
    return !isNotEmpty(validateErrors)
  }
  // 保存编辑
  const handleSaveClick = async () => {
    const list = Object.values(editCache)
    const isEmpty: boolean = validate(list)
    if (!isEmpty) {
      return message({
        type: 'error',
        title: t('components.formComponent.isRequired')
      })
    }
    setLoading(true);
    const { error, data } = await dictDataUpdateBatchPost(list)
    setLoading(false);
    if (!error) {
      // 编辑成功后
      reload();
      handleCancelEdit()
      message({
        type: 'success',
        title: t('common.saveSuccess')
      })
    }
  }
  // 批量编辑
  const handleBatchEdit = () => {
    buildDataMap();
    setIsEdit(true);
  }
  // 取消编辑
  const handleCancelEdit = () => {
    setEditCache({})
    setErrors({})
    setIsEdit(false);
  }
  // 构建data map
  const buildDataMap = () => {
    const result = {} as any
    datalist.forEach(item => {
      result[item.id] = {
        id: item.id,
        label: item.label,
        labelEn: item.labelEn,
        value: item.value,
        remark: item.remark,
        sort: item.sort,
      } as EditCacheProps;
    })
    setEditCache(result);
  }

  useEffect(() => {
    setErrors({})
    // 分页情况，数据变化时，表单重置
    setEditCache({})
  }, [page, pageSize])
  return <TableLayout
    title={
      <div className="flex flex-col gap-4">
        <BreadcrumbComp
          backUrl="/sys-dict"
          list={[
            { name: t('page.system.dictManage.title'), to: '/sys-dict' },
            { name: t('page.system.dictType.dictData'), to: '/sys-dict/data' },
          ]}
        ></BreadcrumbComp>
        <div>
          {name}
        </div>
      </div>
    }
    description=""
    // tableSearchRender={
    //   <SearchForm options={searchOptions} onChange={setSearchParams} onSearch={search}></SearchForm>
    // }
    tableOperateBtnsRender={
      <>

        <AuthButton code='system:dictData:batchRemove'>
          <Button variant={'outline'} onClick={() => { handleBatchDelete() }}>
            {t('common.batchDelete')}
          </Button>
        </AuthButton>
        <AuthButton code='system:dictData:export'>
          <Button variant={'outline'} onClick={() => { handleExport() }}>
            <SvgIcon name="import"></SvgIcon>
            {t('page.system.dictType.export')}
          </Button>
        </AuthButton>
        <AuthButton code='system:dictData:batchEdit'>

          {isEdit && <Button variant={'outline'} className="text-warning hover:text-warning border-warning" onClick={() => { handleCancelEdit() }}>
            {t('common.cancelEdit')}
          </Button>}

          {!isEdit && <Button variant={'outline'} onClick={() => { handleBatchEdit() }}>
            {t('common.batchEdit')}
          </Button>}
          {isEdit && <Button variant={'default'} onClick={() => { handleSaveClick() }}>
            {t('common.saveEdit')}
          </Button>}
        </AuthButton>
        <AuthButton code='system:dictData:add'>
          <Button variant={'default'} onClick={() => { modelRef.current.open() }}>
            <Plus size={14}></Plus>
            {t('common.create')}
          </Button>
        </AuthButton>


      </>
    }
  >

    <Table loading={loading} data={datalist}
      pagination={pagination}
      columns={columns}
      rowSelection
      onRowSelectionChange={(e) => rowSelectionChange(e)}
    ></Table>
    <CreateDictDataType type={type} ref={modelRef} onChange={reload} />
  </TableLayout>
}
