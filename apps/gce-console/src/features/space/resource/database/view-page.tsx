import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  databaseListGet,
  databaseTableDataByDataIdGet,
  databaseTableDataCreatePost,
  databaseTableDataDeletePost,
  databaseTableDataExportByTableIdGet,
  databaseTableDataImportTemplateByTableIdGet,
  databaseTableDataImportPost,
  databaseTableDataUpdateByDataIdPost,
  databaseTableProductionDataByTableIdGet,
  databaseTableDeletePost,
  databaseTableListGet,
  databaseTableTestDataByTableIdGet,
  databaseTableUpdateByTableIdPost,
  type DatabaseListGetParams,
  type DatabaseTableDataExportByTableIdGetParams,
  type DatabaseTableDataByDataIdGetParams,
  type DatabaseTableProductionDataByTableIdGetParams,
  type DatabaseTableListGetParams,
  type DatabaseTableTestDataByTableIdGetParams,
} from '@/servers'
import type {
  GetSpaceDatabaseDetail,
  GetSpaceDatabaseTableDetail,
  PageDataDictContentItem,
  TableHeadSchema,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  downloadBlob,
} from '@gce/ui'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import BreadcrumbComp from '@/components/breadcrumb'
import DialogComp from '@/components/common/dialog'
import EmptyComp from '@/components/common/empty-comp'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { ViewLayout } from '@/components/layout/view-layout'
import AutoPagination from '@/components/pagination/auto-pagination'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import Upload from '@/components/upload'
import TableStructureEditor, {
  DEFAULT_SPACE_DB_FIELD_NAME_SET,
} from './table-structure-editor'
import { cacheDatabaseDetail, readCachedDatabaseDetail } from './utils'

type TableStructureValue = {
  name: string
  description: string
  head: TableHeadSchema[]
}

type DataMode = 'test' | 'production'
type DataRowItem = PageDataDictContentItem & { _rowKey: string }

type DataPanelProps = {
  mode: DataMode
  table?: GetSpaceDatabaseTableDetail
  spaceId: number
}

const getFieldDisplayLabel = (field: TableHeadSchema) => {
  const label = field.description || field.name
  return field.type_ ? `${label} (${field.type_})` : label
}

const NUMERIC_FIELD_TYPES = new Set([
  'number',
  'integer',
  'int',
  'float',
  'double',
  'decimal',
])
const BOOLEAN_FIELD_TYPES = new Set(['boolean', 'bool'])
const DATETIME_T_FORMAT_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/

const getFieldInputExamplePlaceholder = (
  field: TableHeadSchema,
  t: TFunction
) => {
  const type = field.type_?.toLowerCase() ?? ''

  if (NUMERIC_FIELD_TYPES.has(type)) {
    return type === 'integer' || type === 'int'
      ? t('inputExampleInteger')
      : t('inputExampleNumber')
  }

  if (BOOLEAN_FIELD_TYPES.has(type)) {
    return t('inputExampleBoolean')
  }

  if (type === 'date') {
    return t('inputExampleDate')
  }

  if (type === 'datetime') {
    return t('inputExampleDatetime')
  }

  if (type === 'time') {
    return t('inputExampleTime')
  }

  return t('inputExampleText')
}

const renderFieldColumnTitle = (field: TableHeadSchema) => (
  <span className='inline-flex items-center gap-1'>
    {!field.isNullable && <span className='text-error'>*</span>}
    <span>{field.description || field.name}</span>
    {field.type_ && (
      <span className='text-text-regular text-xs'>({field.type_})</span>
    )}
  </span>
)

const buildDataColumns = (
  head: TableHeadSchema[],
  t: TFunction,
  sample?: PageDataDictContentItem
): TableColumn<DataRowItem>[] => {
  const columns: TableColumn<DataRowItem>[] = [
    {
      key: 'index',
      title: t('columnIndex'),
      dataIndex: 'index',
      width: 80,
      render: (_value, _record, index) => index! + 1,
    },
  ]

  head.forEach((field) => {
    columns.push({
      key: field.name,
      title: renderFieldColumnTitle(field),
      dataIndex: field.name as keyof PageDataDictContentItem,
      render: (_value, record) => {
        const data = (record as Record<string, unknown>) || {}
        const payload = (data as Record<string, unknown>).data as
          | Record<string, unknown>
          | undefined
        const value =
          payload && field.name in payload
            ? payload[field.name]
            : data[field.name]
        if (value === null || value === undefined) return '-'
        if (typeof value === 'string') {
          const type = field.type_?.toLowerCase()
          if (type === 'datetime' && DATETIME_T_FORMAT_PATTERN.test(value)) {
            return value.replace('T', ' ')
          }
          return value
        }
        if (typeof value === 'number') return value
        if (typeof value === 'boolean') return value ? 'true' : 'false'
        try {
          return JSON.stringify(value)
        } catch {
          return String(value)
        }
      },
    })
  })

  columns.push({
    key: 'op',
    title: t('actions'),
    dataIndex: 'op',
    width: 120,
    render: (_value, record) => {
      const data = record as Record<string, unknown>
      const id = typeof data.id === 'number' ? data.id : Number(data.id)
      return <span data-row-id={Number.isNaN(id) ? undefined : id} />
    },
  })

  return columns
}

function DatabaseTableDataPanel({ mode, table, spaceId }: DataPanelProps) {
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const { t } = useTranslation('space')
  const [loading, setLoading] = useState(false)
  const [list, setList] = useState<DataRowItem[]>([])
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  })
  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [editLoading, setEditLoading] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [exportLoading, setExportLoading] = useState(false)
  const [templateLoading, setTemplateLoading] = useState(false)
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({})
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [editFieldValues, setEditFieldValues] = useState<
    Record<string, string>
  >({})
  const [editFieldErrors, setEditFieldErrors] = useState<
    Record<string, string>
  >({})
  const [editFields, setEditFields] = useState<TableHeadSchema[]>([])
  const [editRecordId, setEditRecordId] = useState<number | null>(null)

  const isTestMode = mode === 'test'
  const fields = table?.head || []
  const createFields = useMemo(
    () =>
      fields.filter(
        (field) => !DEFAULT_SPACE_DB_FIELD_NAME_SET.has(field.name)
      ),
    [fields]
  )

  const fetchData = async (params?: { page?: number; size?: number }) => {
    if (!table?.table_id) return
    const query:
      | DatabaseTableTestDataByTableIdGetParams
      | DatabaseTableProductionDataByTableIdGetParams = {
      space_id: spaceId,
      page: params?.page ?? pagination.current,
      size: params?.size ?? pagination.pageSize,
    }
    setLoading(true)
    const api = isTestMode
      ? databaseTableTestDataByTableIdGet
      : databaseTableProductionDataByTableIdGet
    const { data, error } = await api(table.table_id, query)
    setLoading(false)
    if (error) return
    const content = data?.content || []
    const mapped = content.map((item, index) => {
      const dataItem = item as Record<string, unknown>
      const rawId =
        typeof dataItem.id === 'number' ? dataItem.id : Number(dataItem.id)
      const rowKey =
        rawId && !Number.isNaN(rawId)
          ? String(rawId)
          : `${(query.page ?? 1) - 1}-${index}`
      return { ...(item as PageDataDictContentItem), _rowKey: rowKey }
    })
    setList(mapped)
    setPagination((prev) => ({
      ...prev,
      current: query.page ?? prev.current,
      pageSize: query.size ?? prev.pageSize,
      total: data?.page?.total || 0,
    }))
  }

  useEffect(() => {
    if (!table?.table_id) {
      setList([])
      return
    }
    fetchData({ page: 1 })
  }, [table?.table_id, mode])

  const columns = useMemo(
    () => buildDataColumns(fields, t, list[0]),
    [fields, list, t]
  )

  const buildFieldValues = (
    source?: Record<string, unknown>,
    options?: { useDefault?: boolean; targetFields?: TableHeadSchema[] }
  ) => {
    const valuesSource =
      source && typeof source.data === 'object' && source.data !== null
        ? (source.data as Record<string, unknown>)
        : source
    const nextValues: Record<string, string> = {}
    const useDefault = options?.useDefault ?? false
    const targetFields = options?.targetFields ?? fields
    targetFields.forEach((field) => {
      const fallback = useDefault ? field.default : undefined
      const value = valuesSource?.[field.name] ?? fallback
      nextValues[field.name] =
        value === undefined || value === null ? '' : String(value)
    })
    return nextValues
  }

  const normalizeFieldValueForSubmit = (
    field: TableHeadSchema,
    rawValue: string
  ): unknown => {
    const value = rawValue.trim()
    if (!value) return field.isNullable ? null : ''
    const type = field.type_?.toLowerCase()
    const numericTypes = new Set([
      'number',
      'integer',
      'int',
      'float',
      'double',
      'decimal',
    ])
    if (numericTypes.has(type)) {
      return Number(value)
    }
    if (type === 'boolean' || type === 'bool') {
      return ['true', '1'].includes(value.toLowerCase())
    }
    return value
  }

  const validateDataFields = (
    values: Record<string, string>,
    setErrors: (errors: Record<string, string>) => void,
    options?: { requiredAll?: boolean; targetFields?: TableHeadSchema[] }
  ) => {
    const nextErrors: Record<string, string> = {}
    const targetFields = options?.targetFields ?? createFields
    const requiredAll = options?.requiredAll ?? false
    const numericTypes = new Set([
      'number',
      'integer',
      'int',
      'float',
      'double',
      'decimal',
    ])
    targetFields.forEach((field) => {
      const rawValue = values[field.name]?.trim()
      if (!rawValue) {
        if (requiredAll || !field.isNullable) {
          nextErrors[field.name] = t('valueRequired')
        }
        return
      }
      const type = field.type_?.toLowerCase()
      if (numericTypes.has(type) && Number.isNaN(Number(rawValue))) {
        nextErrors[field.name] = t('inputNumber')
      } else if (
        (type === 'integer' || type === 'int') &&
        !Number.isInteger(Number(rawValue))
      ) {
        nextErrors[field.name] = t('inputInteger')
      } else if (type === 'boolean' || type === 'bool') {
        const normalized = rawValue.toLowerCase()
        if (!['true', 'false', '1', '0'].includes(normalized)) {
          nextErrors[field.name] = t('inputBoolean')
        }
      } else if (
        (type === 'date' || type === 'datetime') &&
        Number.isNaN(Date.parse(rawValue))
      ) {
        nextErrors[field.name] = t('inputDate')
      } else if (type === 'time') {
        const timePattern = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/
        if (!timePattern.test(rawValue)) {
          nextErrors[field.name] = t('inputTime')
        }
      }
    })
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const openCreate = () => {
    setFieldValues(
      buildFieldValues(undefined, {
        useDefault: true,
        targetFields: createFields,
      })
    )
    setFieldErrors({})
    setCreateOpen(true)
  }

  const validateFields = () => {
    return validateDataFields(fieldValues, setFieldErrors, {
      targetFields: createFields,
    })
  }

  const validateEditFields = () => {
    return validateDataFields(editFieldValues, setEditFieldErrors, {
      targetFields: editFields,
    })
  }

  const handleCreate = async () => {
    if (!table?.table_id) return
    if (!validateFields()) return
    const payloadData = createFields.reduce<Record<string, unknown>>(
      (acc, field) => {
        acc[field.name] = normalizeFieldValueForSubmit(
          field,
          fieldValues[field.name] ?? ''
        )
        return acc
      },
      {}
    )
    setSubmitLoading(true)
    const payload = {
      param: {
        tableId: table.table_id,
        isTest: isTestMode,
        data: payloadData,
      },
      space_id: spaceId,
    }
    const { error } = await databaseTableDataCreatePost(payload)
    setSubmitLoading(false)
    if (error) return
    toast.success(t('createSuccess'))
    setCreateOpen(false)
    fetchData()
  }

  const openEdit = async (record: DataRowItem) => {
    if (!table?.table_id) return
    const rawIdValue = (record as Record<string, unknown>).id
    const rawId =
      typeof rawIdValue === 'number' ? rawIdValue : Number(rawIdValue)
    if (!rawId || Number.isNaN(rawId)) {
      toast.error(t('dataIdMissing'))
      return
    }
    setEditRecordId(rawId)
    setEditFieldErrors({})
    setEditFieldValues({})
    setEditFields([])
    setEditOpen(true)
    setEditLoading(true)
    const params: DatabaseTableDataByDataIdGetParams = {
      table_id: table.table_id,
      space_id: spaceId,
    }
    const { data: detail, error } = await databaseTableDataByDataIdGet(
      rawId,
      params
    )
    setEditLoading(false)
    if (error) return
    const payload = detail?.data as Record<string, unknown> | undefined
    const detailData =
      payload && typeof payload.data === 'object' && payload.data !== null
        ? (payload.data as Record<string, unknown>)
        : payload
    const nextEditFields = detailData
      ? fields.filter((field) =>
          Object.prototype.hasOwnProperty.call(detailData, field.name)
        )
      : []
    setEditFields(nextEditFields)
    setEditFieldValues(
      buildFieldValues(payload, {
        useDefault: false,
        targetFields: nextEditFields,
      })
    )
  }

  const handleEdit = async () => {
    if (!table?.table_id || !editRecordId) return
    if (!editFields.length) {
      toast.error(t('noEditableFields'))
      return
    }
    if (!validateEditFields()) return
    setSubmitLoading(true)
    const payloadData = editFields.reduce<Record<string, unknown>>(
      (acc, field) => {
        acc[field.name] = normalizeFieldValueForSubmit(
          field,
          editFieldValues[field.name] ?? ''
        )
        return acc
      },
      {}
    )
    const { error } = await databaseTableDataUpdateByDataIdPost(editRecordId, {
      param: {
        data: payloadData,
      },
      space_id: spaceId,
      table_id: table.table_id,
    })
    setSubmitLoading(false)
    if (error) return
    toast.success(t('updateSuccess'))
    setEditOpen(false)
    fetchData()
  }

  const handleDelete = async (record: PageDataDictContentItem) => {
    if (!table?.table_id) return
    const data = record as Record<string, unknown>
    const rawId = typeof data.id === 'number' ? data.id : Number(data.id)
    if (!rawId || Number.isNaN(rawId)) {
      toast.error(t('dataIdMissing'))
      return
    }
    confirm({
      desc: t('confirmDeleteRecord'),
      destructive: true,
      onOk: async () => {
        const { error } = await databaseTableDataDeletePost({
          param: { dataIds: [rawId] },
          table_id: table.table_id,
          space_id: spaceId,
        })
        if (!error) {
          toast.success(t('deleteSuccess'))
          fetchData()
        }
      },
    })
  }

  const handleExport = async () => {
    if (!table?.table_id) return
    setExportLoading(true)
    const params: DatabaseTableDataExportByTableIdGetParams = {
      space_id: spaceId,
      is_test: isTestMode,
    }
    const { error, data } = await databaseTableDataExportByTableIdGet(
      table.table_id,
      params,
      {
        responseType: 'blob',
      }
    )
    setExportLoading(false)
    if (!error) {
      const nameSuffix = isTestMode ? t('testData') : t('onlineData')
      downloadBlob(
        data as unknown as Blob,
        `${table.name || 'table'}_${nameSuffix}.xlsx`
      )
      toast.success(t('exportSuccess'))
    }
  }

  const handleDownloadTemplate = async () => {
    if (!table?.table_id) return
    setTemplateLoading(true)
    const { error, data } = await databaseTableDataImportTemplateByTableIdGet(
      table.table_id,
      { space_id: spaceId },
      { responseType: 'blob' }
    )
    setTemplateLoading(false)
    if (!error) {
      const name = table.name || 'table'
      downloadBlob(
        data as unknown as Blob,
        t('tableDataImportTemplateFileName', { name })
      )
      toast.success(t('templateDownloadSuccess'))
    }
  }

  const handleImport = async () => {
    if (!table?.table_id) return
    if (!importFile) {
      toast.error(t('selectFileFirst'))
      return
    }
    setSubmitLoading(true)
    const { error, data } = await databaseTableDataImportPost({
      table_id: table.table_id,
      is_test: isTestMode,
      file: importFile as unknown as string,
      space_id: spaceId,
    })
    setSubmitLoading(false)
    if (error) return
    const errorList = (
      data as unknown as { data?: { data?: { errorMsg?: string }[] } }
    )?.data?.data
    if (errorList && errorList.length) {
      toast.error(t('importFailedCheck'))
      return
    }
    toast.success(t('importSuccess'))
    setImportOpen(false)
    setImportFile(null)
    fetchData()
  }

  const renderOperation = (record: DataRowItem): ReactNode => (
    <div className='flex items-center gap-2'>
      <Button variant='link' onClick={() => openEdit(record)}>
        {t('edit')}
      </Button>
      <Button
        variant='link'
        className='text-error'
        onClick={() => handleDelete(record)}
      >
        {t('delete')}
      </Button>
    </div>
  )

  const columnsWithOp = useMemo(() => {
    const trimmed = columns.filter((col) => col.key !== 'op')
    return [
      ...trimmed,
      {
        key: 'op',
        title: t('actions'),
        dataIndex: 'op',
        width: 120,
        render: (_value: unknown, record?: DataRowItem) =>
          record ? renderOperation(record) : null,
      } as TableColumn<DataRowItem>,
    ]
  }, [columns, t])

  return (
    <div className='flex h-full min-h-0 flex-col gap-3'>
      <div className='flex items-center justify-between'>
        <div className='font-medium'>
          {isTestMode ? t('testData') : t('onlineData')}
        </div>
        <div className='flex items-center gap-2'>
          <Button
            size='sm'
            variant='outline'
            onClick={() => fetchData()}
            disabled={!table?.table_id || loading}
          >
            {t('refresh')}
          </Button>
          <Button
            size='sm'
            variant='outline'
            onClick={() => setImportOpen(true)}
            disabled={!table?.table_id}
          >
            {t('import')}
          </Button>
          <Button
            size='sm'
            variant='outline'
            onClick={handleExport}
            disabled={!table?.table_id}
          >
            {exportLoading ? <Spinner className='text-black' /> : ''}
            {t('export')}
          </Button>
          <Button size='sm' onClick={openCreate} disabled={!table?.table_id}>
            {t('add')}
          </Button>
        </div>
      </div>

      <Table
        data={list}
        loading={loading}
        columns={columnsWithOp}
        rowKey='_rowKey'
        boxClassName='min-h-0'
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          onChange: (page, size) => fetchData({ page, size }),
        }}
      />

      <DialogComp
        open={createOpen}
        setOpen={setCreateOpen}
        title={t('addData')}
        onSubmit={handleCreate}
        loading={submitLoading}
      >
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
          {createFields.map((field) => (
            <div key={field.name} className='flex flex-col gap-1'>
              <div className='text-text-regular text-sm'>
                {!field.isNullable && (
                  <span className='text-error mr-1'>*</span>
                )}
                {getFieldDisplayLabel(field)}
              </div>
              <Input
                value={fieldValues[field.name] ?? ''}
                placeholder={getFieldInputExamplePlaceholder(field, t)}
                onChange={(event) => {
                  const value = event.target.value
                  setFieldValues((prev) => ({ ...prev, [field.name]: value }))
                  if (fieldErrors[field.name]) {
                    setFieldErrors((prev) => ({ ...prev, [field.name]: '' }))
                  }
                }}
              />
              {fieldErrors[field.name] && (
                <div className='text-error text-xs'>
                  {fieldErrors[field.name]}
                </div>
              )}
            </div>
          ))}
        </div>
      </DialogComp>

      <DialogComp
        open={editOpen}
        setOpen={setEditOpen}
        title={t('editData')}
        onSubmit={handleEdit}
        loading={submitLoading || editLoading}
      >
        {editLoading ? (
          <div className='text-muted-foreground flex items-center gap-2 text-sm'>
            <Spinner className='h-4 w-4' />
            {t('loading')}
          </div>
        ) : editFields.length ? (
          <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
            {editFields.map((field) => (
              <div key={field.name} className='flex flex-col gap-1'>
                <div className='text-text-regular text-sm'>
                  {!field.isNullable && (
                    <span className='text-error mr-1'>*</span>
                  )}
                  {getFieldDisplayLabel(field)}
                </div>
                <Input
                  value={editFieldValues[field.name] ?? ''}
                  placeholder={getFieldInputExamplePlaceholder(field, t)}
                  onChange={(event) => {
                    const value = event.target.value
                    setEditFieldValues((prev) => ({
                      ...prev,
                      [field.name]: value,
                    }))
                    if (editFieldErrors[field.name]) {
                      setEditFieldErrors((prev) => ({
                        ...prev,
                        [field.name]: '',
                      }))
                    }
                  }}
                />
                {editFieldErrors[field.name] && (
                  <div className='text-error text-xs'>
                    {editFieldErrors[field.name]}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyComp
            title={t('noEditableFields')}
            description={t('noEditableFieldsDesc')}
          />
        )}
      </DialogComp>

      <DialogComp
        className='w-[500px]'
        open={importOpen}
        setOpen={(open) => {
          setImportOpen(open)
          if (!open) setImportFile(null)
        }}
        title={t('importData')}
        onSubmit={handleImport}
        loading={submitLoading}
      >
        <Upload
          uploadUrl=''
          accept={['xls', 'xlsx']}
          filekey='file'
          onSuccess={(_path: string, _filename: string, files: File[]) => {
            setImportFile(files?.[0] || null)
          }}
        />
        <div className='mt-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={handleDownloadTemplate}
            disabled={!table?.table_id || templateLoading}
          >
            {templateLoading ? t('downloading') : t('downloadImportTemplate')}
          </Button>
        </div>
      </DialogComp>
    </div>
  )
}

export default function DatabaseViewPage() {
  const search = useSearch({ from: '/_authenticated/space/resource/database/' })
  const navigate = useNavigate()
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const { t } = useTranslation('space')
  const { activeSpace } = useAuth()

  const dbId = Number(search?.id)
  const refreshKey = search?.refresh

  const [dbDetail, setDbDetail] = useState<GetSpaceDatabaseDetail | null>(null)
  const [tableList, setTableList] = useState<GetSpaceDatabaseTableDetail[]>([])
  const [tableLoading, setTableLoading] = useState(false)
  const [selectedTableId, setSelectedTableId] = useState<number | undefined>()
  const [activeTab, setActiveTab] = useState('structure')
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  })
  const [showActionBar, setShowActionBar] = useState(false)

  if (!activeSpace) return <SelectSpacePlaceholder />

  const tabItems = [
    { value: 'structure', label: t('tableStructure') },
    { value: 'test', label: t('testData') },
    { value: 'online', label: t('onlineData') },
  ]

  const fetchDatabaseDetail = async () => {
    if (!activeSpace?.id || !dbId) return
    const cached = readCachedDatabaseDetail(dbId)
    if (cached) {
      setDbDetail(cached)
      return
    }
    const query: DatabaseListGetParams = {
      space_id: activeSpace.id,
      page: 1,
      size: 2000,
    }
    const { data, error } = await databaseListGet(query)
    if (error) return
    const match = data?.content?.find((item) => item.db_id === dbId)
    if (match) {
      setDbDetail(match)
      cacheDatabaseDetail(match)
    }
  }

  const fetchTableList = async (
    params?: Partial<DatabaseTableListGetParams>
  ) => {
    if (!activeSpace?.id || !dbId) return
    const query: DatabaseTableListGetParams = {
      db_id: dbId,
      space_id: activeSpace.id as number,
      page: params?.page ?? pagination.current,
      size: params?.size ?? pagination.pageSize,
    }
    setTableLoading(true)
    const { data, error } = await databaseTableListGet(query)
    setTableLoading(false)
    if (error) return
    const list = data?.content || []
    setTableList(list)
    setPagination((prev) => ({
      ...prev,
      current: query.page,
      pageSize: query.size,
      total: data?.page?.total || 0,
    }))
    setSelectedTableId((prev) => {
      if (prev && list.some((item) => item.table_id === prev)) return prev
      return list[0]?.table_id
    })
  }

  useEffect(() => {
    if (!dbId) {
      toast.error(t('dbIdMissing'))
      navigate({ to: '/space/resource', search: { type: 'database' } })
      return
    }
    fetchDatabaseDetail()
  }, [dbId, activeSpace?.id])

  useEffect(() => {
    if (!dbId) return
    fetchTableList({ page: 1 })
  }, [dbId, refreshKey, activeSpace?.id])

  const selectedTable = useMemo(
    () => tableList.find((item) => item.table_id === selectedTableId),
    [selectedTableId, tableList]
  )
  const selectedTableValue = useMemo(
    () =>
      selectedTable
        ? {
            name: selectedTable.name,
            description: selectedTable.description,
            head: selectedTable.head || [],
          }
        : undefined,
    [selectedTable]
  )

  useEffect(() => {
    if (activeTab !== 'structure') {
      setShowActionBar(false)
    }
  }, [activeTab])

  const handleDeleteTable = (table: GetSpaceDatabaseTableDetail) => {
    if (!table?.table_id) return
    confirm({
      desc: t('confirmDeleteTable', { name: table.name || '' }),
      destructive: true,
      onOk: async () => {
        const { error } = await databaseTableDeletePost({
          param: { pks: [table.table_id] },
          space_id: activeSpace.id as number,
        })
        if (!error) {
          toast.success(t('deleteSuccess'))
          fetchTableList()
        }
      },
    })
  }

  const handleSaveTable = async (payload: TableStructureValue) => {
    if (!selectedTable?.table_id) {
      toast.error(t('tableIdMissing'))
      return false
    }
    const { error } = await databaseTableUpdateByTableIdPost(
      selectedTable.table_id,
      {
        table: payload,
        space_id: activeSpace.id as number,
      }
    )
    if (!error) {
      toast.success(t('saveSuccess'))
      fetchTableList()
      return true
    }
    return false
  }

  const detailLink = dbId
    ? `/space/resource/database?id=${dbId}`
    : '/space/resource/database'
  const breadcrumbList = [
    { name: t('resourceLibrary'), to: '/space/resource?type=database' },
    { name: dbDetail?.name || t('databaseDetail'), to: detailLink },
  ]

  return (
    <ViewLayout
      scrollable={false}
      header={
        <BreadcrumbComp
          list={breadcrumbList}
          className='mb-4'
          backUrl='/space/resource?type=database'
        />
      }
    >
      <div
        className={`flex min-h-0 flex-1 gap-4 ${showActionBar ? 'pb-16' : ''}`}
      >
        <div className='flex min-h-0 w-64 flex-col gap-3 rounded-xl border py-3 pl-3'>
          <div className='flex items-center justify-between pr-3'>
            <div className='font-semibold'>{t('tableList')}</div>
            <Button
              size='sm'
              onClick={() =>
                navigate({
                  to: '/space/resource/database-add',
                  search: { dbId: String(dbId) },
                })
              }
            >
              {t('add')}
            </Button>
          </div>
          <div className={`min-h-0 flex-1 space-y-2 overflow-auto pr-3`}>
            {tableLoading && (
              <div className='text-muted-foreground flex items-center gap-2 text-sm'>
                <Spinner className='h-4 w-4' />
                {t('loading')}
              </div>
            )}
            {!tableLoading &&
              tableList.map((item) => (
                <div
                  key={item.table_id}
                  className={`cursor-pointer rounded-sm border px-3 py-2 ${item.table_id === selectedTableId ? 'border-primary bg-primary/5' : ''}`}
                  onClick={() => setSelectedTableId(item.table_id)}
                >
                  <div className='flex items-center justify-between'>
                    <div className='font-medium'>{item.name || '-'}</div>
                    <Button
                      size='sm'
                      variant='link'
                      className='text-error'
                      onClick={(event) => {
                        event.stopPropagation()
                        handleDeleteTable(item)
                      }}
                    >
                      {t('delete')}
                    </Button>
                  </div>
                  <div className='text-muted-foreground mt-1 line-clamp-2 text-xs'>
                    {item.description || '-'}
                  </div>
                </div>
              ))}
            {!tableLoading && !tableList.length && (
              <div className='text-muted-foreground text-sm'>
                {t('noTables')}
              </div>
            )}
          </div>
          <AutoPagination
            className='justify-end'
            showJumpInput={false}
            showPageSize={false}
            showTotal={false}
            maxVisiblePages={3}
            page={pagination.current}
            pageSize={pagination.pageSize}
            total={pagination.total}
            onChange={(page, size) => fetchTableList({ page, size })}
          />
        </div>

        <div className='flex h-full min-h-0 min-w-0 flex-1 flex-col gap-3'>
          <Card className='flex h-full min-h-0 flex-col shadow-none'>
            <CardHeader className='flex shrink-0 flex-row items-center justify-between'>
              <div>
                <CardTitle>{dbDetail?.name || t('databaseDetail')}</CardTitle>
                <div className='text-muted-foreground mt-1 text-sm'>
                  {t('currentTableLabel', { name: selectedTable?.name || '-' })}
                </div>
              </div>
            </CardHeader>
            <CardContent className='min-h-0 flex-1 overflow-hidden'>
              <Tabs
                value={activeTab}
                onValueChange={setActiveTab}
                className='flex h-full min-h-0 flex-col'
              >
                <TabsList className='self-start'>
                  {tabItems.map((tab) => (
                    <TabsTrigger key={tab.value} value={tab.value}>
                      {tab.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
                <TabsContent value='structure' className='mt-4 min-h-0 flex-1'>
                  <TableStructureEditor
                    mode='edit'
                    tableId={selectedTable?.table_id}
                    spaceId={activeSpace.id as number}
                    onActionBarChange={setShowActionBar}
                    value={selectedTableValue}
                    loading={tableLoading}
                    onSave={handleSaveTable}
                    onCancel={() => undefined}
                    onImportSuccess={() => fetchTableList()}
                  />
                </TabsContent>
                <TabsContent value='test' className='mt-4 min-h-0 flex-1'>
                  {activeSpace?.id ? (
                    <DatabaseTableDataPanel
                      mode='test'
                      table={selectedTable}
                      spaceId={activeSpace.id as number}
                    />
                  ) : (
                    <EmptyComp
                      title={t('noTestData')}
                      description={t('selectSpaceToView')}
                    />
                  )}
                </TabsContent>
                <TabsContent value='online' className='mt-4 min-h-0 flex-1'>
                  {activeSpace?.id ? (
                    <DatabaseTableDataPanel
                      mode='production'
                      table={selectedTable}
                      spaceId={activeSpace.id as number}
                    />
                  ) : (
                    <EmptyComp
                      title={t('noOnlineData')}
                      description={t('selectSpaceToView')}
                    />
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </ViewLayout>
  )
}
