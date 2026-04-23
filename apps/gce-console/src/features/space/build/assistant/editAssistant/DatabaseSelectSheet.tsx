import { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  databaseListGet,
  databaseTableListGet,
  externalDatabaseListGet,
  externalDatabaseViewListGet,
} from '@/servers'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  Button,
  Switch,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '@gce/ui'
import { Database, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { SearchInput } from '@/components/common/input-search'
import AutoPagination from '@/components/pagination/auto-pagination'
import {
  DB_TYPE_META,
  type DBTypeId,
} from '@/features/space/resource/database/constants'
import {
  createAssistantDatabaseKey,
  type AssistantDatabaseItem,
  type AssistantDatabaseResourceType,
} from '../assistant-database'

type DatabaseOption = {
  id: number
  name: string
  description: string
  dbType?: string
}

type DatabaseTableOption = {
  id: number
  dbId: number
  name: string
  description: string
}

type DatabaseTablePageResult = {
  content: DatabaseTableOption[]
  total: number
}

type DatabaseSource = 'local' | 'direct'
const SEARCH_DEBOUNCE_MS = 300
const DEFAULT_TABLE_PAGE_SIZE = 20
const DATABASE_TYPE_ALIAS_MAP = new Map<string, DBTypeId>([
  ['mysql', 'mysql'],
  ['mysql57', 'mysql'],
  ['postgresql', 'postgresql'],
  ['postgresql16', 'postgresql'],
  ['postgres', 'postgresql'],
  ['pgsql', 'postgresql'],
  ['clickhouse', 'clickhouse'],
  ['oracle', 'oracle'],
  ['mssql', 'sqlserver'],
  ['sqlserver', 'sqlserver'],
  ['microsoftsqlserver', 'sqlserver'],
  ['sqlite', 'sqlite'],
  ['duckdb', 'duckdb'],
  ['mongodb', 'mongodb'],
  ['mongo', 'mongodb'],
  ['redis', 'redis'],
  ['apachespark', 'spark'],
  ['spark', 'spark'],
  ['apachehive', 'hive'],
  ['hive', 'hive'],
  ['starrocks', 'starrocks'],
  ['apachedoris', 'doris'],
  ['doris', 'doris'],
  ['oceanbase', 'oceanbase'],
  ['opengauss', 'opengauss'],
  ['gaussdb', 'gaussdb'],
  ['db2', 'db2'],
  ['ibmdb2', 'db2'],
  ['vertica', 'vertica'],
  ['tugraph', 'tugraph'],
  ['neo4j', 'neo4j'],
  ['apachehbase', 'hbase'],
  ['hbase', 'hbase'],
  ['apachecassandra', 'cassandra'],
  ['cassandra', 'cassandra'],
  ['couchbase', 'couchbase'],
  ['access', 'access'],
  ['microsoftaccess', 'access'],
])

export type DatabaseSelectSheetProps = {
  children?: React.ReactNode
  value?: AssistantDatabaseItem[]
  onChange?: (value: AssistantDatabaseItem[]) => void
}

const isNonNullable = <T,>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined

const isDbTypeId = (value: string): value is DBTypeId =>
  Object.prototype.hasOwnProperty.call(DB_TYPE_META, value)

const normalizeDatabaseTypeId = (value?: string): DBTypeId | undefined => {
  const normalized = (value || '')
    .trim()
    .toLowerCase()
    .replace(/["'`]/g, '')
    .replace(/[^a-z0-9]/g, '')
  if (!normalized) return undefined
  const mapped = DATABASE_TYPE_ALIAS_MAP.get(normalized) ?? normalized
  return isDbTypeId(mapped) ? mapped : undefined
}

const resolveDatabaseTypeIcon = (value?: string) => {
  const dbTypeId = normalizeDatabaseTypeId(value)
  return dbTypeId ? DB_TYPE_META[dbTypeId]?.icon : undefined
}

const resolvePageTotal = (data: unknown, fallback = 0) => {
  const page = (data as { page?: { total?: number } })?.page
  return typeof page?.total === 'number' ? page.total : fallback
}

const normalizeLocalDatabaseOptions = (content: unknown): DatabaseOption[] => {
  if (!Array.isArray(content)) return []
  return content
    .map((item): DatabaseOption | null => {
      if (!item || typeof item !== 'object') return null
      const data = item as {
        db_id?: number
        id?: number
        name?: string
        description?: string
      }
      const resolvedId =
        typeof data.db_id === 'number'
          ? data.db_id
          : typeof data.id === 'number'
            ? data.id
            : undefined
      if (typeof resolvedId !== 'number') return null
      return {
        id: resolvedId,
        name: data.name ?? String(resolvedId),
        description: data.description ?? '',
      }
    })
    .filter(isNonNullable)
}

const normalizeExternalDatabaseOptions = (
  content: unknown
): DatabaseOption[] => {
  if (!Array.isArray(content)) return []
  return content
    .map((item): DatabaseOption | null => {
      if (!item || typeof item !== 'object') return null
      const data = item as {
        id?: number
        name?: string
        description?: string
        dbType?: unknown
        db_type?: unknown
        databaseType?: unknown
        type?: unknown
      }
      if (typeof data.id !== 'number') return null
      const option: DatabaseOption = {
        id: data.id,
        name: data.name ?? String(data.id),
        description: data.description ?? '',
      }
      const rawDbType =
        data.dbType ?? data.db_type ?? data.databaseType ?? data.type
      if (rawDbType !== null && rawDbType !== undefined) {
        const resolvedDbType = String(rawDbType).trim()
        if (resolvedDbType) {
          option.dbType = resolvedDbType
        }
      }
      return option
    })
    .filter(isNonNullable)
}

const normalizeLocalDatabaseTableOptions = (
  content: unknown,
  activeDbId?: number
): DatabaseTableOption[] => {
  if (!Array.isArray(content)) return []
  return content
    .map((item): DatabaseTableOption | null => {
      if (!item || typeof item !== 'object') return null
      const data = item as {
        table_id?: number
        id?: number
        dbId?: number
        db_id?: number
        name?: string
        description?: string
      }
      const tableId =
        typeof data.table_id === 'number'
          ? data.table_id
          : typeof data.id === 'number'
            ? data.id
            : undefined
      if (typeof tableId !== 'number') return null
      const dbId =
        typeof data.dbId === 'number'
          ? data.dbId
          : typeof data.db_id === 'number'
            ? data.db_id
            : activeDbId
      if (typeof dbId !== 'number') return null
      return {
        id: tableId,
        dbId,
        name: data.name ?? String(tableId),
        description: data.description ?? '',
      }
    })
    .filter(isNonNullable)
}

const normalizeExternalDatabaseViewOptions = (
  content: unknown,
  activeDbId?: number
): DatabaseTableOption[] => {
  if (!Array.isArray(content)) return []
  return content
    .map((item): DatabaseTableOption | null => {
      if (!item || typeof item !== 'object') return null
      const data = item as {
        id?: number
        externalDbId?: number
        viewName?: string
        sourceViewName?: string
        sourceTableName?: string
      }
      if (typeof data.id !== 'number') return null
      const dbId =
        typeof data.externalDbId === 'number' ? data.externalDbId : activeDbId
      if (typeof dbId !== 'number') return null
      return {
        id: data.id,
        dbId,
        name: data.viewName ?? data.sourceViewName ?? String(data.id),
        description: data.sourceTableName ?? data.sourceViewName ?? '',
      }
    })
    .filter(isNonNullable)
}

export default function DatabaseSelectSheet({
  children,
  value = [],
  onChange,
}: DatabaseSelectSheetProps) {
  const { t } = useTranslation('flow')
  const { activeSpace } = useAuth()
  const [open, setOpen] = useState(false)
  const [databaseSource, setDatabaseSource] = useState<DatabaseSource>('local')
  const [dbKeyword, setDbKeyword] = useState('')
  const [tableKeyword, setTableKeyword] = useState('')
  const [debouncedDbKeyword, setDebouncedDbKeyword] = useState('')
  const [debouncedTableKeyword, setDebouncedTableKeyword] = useState('')
  const [tablePage, setTablePage] = useState(1)
  const [tablePageSize, setTablePageSize] = useState(DEFAULT_TABLE_PAGE_SIZE)
  const [selectedDbId, setSelectedDbId] = useState<number | undefined>(
    undefined
  )
  const [selectedTableMap, setSelectedTableMap] = useState<
    Record<string, AssistantDatabaseItem>
  >({})

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedDbKeyword(dbKeyword.trim())
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [dbKeyword])

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTableKeyword(tableKeyword.trim())
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [tableKeyword])

  useEffect(() => {
    if (!open) return
    const nextMap = value.reduce<Record<string, AssistantDatabaseItem>>(
      (acc, item) => {
        acc[createAssistantDatabaseKey(item)] = item
        return acc
      },
      {}
    )
    setSelectedTableMap(nextMap)
    setSelectedDbId(undefined)
    setDatabaseSource('local')
    setDbKeyword('')
    setTableKeyword('')
    setDebouncedDbKeyword('')
    setDebouncedTableKeyword('')
    setTablePage(1)
    setTablePageSize(DEFAULT_TABLE_PAGE_SIZE)
  }, [open, value])

  const { data: databaseOptions, isLoading } = useQuery<DatabaseOption[]>({
    queryKey: [
      'assistant-database-list',
      activeSpace?.id,
      databaseSource,
      debouncedDbKeyword,
    ],
    enabled: open && !!activeSpace?.id,
    queryFn: async () => {
      if (!activeSpace?.id) return []
      if (databaseSource === 'local') {
        const params: Record<string, unknown> = {
          space_id: activeSpace.id,
          page: 1,
          size: 999,
        }
        if (debouncedDbKeyword) {
          params.keyword = debouncedDbKeyword
        }
        const { error, data } = await databaseListGet(
          params as Parameters<typeof databaseListGet>[0]
        )
        if (error) throw error
        const normalized = normalizeLocalDatabaseOptions(data?.content)
        if (!debouncedDbKeyword) return normalized
        const lowerKeyword = debouncedDbKeyword.toLowerCase()
        return normalized.filter(
          (item) =>
            item.name.toLowerCase().includes(lowerKeyword) ||
            item.description.toLowerCase().includes(lowerKeyword)
        )
      }
      const { error, data } = await externalDatabaseListGet({
        space_id: activeSpace.id,
        page: 1,
        size: 999,
        keyword: debouncedDbKeyword || undefined,
      })
      if (error) throw error
      return normalizeExternalDatabaseOptions(data?.content)
    },
  })

  useEffect(() => {
    if (!open) return
    if (!databaseOptions || databaseOptions.length === 0) {
      setSelectedDbId(undefined)
      return
    }
    const currentExists =
      typeof selectedDbId === 'number'
        ? databaseOptions.some((item) => item.id === selectedDbId)
        : false
    if (currentExists) return
    setSelectedDbId(databaseOptions[0].id)
    setTableKeyword('')
    setDebouncedTableKeyword('')
    setTablePage(1)
  }, [databaseOptions, open, selectedDbId])

  const { data: tablePageData, isLoading: tablesLoading } =
    useQuery<DatabaseTablePageResult>({
      queryKey: [
        'assistant-database-table-list',
        databaseSource,
        activeSpace?.id,
        selectedDbId,
        tablePage,
        tablePageSize,
        debouncedTableKeyword,
      ],
      enabled: open && !!activeSpace?.id && typeof selectedDbId === 'number',
      queryFn: async () => {
        if (!activeSpace?.id || typeof selectedDbId !== 'number') {
          return { content: [], total: 0 }
        }
        if (databaseSource === 'local') {
          const params: Record<string, unknown> = {
            db_id: selectedDbId,
            space_id: activeSpace.id,
            page: tablePage,
            size: tablePageSize,
          }
          if (debouncedTableKeyword) {
            params.keyword = debouncedTableKeyword
          }
          const { error, data } = await databaseTableListGet(
            params as Parameters<typeof databaseTableListGet>[0]
          )
          if (error) throw error
          const normalized = normalizeLocalDatabaseTableOptions(
            data?.content,
            selectedDbId
          )
          if (!debouncedTableKeyword) {
            return {
              content: normalized,
              total: resolvePageTotal(data, normalized.length),
            }
          }
          const lowerKeyword = debouncedTableKeyword.toLowerCase()
          const filtered = normalized.filter(
            (item) =>
              item.name.toLowerCase().includes(lowerKeyword) ||
              item.description.toLowerCase().includes(lowerKeyword)
          )
          return {
            content: filtered,
            total: filtered.length,
          }
        }
        const { error, data } = await externalDatabaseViewListGet({
          db_id: selectedDbId,
          space_id: activeSpace.id,
          page: tablePage,
          size: tablePageSize,
          keyword: debouncedTableKeyword || undefined,
        })
        if (error) throw error
        return {
          content: normalizeExternalDatabaseViewOptions(
            data?.content,
            selectedDbId
          ),
          total: resolvePageTotal(data),
        }
      },
    })

  const tableOptions = useMemo(
    () => tablePageData?.content ?? [],
    [tablePageData?.content]
  )
  const tableTotal = tablePageData?.total ?? 0

  useEffect(() => {
    if (!open) return
    setTablePage(1)
  }, [debouncedTableKeyword, open])

  useEffect(() => {
    if (tableTotal <= 0) return
    const totalPages = Math.ceil(tableTotal / tablePageSize)
    if (tablePage > totalPages) {
      setTablePage(totalPages)
    }
  }, [tablePage, tablePageSize, tableTotal])

  useEffect(() => {
    if (!tableOptions || tableOptions.length === 0) return
    setSelectedTableMap((prev) => {
      let changed = false
      const next = { ...prev }
      const resourceType: AssistantDatabaseResourceType =
        databaseSource === 'local' ? 'table' : 'view'
      tableOptions.forEach((table) => {
        const tableKey = createAssistantDatabaseKey({
          id: table.id,
          resourceType,
        })
        const current = next[tableKey]
        if (!current) return
        const shouldUpdateName =
          !current.name || current.name === String(current.id)
        const shouldUpdateDbId = typeof current.dbId !== 'number'
        const shouldUpdateDescription =
          !current.description && !!table.description
        if (!shouldUpdateName && !shouldUpdateDbId && !shouldUpdateDescription)
          return
        changed = true
        next[tableKey] = {
          ...current,
          name: shouldUpdateName ? table.name : current.name,
          dbId: shouldUpdateDbId ? table.dbId : current.dbId,
          description: shouldUpdateDescription
            ? table.description
            : current.description,
        }
      })
      return changed ? next : prev
    })
  }, [databaseSource, tableOptions])

  const filteredDbOptions = databaseOptions ?? []

  const filteredTableOptions = tableOptions ?? []

  const toggleTable = (table: DatabaseTableOption) => {
    setSelectedTableMap((prev) => {
      const next = { ...prev }
      const resourceType: AssistantDatabaseResourceType =
        databaseSource === 'local' ? 'table' : 'view'
      const tableKey = createAssistantDatabaseKey({
        id: table.id,
        resourceType,
      })
      if (next[tableKey]) {
        delete next[tableKey]
      } else {
        next[tableKey] = {
          id: table.id,
          name: table.name,
          dbId: table.dbId,
          description: table.description,
          resourceType,
        }
      }
      return next
    })
  }

  const selectedTableCountByDb = useMemo(() => {
    return Object.values(selectedTableMap).reduce<Record<string, number>>(
      (acc, item) => {
        if (typeof item.dbId !== 'number') return acc
        const dbKey = `${item.resourceType}:${item.dbId}`
        acc[dbKey] = (acc[dbKey] ?? 0) + 1
        return acc
      },
      {}
    )
  }, [selectedTableMap])

  const activeDb = useMemo(() => {
    if (typeof selectedDbId !== 'number') return undefined
    return databaseOptions?.find((item) => item.id === selectedDbId)
  }, [databaseOptions, selectedDbId])
  const activeDbName = activeDb?.name ?? ''
  const activeDirectDbIcon = resolveDatabaseTypeIcon(activeDb?.dbType)

  const handleSelectDb = (dbId: number) => {
    setSelectedDbId(dbId)
    setTableKeyword('')
    setDebouncedTableKeyword('')
    setTablePage(1)
  }

  const handleDatabaseSourceChange = (source: string) => {
    const nextSource: DatabaseSource = source === 'direct' ? 'direct' : 'local'
    setDatabaseSource(nextSource)
    setSelectedDbId(undefined)
    setDbKeyword('')
    setTableKeyword('')
    setDebouncedDbKeyword('')
    setDebouncedTableKeyword('')
    setTablePage(1)
  }

  const isTableSelected = (tableId: number) => {
    const resourceType: AssistantDatabaseResourceType =
      databaseSource === 'local' ? 'table' : 'view'
    return !!selectedTableMap[
      createAssistantDatabaseKey({ id: tableId, resourceType })
    ]
  }

  const selectedTotal = useMemo(() => {
    return Object.keys(selectedTableMap).length
  }, [selectedTableMap])

  const selectedTableList = useMemo(() => {
    return Object.values(selectedTableMap)
  }, [selectedTableMap])

  const getTableStateLabel = (selected: boolean) => {
    return selected ? t('databaseConfig.added') : t('databaseConfig.notAdded')
  }

  const getEmptyText = () => {
    return t('noData')
  }

  const getSearchPlaceholder = () => {
    return t('databaseConfig.searchPlaceholder')
  }

  const getLoadingText = () => {
    return t('loading')
  }

  const getSelectDbText = () => {
    return t('databaseConfig.selectDatabaseFirst')
  }

  const getDbTitleText = () => {
    return t('databaseConfig.database')
  }

  const getObjectTitleText = () => {
    return databaseSource === 'local'
      ? t('databaseConfig.table')
      : t('databaseConfig.view')
  }

  const getSheetTitleText = () => {
    return t('databaseConfig.title')
  }

  const sourceOptions = useMemo(
    () => [
      { value: 'local', label: t('databaseConfig.localDatabase') },
      { value: 'direct', label: t('databaseConfig.directDataSource') },
    ],
    [t]
  )

  const getTableNameForDisplay = (table: DatabaseTableOption) => {
    return table.name
  }

  const getTableDescriptionForDisplay = (table: DatabaseTableOption) => {
    return table.description || `${t('databaseConfig.idPrefix')}: ${table.id}`
  }

  const getDbDescriptionForDisplay = (db: DatabaseOption) => {
    const resourceType: AssistantDatabaseResourceType =
      databaseSource === 'local' ? 'table' : 'view'
    const selectedCount =
      selectedTableCountByDb[`${resourceType}:${db.id}`] ?? 0
    if (selectedCount > 0) {
      return t('databaseConfig.selectedTableCount', { count: selectedCount })
    }
    return db.description || `${t('databaseConfig.idPrefix')}: ${db.id}`
  }

  const isDbActive = (dbId: number) => dbId === selectedDbId

  const handleCancel = () => {
    setOpen(false)
  }

  const handleConfirm = () => {
    onChange?.(selectedTableList)
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        {children || (
          <Button variant='outline'>{t('databaseConfig.configure')}</Button>
        )}
      </SheetTrigger>
      <SheetContent className='flex flex-col p-0 sm:max-w-[850px]'>
        <SheetHeader className='border-b px-6 py-4'>
          <SheetTitle className='text-foreground text-xl font-medium'>
            {getSheetTitleText()}
          </SheetTitle>
        </SheetHeader>

        <div className='flex flex-1 overflow-hidden'>
          <div className='m-6 flex w-[291px] flex-col bg-layout p-4'>
            <div className='flex flex-col gap-3'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='bg-primary h-4 w-1 rounded-sm' />
                  <span className='font-medium'>{getDbTitleText()}</span>
                </div>
                {databaseSource === 'direct' ? (
                  <Link
                    to='/space/resource'
                    search={{ type: 'database', tab: 'direct' }}
                  >
                    <Button size='sm' className='h-9 gap-1 px-3'>
                      <Plus className='h-4 w-4' />
                      {t('create')}
                    </Button>
                  </Link>
                ) : (
                  <Link to='/space/resource' search={{ type: 'database' }}>
                    <Button size='sm' className='h-9 gap-1 px-3'>
                      <Plus className='h-4 w-4' />
                      {t('create')}
                    </Button>
                  </Link>
                )}
              </div>

              <div className='flex items-center gap-2'>
                <SearchInput
                  placeholder={getSearchPlaceholder()}
                  className='flex-1 bg-background-main-content'
                  value={dbKeyword}
                  onChange={(event) => setDbKeyword(event.target.value)}
                />
                <Select
                  value={databaseSource}
                  onValueChange={handleDatabaseSourceChange}
                >
                  <SelectTrigger className='h-9 w-[132px]'>
                    {
                      sourceOptions.find(
                        (item) => item.value === databaseSource
                      )?.label
                    }
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {sourceOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className='mt-4 flex-1 space-y-3 overflow-y-auto pb-4'>
              {isLoading && (
                <div className='text-muted-foreground px-2 text-sm'>
                  {getLoadingText()}
                </div>
              )}

              {!isLoading && filteredDbOptions.length === 0 && (
                <div className='text-muted-foreground px-2 text-sm'>
                  {getEmptyText()}
                </div>
              )}

              {filteredDbOptions.map((db) => {
                const active = isDbActive(db.id)
                const isDirectSource = databaseSource === 'direct'
                const directDbIcon = isDirectSource
                  ? resolveDatabaseTypeIcon(db.dbType)
                  : undefined
                return (
                  <div
                    key={db.id}
                    className={
                      active
                        ? 'border-primary/40 relative flex cursor-pointer flex-col gap-2 rounded-md border bg-background-main-content p-3 shadow-[inset_-4px_0_0_var(--primary)]'
                        : 'flex cursor-pointer flex-col gap-2 rounded-md border border-border bg-background-main-content p-3 shadow-sm transition-colors hover:bg-muted/30'
                    }
                    onClick={() => handleSelectDb(db.id)}
                  >
                    <div className='flex items-center gap-2'>
                      <div className='bg-background flex h-10 w-10 shrink-0 items-center justify-center rounded-full border'>
                        {directDbIcon ? (
                          <img
                            src={directDbIcon}
                            alt=''
                            className='h-8 w-8 object-contain'
                          />
                        ) : (
                          <Database className='text-muted-foreground h-5 w-5' />
                        )}
                      </div>
                      <div className='flex min-w-0 flex-col'>
                        <span className='text-foreground truncate text-sm font-medium'>
                          {db.name}
                        </span>
                        <span className='text-muted-foreground truncate text-xs'>
                          {getDbDescriptionForDisplay(db)}
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className='flex flex-1 flex-col border-l p-4'>
            <div className='flex items-center justify-between pb-2'>
              <div className='flex items-center gap-2'>
                <div className='bg-primary h-4 w-1 rounded-sm' />
                <span className='text-foreground font-medium'>
                  {activeDbName || getSelectDbText()} · {getObjectTitleText()}
                </span>
              </div>
              <SearchInput
                placeholder={getSearchPlaceholder()}
                className='w-[240px] bg-background-main-content'
                value={tableKeyword}
                onChange={(event) => setTableKeyword(event.target.value)}
              />
            </div>

            <div className='flex-1 space-y-3 overflow-y-auto p-4'>
              {typeof selectedDbId !== 'number' && (
                <div className='text-muted-foreground text-sm'>
                  {getSelectDbText()}
                </div>
              )}

              {typeof selectedDbId === 'number' && tablesLoading && (
                <div className='text-muted-foreground text-sm'>
                  {getLoadingText()}
                </div>
              )}

              {typeof selectedDbId === 'number' &&
                !tablesLoading &&
                filteredTableOptions.length === 0 && (
                  <div className='text-muted-foreground text-sm'>
                    {getEmptyText()}
                  </div>
                )}

              {filteredTableOptions.map((table) => {
                const checked = isTableSelected(table.id)
                return (
                  <div
                    key={table.id}
                    className='flex items-center gap-3 rounded-md border border-border bg-background-main-content p-3'
                  >
                    <div className='bg-muted/30 border-muted text-muted-foreground flex h-10 w-10 shrink-0 items-center justify-center rounded-md border'>
                      {activeDirectDbIcon ? (
                        <img
                          src={activeDirectDbIcon}
                          alt=''
                          className='h-8 w-8 object-contain'
                        />
                      ) : (
                        <Database className='text-muted-foreground h-5 w-5' />
                      )}
                    </div>
                    <div className='flex min-w-0 flex-1 flex-col'>
                      <span className='text-foreground truncate text-sm font-medium'>
                        {getTableNameForDisplay(table)}
                      </span>
                      <span className='text-muted-foreground truncate text-xs'>
                        {getTableDescriptionForDisplay(table)}
                      </span>
                    </div>
                    <div className='flex shrink-0 items-center gap-2'>
                      <Switch
                        checked={checked}
                        onCheckedChange={() => toggleTable(table)}
                      />
                      <span className='text-muted-foreground w-12 text-right text-xs'>
                        {getTableStateLabel(checked)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {typeof selectedDbId === 'number' && tableTotal > 0 && (
              <div className='border-t border-border bg-background-main-content px-4 py-2'>
                <AutoPagination
                  className='justify-end'
                  showJumpInput={false}
                  page={tablePage}
                  pageSize={tablePageSize}
                  total={tableTotal}
                  onChange={(page, size) => {
                    setTablePage(page)
                    setTablePageSize(size)
                  }}
                />
              </div>
            )}
          </div>
        </div>

        <div className='flex justify-end gap-3 border-t border-border bg-background-main-content p-4'>
          <div className='text-muted-foreground mr-auto self-center text-xs'>
            {t('databaseConfig.selectedTableTotal', { count: selectedTotal })}
          </div>
          <Button variant='outline' onClick={handleCancel}>
            {t('cancel')}
          </Button>
          <Button onClick={handleConfirm}>{t('confirm')}</Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
