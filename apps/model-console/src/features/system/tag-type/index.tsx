import { useCallback, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { Button } from '@gce/ui'
import Table from '@/components/table'
import { type TableColumn } from '@/components/table/type'
import { TableLayout } from '@/components/table/table-layout'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { useTable } from '@/hooks/use-table'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import {
  userTagTypeDelPost,
  userTagTypePageGet,
  type UserTagTypePageGetParams,
  type UserTagTypePageVO,
} from '@/servers'
import TagTypeDialog, { type TagTypeDialogRef } from './tag-type-dialog'
import AuthButton from '@/components/common/auth-button'

type TagTypePageParams = UserTagTypePageGetParams & { name?: string }
type TagTypeItem = UserTagTypePageVO & { createTime?: string; createUser?: string }

const resetParams = (): TagTypePageParams => ({
  current: 1,
  size: 10,
  name: undefined,
  createUserName: undefined
})

export default function TagTypePage() {
  const { t } = useTranslation()
  const dialogRef = useRef<TagTypeDialogRef>(null)
  const { confirm } = useConfirm()
  const { toast } = useToast()
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const { pagination, data, loading, search, reload, setLoading, setSearchParams, reset } = useTable({
    pageSize: 10,
    apiParams: resetParams(),
    // 直接透传筛选参数，方便后续扩展查询条件
    apiFn: (params: TagTypePageParams) => userTagTypePageGet(params),
  })

  const searchOptions: TableFormSearchConfig<TagTypePageParams> = useMemo(() => ({
    searchFields: [
      {
        label: t('tagType.search.name'),
        key: 'name',
        type: 'input',
      },
      {
        label: t('tagType.search.creator'),
        key: 'createUserName',
        type: 'input',
      },
    ],
  }), [])

  const list = (data as TagTypeItem[]) || []

  // 删除前走统一的二次确认，避免误操作
  const handleDelete = useCallback((ids: string[]) => {
    if (!ids.length) {
      toast.warning(t('tagType.selectWarning'))
      return
    }
    confirm({
      desc: t('tagType.deleteConfirm', { count: ids.length }),
      onOk: async () => {
        const { error } = await userTagTypeDelPost(ids)
        if (error) return
        toast.success(t('common.deleteSuccess'))
        setSelectedIds([])
        reload()
      },
    })
  }, [confirm, reload, setLoading, t, toast])

  const columns: TableColumn<TagTypeItem>[] = useMemo(() => [
    {
      key: 'name',
      title: t('tagType.columns.name'),
      dataIndex: 'name',
      align: 'left',
      width: 240
    },
    {
      key: 'description',
      title: t('tagType.columns.description'),
      dataIndex: 'description',
      align: 'left',
      render: (value) => value || '-',
      width: 240
    },
    {
      key: 'createTime',
      title: t('tagType.columns.createTime'),
      dataIndex: 'createTime',
      align: 'left',
      render: (value) => value || '-',
      width: 240
    },
    {
      key: 'createUserName',
      title: t('tagType.columns.creator'),
      dataIndex: 'createUserName',
      align: 'left',
      render: (value) => value || '-',
      width: 240
    },
    {
      key: 'tagCount',
      title: t('tagType.columns.tagCount'),
      dataIndex: 'tagCount',
      align: 'left',
      render: (value) => value || '-',
      width: 100
    },
    {
      key: 'op',
      title: t('common.operations'),
      dataIndex: 'op',
      width: 120,
      render: (_value, record) => (
        record &&
        <div className="flex items-center gap-2">
          <AuthButton
            code="user-tag-type:edit"
          >
            <Button
              variant="link"
              onClick={() => dialogRef.current?.open(
                record?.id
                  ? { id: record.id, name: record.name ?? '', description: record.description ?? '' }
                  : undefined
              )}
            >
              {t('common.edit')}
            </Button>
          </AuthButton>
          <AuthButton
            code="user-tag-type:delete"
          >
            <Button variant="link" onClick={() => handleDelete(record.id ? [record.id] : [])}>
              {t('common.delete')}
            </Button>
          </AuthButton>
        </div>
      ),
    },
  ], [handleDelete, t])

  // 统一处理创建/编辑成功后的刷新和选中状态清理
  const handleSuccess = () => {
    setSelectedIds([])
    reload()
  }

  return (
    <TableLayout
      title={t('tagType.title')}
      tableSearchRender={
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <AuthButton code='user-tag-type:batchDelete'>
              <Button variant="outline" onClick={() => handleDelete(selectedIds)}>
                {t('common.batchDelete')}
              </Button>
            </AuthButton>
            <AuthButton code='user-tag-type:add'>
              <Button variant="default" onClick={() => dialogRef.current?.open()}>
                <Plus size={14} />
                {t('common.create')}
              </Button>
            </AuthButton>
          </div>
          <SearchForm
            options={searchOptions}
            onChange={(values) => {
              setSelectedIds([])
              setSearchParams(values as any)
            }}
            onSearch={(values) => {
              setSelectedIds([])
              search(values)
            }}
            onReset={() => {
              setSelectedIds([])
              reset()
            }}
          />
        </div>
      }
    >
      <Table
        data={list}
        loading={loading}
        columns={columns}
        rowSelection
        rowKey="id"
        pagination={pagination}
        onRowSelectionChange={(rows) => setSelectedIds(rows.map((row) => row.id || '').filter(Boolean))}
      />

      <TagTypeDialog ref={dialogRef} onSuccess={handleSuccess} />
    </TableLayout>
  )
}
