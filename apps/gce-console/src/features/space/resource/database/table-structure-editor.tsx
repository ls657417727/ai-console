import { useEffect, useMemo, useRef, useState } from 'react'
import {
  databaseTableFieldImportPost,
  databaseTableFieldImportTemplateByTableIdGet,
  type TableHeadSchema,
} from '@/servers'
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
  downloadBlob,
} from '@gce/ui'
import { isEqual } from 'lodash-es'
import { Plus, UploadCloud } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import EmptyComp from '@/components/common/empty-comp'
import FixedActionBar from '@/components/common/fixed-action-bar'
import Upload from '@/components/upload'

const FIELD_NAME_PATTERN = /^[a-zA-Z_][a-zA-Z0-9_]*$/

const FIELD_TYPE_OPTIONS = [
  { label: 'String', value: 'String' },
  { label: 'Number', value: 'Number' },
  { label: 'Boolean', value: 'Boolean' },
  { label: 'Date', value: 'Date' },
  { label: 'Datetime', value: 'Datetime' },
  { label: 'Integer', value: 'Integer' },
  { label: 'Time', value: 'Time' },
]

const NUMERIC_FIELD_TYPES = new Set([
  'number',
  'integer',
  'int',
  'float',
  'double',
  'decimal',
])
const BOOLEAN_FIELD_TYPES = new Set(['boolean', 'bool'])
const DATE_FIELD_TYPES = new Set(['date', 'datetime'])
const TIME_FIELD_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/

const normalizeFieldDefaultInput = (
  value: TableHeadSchema['default'] | null | undefined
): TableHeadSchema['default'] | null => {
  if (value === null || value === undefined) return null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? trimmed : null
  }
  return value
}

const validateFieldDefault = (
  value: TableHeadSchema['default'] | null | undefined,
  type: string | undefined,
  t: (key: string) => string
): string | undefined => {
  const normalizedValue = normalizeFieldDefaultInput(value)
  if (normalizedValue === null) return undefined
  const normalizedType = type?.toLowerCase()

  if (NUMERIC_FIELD_TYPES.has(normalizedType ?? '')) {
    if (
      typeof normalizedValue === 'boolean' ||
      Number.isNaN(Number(normalizedValue))
    ) {
      return t('inputNumber')
    }
    if (
      normalizedType === 'integer' &&
      !Number.isInteger(Number(normalizedValue))
    ) {
      return t('inputInteger')
    }
    return undefined
  }

  if (BOOLEAN_FIELD_TYPES.has(normalizedType ?? '')) {
    if (typeof normalizedValue === 'boolean') return undefined
    const valueText = String(normalizedValue).toLowerCase()
    if (!['true', 'false', '1', '0'].includes(valueText)) {
      return t('inputBoolean')
    }
    return undefined
  }

  const valueText =
    typeof normalizedValue === 'string'
      ? normalizedValue
      : String(normalizedValue)

  if (
    DATE_FIELD_TYPES.has(normalizedType ?? '') &&
    Number.isNaN(Date.parse(valueText))
  ) {
    return t('inputDate')
  }

  if (normalizedType === 'time' && !TIME_FIELD_PATTERN.test(valueText)) {
    return t('inputTime')
  }

  return undefined
}

const normalizeFieldDefaultForSubmit = (
  value: TableHeadSchema['default'] | null | undefined,
  type: string | undefined
): TableHeadSchema['default'] | null => {
  const normalizedValue = normalizeFieldDefaultInput(value)
  if (normalizedValue === null) return null
  const normalizedType = type?.toLowerCase()

  if (NUMERIC_FIELD_TYPES.has(normalizedType ?? '')) {
    return Number(normalizedValue)
  }

  if (BOOLEAN_FIELD_TYPES.has(normalizedType ?? '')) {
    if (typeof normalizedValue === 'boolean') return normalizedValue
    const valueText = String(normalizedValue).toLowerCase()
    return valueText === 'true' || valueText === '1'
  }

  return typeof normalizedValue === 'string'
    ? normalizedValue
    : String(normalizedValue)
}

export const DEFAULT_SPACE_DB_TABLE_HEAD: TableHeadSchema[] = [
  {
    name: 'id',
    type_: 'String',
    description: '主键',
    default: '',
    isNullable: true,
  },
  {
    name: 'uid',
    type_: 'String',
    description: '用户id',
    default: '',
    isNullable: true,
  },
  {
    name: 'create_time',
    type_: 'Datetime',
    description: '创建时间',
    default: '',
    isNullable: true,
  },
]

export const DEFAULT_SPACE_DB_FIELD_NAME_SET = new Set(
  DEFAULT_SPACE_DB_TABLE_HEAD.map((item) => item.name)
)

type FieldRow = TableHeadSchema & { __key: string; __locked?: boolean }

type FieldError = Partial<
  Record<'name' | 'type_' | 'description' | 'default', string>
>

type TableErrors = {
  name?: string
  description?: string
}

type TableStructureValue = {
  name: string
  description: string
  head: TableHeadSchema[]
}

type TableStructureEditorProps = {
  mode: 'create' | 'edit'
  value?: TableStructureValue
  loading?: boolean
  tableId?: number
  spaceId?: number
  actionBarMode?: 'auto' | 'always'
  onSave: (payload: TableStructureValue) => Promise<boolean>
  onCancel: () => void
  onImportSuccess?: () => void
  onActionBarChange?: (visible: boolean) => void
}

const createFieldRow = (
  seed?: Partial<TableHeadSchema>,
  index?: number
): FieldRow => {
  const keySuffix = index !== undefined ? index : Date.now()
  const isDefaultField = DEFAULT_SPACE_DB_FIELD_NAME_SET.has(seed?.name ?? '')
  return {
    __key: `field-${keySuffix}-${Math.random().toString(16).slice(2)}`,
    __locked: isDefaultField,
    name: seed?.name ?? '',
    type_: seed?.type_ ?? 'String',
    description: seed?.description ?? '',
    default: seed?.default ?? '',
    isNullable: seed?.isNullable ?? true,
  }
}

const stripFieldKeys = (fields: FieldRow[]): TableHeadSchema[] => {
  return fields.map(({ __key, __locked, ...rest }) => ({
    ...rest,
    name: rest.name?.trim() || '',
    description: rest.description?.trim() || '',
    // 后端允许 default 为 null，但自动生成类型未包含 null，这里做提交侧窄化。
    default: normalizeFieldDefaultForSubmit(
      rest.default,
      rest.type_
    ) as TableHeadSchema['default'],
  }))
}

const extractImportErrors = (payload: unknown) => {
  if (!payload) return []
  const direct = (payload as { data?: unknown })?.data
  if (Array.isArray(direct)) return direct
  const nested = (payload as { data?: { data?: unknown } })?.data?.data
  if (Array.isArray(nested)) return nested
  return []
}

export default function TableStructureEditor({
  mode,
  value,
  loading = false,
  tableId,
  spaceId,
  actionBarMode = 'auto',
  onSave,
  onCancel,
  onImportSuccess,
  onActionBarChange,
}: TableStructureEditorProps) {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const [tableName, setTableName] = useState('')
  const [tableDescription, setTableDescription] = useState('')
  const [fields, setFields] = useState<FieldRow[]>([])
  const [fieldErrors, setFieldErrors] = useState<Record<string, FieldError>>({})
  const [tableErrors, setTableErrors] = useState<TableErrors>({})
  const [saving, setSaving] = useState(false)
  const [importOpen, setImportOpen] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importLoading, setImportLoading] = useState(false)
  const [templateLoading, setTemplateLoading] = useState(false)
  const initialSnapshotRef = useRef<TableStructureValue | null>(null)

  useEffect(() => {
    if (!value) {
      if (mode === 'create') {
        const initialFields = DEFAULT_SPACE_DB_TABLE_HEAD.length
          ? DEFAULT_SPACE_DB_TABLE_HEAD.map((item, index) =>
              createFieldRow(item, index)
            )
          : [createFieldRow()]
        setTableName('')
        setTableDescription('')
        setFields(initialFields)
        initialSnapshotRef.current = {
          name: '',
          description: '',
          head: stripFieldKeys(initialFields),
        }
      } else {
        setTableName('')
        setTableDescription('')
        setFields([])
        initialSnapshotRef.current = null
      }
      setFieldErrors({})
      setTableErrors({})
      return
    }

    const initialFields = value.head?.length
      ? value.head.map((item, index) => createFieldRow(item, index))
      : [createFieldRow()]

    setTableName(value.name || '')
    setTableDescription(value.description || '')
    setFields(initialFields)
    setFieldErrors({})
    setTableErrors({})
    initialSnapshotRef.current = {
      name: value.name || '',
      description: value.description || '',
      head: stripFieldKeys(initialFields),
    }
  }, [mode, value])

  const currentSnapshot = useMemo<TableStructureValue>(
    () => ({
      name: tableName,
      description: tableDescription,
      head: stripFieldKeys(fields),
    }),
    [fields, tableDescription, tableName]
  )

  const isDirty = useMemo(() => {
    if (actionBarMode === 'always') return true
    if (!initialSnapshotRef.current) return false
    return !isEqual(initialSnapshotRef.current, currentSnapshot)
  }, [actionBarMode, currentSnapshot])
  const showActionBar = isDirty || actionBarMode === 'always'

  useEffect(() => {
    onActionBarChange?.(showActionBar)
  }, [onActionBarChange, showActionBar])

  const canImport =
    mode === 'edit' &&
    typeof tableId === 'number' &&
    typeof spaceId === 'number'

  const handleAddField = () => {
    setFields((prev) => [...prev, createFieldRow()])
  }

  const handleDeleteField = (key: string) => {
    const target = fields.find((item) => item.__key === key)
    if (target?.__locked) return
    setFields((prev) => prev.filter((item) => item.__key !== key))
    setFieldErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const updateField = (
    key: string,
    patch: Partial<FieldRow>,
    clearKey?: keyof FieldError
  ) => {
    const target = fields.find((item) => item.__key === key)
    if (target?.__locked) return
    setFields((prev) =>
      prev.map((item) => (item.__key === key ? { ...item, ...patch } : item))
    )
    if (!clearKey) return
    setFieldErrors((prev) => {
      if (!prev[key]) return prev
      const nextField = { ...prev[key], [clearKey]: undefined }
      const hasError = Object.values(nextField).some(Boolean)
      const next = { ...prev }
      if (hasError) {
        next[key] = nextField
      } else {
        delete next[key]
      }
      return next
    })
  }

  const validate = () => {
    const nextTableErrors: TableErrors = {}
    const nextFieldErrors: Record<string, FieldError> = {}

    const trimmedName = tableName.trim()
    const trimmedDescription = tableDescription.trim()

    if (!trimmedName) {
      nextTableErrors.name = t('tableNameRequired')
    } else if (!FIELD_NAME_PATTERN.test(trimmedName)) {
      nextTableErrors.name = t('tableNamePattern')
    }

    if (!trimmedDescription) {
      nextTableErrors.description = t('tableDescriptionRequired')
    }

    if (!fields.length) {
      toast.error(t('atLeastOneField'))
    }

    const nameSet = new Set<string>()
    fields.forEach((field) => {
      const fieldError: FieldError = {}
      const name = field.name.trim()

      if (!name) {
        fieldError.name = t('fieldNameRequired')
      } else if (!FIELD_NAME_PATTERN.test(name)) {
        fieldError.name = t('tableNamePattern')
      } else if (nameSet.has(name)) {
        fieldError.name = t('fieldNameDuplicate')
      }
      nameSet.add(name)

      if (!field.type_) {
        fieldError.type_ = t('fieldTypeRequired')
      }

      if (!field.description?.trim()) {
        fieldError.description = t('fieldDescriptionRequired')
      }

      const defaultError = validateFieldDefault(field.default, field.type_, t)
      if (defaultError) {
        fieldError.default = defaultError
      }

      if (Object.keys(fieldError).length) {
        nextFieldErrors[field.__key] = fieldError
      }
    })

    setTableErrors(nextTableErrors)
    setFieldErrors(nextFieldErrors)

    return (
      !Object.keys(nextTableErrors).length &&
      !Object.keys(nextFieldErrors).length &&
      fields.length > 0
    )
  }

  const handleSave = async () => {
    if (!validate()) return
    setSaving(true)
    const payload: TableStructureValue = {
      name: tableName.trim(),
      description: tableDescription.trim(),
      head: stripFieldKeys(fields),
    }
    let success = false
    try {
      success = await onSave(payload)
    } catch (error) {
      success = false
    } finally {
      setSaving(false)
    }
    if (success) {
      initialSnapshotRef.current = payload
      setFieldErrors({})
      setTableErrors({})
    }
  }

  const handleCancel = () => {
    if (initialSnapshotRef.current) {
      const initial = initialSnapshotRef.current
      const resetFields = initial.head?.length
        ? initial.head.map((item, index) => createFieldRow(item, index))
        : [createFieldRow()]
      setTableName(initial.name)
      setTableDescription(initial.description)
      setFields(resetFields)
      setFieldErrors({})
      setTableErrors({})
    }
    onCancel()
  }

  const handleOpenImport = () => {
    if (!canImport) return
    setImportFile(null)
    setImportOpen(true)
  }

  const handleDownloadTemplate = async () => {
    if (!canImport || !tableId || !spaceId) return
    setTemplateLoading(true)
    const { error, data } = await databaseTableFieldImportTemplateByTableIdGet(
      tableId,
      { space_id: spaceId },
      { responseType: 'blob' }
    )
    setTemplateLoading(false)
    if (error) return
    const name = tableName.trim() || value?.name || 'table'
    downloadBlob(
      data as unknown as Blob,
      t('tableFieldImportTemplateFileName', { name })
    )
    toast.success(t('templateDownloadSuccess'))
  }

  const handleImport = async () => {
    if (!canImport || !tableId || !spaceId) return
    if (!importFile) {
      toast.error(t('selectFileFirst'))
      return
    }
    setImportLoading(true)
    const { error, data } = await databaseTableFieldImportPost({
      table_id: tableId,
      space_id: spaceId,
      file: importFile as unknown as string,
    })
    setImportLoading(false)
    if (error) return
    const errorList = extractImportErrors(data)
    if (errorList.length) {
      toast.error(t('importFailedCheck'))
      return
    }
    toast.success(t('importSuccess'))
    setImportOpen(false)
    setImportFile(null)
    onImportSuccess?.()
  }

  const renderEmpty = () => (
    <div className='rounded-sm border p-6'>
      <EmptyComp title={t('noTables')} description={t('selectOrAddTable')} />
    </div>
  )

  if (mode === 'edit' && !value) {
    return renderEmpty()
  }

  return (
    <div className={cn('flex h-full min-h-0 flex-col gap-4')}>
      <div className='flex flex-col gap-2'>
        <div className='text-text-primary text-sm font-medium'>
          <span className='text-error mr-1'>*</span>
          {t('tableName')}
        </div>
        <Input
          value={tableName}
          onChange={(event) => {
            setTableName(event.target.value)
            if (tableErrors.name) {
              setTableErrors((prev) => ({ ...prev, name: undefined }))
            }
          }}
          placeholder={t('tableNamePlaceholder')}
          className={cn(tableErrors.name && 'border-red-500')}
        />
        {tableErrors.name && (
          <div className='text-error mt-1 text-xs'>{tableErrors.name}</div>
        )}
      </div>
      <div className='flex flex-col gap-2'>
        <div className='text-text-regular text-sm'>{t('tableDescription')}</div>
        <Textarea
          value={tableDescription}
          onChange={(event) => {
            setTableDescription(event.target.value)
            if (tableErrors.description) {
              setTableErrors((prev) => ({ ...prev, description: undefined }))
            }
          }}
          placeholder={t('tableDescriptionPlaceholder')}
          className={cn(tableErrors.description && 'border-red-500')}
        />
        {tableErrors.description && (
          <div className='text-error mt-1 text-xs'>
            {tableErrors.description}
          </div>
        )}
      </div>

      <div className='flex items-center justify-between'>
        <div className='font-medium'>{t('fieldList')}</div>
        <div className='flex items-center gap-2'>
          {mode === 'edit' && (
            <Button
              variant='outline'
              size='sm'
              onClick={handleOpenImport}
              disabled={!canImport || loading || saving}
            >
              <UploadCloud className='mr-1 size-4' />
              {t('importFields')}
            </Button>
          )}
          <Button
            size='sm'
            onClick={handleAddField}
            disabled={loading || saving}
          >
            <Plus className='mr-1 size-4' />
            {t('addField')}
          </Button>
        </div>
      </div>

      <div className='min-h-0 flex-1 overflow-hidden rounded-sm border'>
        <Table className='min-w-[900px]' boxClassName='h-full min-h-0'>
          <TableHeader className='bg-layout sticky top-0 z-10'>
            <TableRow className='hover:bg-transparent'>
              <TableHead className='bg-layout sticky top-0 z-10 w-[180px]'>
                {t('fieldName')}
              </TableHead>
              <TableHead className='bg-layout sticky top-0 z-10 w-[160px]'>
                {t('fieldType')}
              </TableHead>
              <TableHead className='bg-layout sticky top-0 z-10 w-[220px]'>
                {t('description')}
              </TableHead>
              <TableHead className='bg-layout sticky top-0 z-10 w-[180px]'>
                {t('defaultValue')}
              </TableHead>
              <TableHead className='bg-layout sticky top-0 z-10 w-[120px] text-center'>
                {t('required')}
              </TableHead>
              <TableHead className='bg-layout sticky top-0 z-10 w-[100px] text-center'>
                {t('actions')}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!fields.length && (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyComp
                    title={t('noFields')}
                    description={t('addFieldPrompt')}
                  />
                </TableCell>
              </TableRow>
            )}
            {fields.map((field) => {
              const errors = fieldErrors[field.__key] || {}
              return (
                <TableRow key={field.__key} className='hover:bg-transparent'>
                  <TableCell>
                    <div className='flex flex-col gap-1'>
                      <Input
                        value={field.name}
                        placeholder={t('fieldName')}
                        className={cn(errors.name && 'border-red-500')}
                        disabled={field.__locked || loading || saving}
                        onChange={(event) =>
                          updateField(
                            field.__key,
                            { name: event.target.value },
                            'name'
                          )
                        }
                      />
                      {errors.name && (
                        <span className='text-error text-xs'>
                          {errors.name}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-col gap-1'>
                      <Select
                        value={field.type_}
                        onValueChange={(value) =>
                          updateField(
                            field.__key,
                            { type_: value as TableHeadSchema['type_'] },
                            'type_'
                          )
                        }
                        disabled={field.__locked || loading || saving}
                      >
                        <SelectTrigger
                          className={cn(errors.type_ && 'border-red-500')}
                        >
                          <SelectValue placeholder={t('selectPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          {FIELD_TYPE_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.type_ && (
                        <span className='text-error text-xs'>
                          {errors.type_}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-col gap-1'>
                      <Input
                        value={field.description}
                        placeholder={t('description')}
                        className={cn(errors.description && 'border-red-500')}
                        disabled={field.__locked || loading || saving}
                        onChange={(event) =>
                          updateField(
                            field.__key,
                            { description: event.target.value },
                            'description'
                          )
                        }
                      />
                      {errors.description && (
                        <span className='text-error text-xs'>
                          {errors.description}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className='flex flex-col gap-1'>
                      <Input
                        value={String(field.default ?? '')}
                        placeholder={t('defaultValue')}
                        disabled={field.__locked || loading || saving}
                        onChange={(event) =>
                          updateField(
                            field.__key,
                            { default: event.target.value },
                            'default'
                          )
                        }
                      />
                      {errors.default && (
                        <span className='text-error text-xs'>
                          {errors.default}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className='text-center'>
                    <Switch
                      checked={!field.isNullable}
                      onCheckedChange={(checked) =>
                        updateField(field.__key, { isNullable: !checked })
                      }
                      disabled={field.__locked || loading || saving}
                    />
                  </TableCell>
                  <TableCell className='text-center'>
                    <Button
                      variant='link'
                      className='text-error'
                      onClick={() => handleDeleteField(field.__key)}
                      disabled={field.__locked || loading || saving}
                    >
                      {t('delete')}
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <DialogComp
        className='w-[480px]'
        open={importOpen}
        setOpen={(open) => {
          setImportOpen(open)
          if (!open) setImportFile(null)
        }}
        title={t('importFields')}
        onSubmit={handleImport}
        loading={importLoading}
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
            disabled={!canImport || templateLoading}
          >
            {templateLoading ? t('downloading') : t('downloadImportTemplate')}
          </Button>
        </div>
      </DialogComp>

      {showActionBar && (
        <FixedActionBar>
          <Button
            size='sm'
            variant='outline'
            onClick={handleCancel}
            disabled={saving || loading}
          >
            {t('cancel')}
          </Button>
          <Button size='sm' onClick={handleSave} disabled={saving || loading}>
            {saving ? t('saving') : t('save')}
          </Button>
        </FixedActionBar>
      )}
    </div>
  )
}
