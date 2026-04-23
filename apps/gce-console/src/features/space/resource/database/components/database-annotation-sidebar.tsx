import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  externalDatabaseByDbIdTableViewStatisticsGet,
  externalDatabaseTableListGet,
} from '@/servers'
import type {
  ExternalDatabaseTableListItem,
  ExternalDatabaseTableListGetParams,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { Button, Checkbox } from '@gce/ui'
import { Database } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useDebounce } from '@/hooks'
import { useTable } from '@/hooks/use-table'
import { cn } from '@/lib/utils'
import Loading from '@/components/common/loading'
import { SearchInput } from '@/components/common/input-search'
import AutoPagination from '@/components/pagination/auto-pagination'
import type { DatabaseAnnotationTableItem } from '../types'
import EmptyComp from '@/components/common/empty-comp'
import SectionTitle from '@gce/ui/custom/section-title'
import DatabaseTablePng from '@/assets/imgs/database-table.png'
const PAGE_SIZE = 20

type TableSidebarSearchParams = {
  db_id: number
  space_id: number
  current?: number
  size?: number
  keyword?: string
}

const mapTableFromApi = (
  table: ExternalDatabaseTableListItem
): DatabaseAnnotationTableItem => ({
  id: String(table.id),
  code: table.sourceTableName,
  name: table.sourceTableComment || table.sourceTableName,
  description: table.sourceTableComment,
  selected: false,
  managedViewCount: table.managedViewCount,
  views: [],
})

interface DatabaseAnnotationSidebarProps {
  dbId: number
  spaceId: number
  targetTableId?: string
  selectedTableId?: string
  refreshKey?: number
  clearSelectionKey?: number
  onSelectTable: (tableId: string) => void
  onTablesChange: (tables: DatabaseAnnotationTableItem[]) => void
  onBatchGenerate: (tableIds: number[]) => void
}
// 标注统计接口
const fetchAnnotatedCount = async (_params: { dbId: number; spaceId: number }) =>  {
  const {error,data} = await externalDatabaseByDbIdTableViewStatisticsGet(_params.dbId,{
    space_id:_params.spaceId
  })
  if(!error) {
    return data?.tableWithViewCount
  }
  return 0
}

export default function DatabaseAnnotationSidebar({
  dbId,
  spaceId,
  targetTableId,
  selectedTableId,
  refreshKey = 0,
  clearSelectionKey = 0,
  onSelectTable,
  onTablesChange,
  onBatchGenerate,
}: DatabaseAnnotationSidebarProps) {
  const { t } = useTranslation('space')
  const [tables, setTables] = useState<DatabaseAnnotationTableItem[]>([])
  const [searchValue, setSearchValue] = useState('')
  const [selectedTableIds, setSelectedTableIds] = useState<string[]>([])
  const [annotatedCount, setAnnotatedCount] = useState(0)
  const [targetLocateFinished, setTargetLocateFinished] = useState(false)
  const [locatingTargetTable, setLocatingTargetTable] = useState(false)
  const selectedTableIdsRef = useRef<string[]>([])
  const initialParams = useMemo(
    (): TableSidebarSearchParams => ({
      db_id: dbId,
      space_id: spaceId,
      current: 1,
      size: PAGE_SIZE,
      keyword: undefined,
    }),
    [dbId, spaceId]
  )
  const fetchTableList = useCallback(
    (params: TableSidebarSearchParams) => {
      const query: ExternalDatabaseTableListGetParams = {
        db_id: params.db_id,
        space_id: params.space_id,
        page: params.current ?? 1,
        size: params.size ?? PAGE_SIZE,
        keyword: params.keyword,
      }
      return externalDatabaseTableListGet(query)
    },
    []
  )

  const {
    pagination,
    data: tableRows,
    loading,
    search,
    total,
    reset,
    reload,
  } = useTable({
    pageSize: PAGE_SIZE,
    apiParams: initialParams,
    apiFn: fetchTableList,
    unInitData: !dbId || !spaceId,
  })

  const fetchTargetTablePage = useCallback(
    async (tableId: string) => {
      if (!dbId || !spaceId || !tableId) return false

      let currentPage = 1
      let totalPages: number | null = null

      while (!totalPages || currentPage <= totalPages) {
        const { data, error } = await externalDatabaseTableListGet({
          db_id: dbId,
          space_id: spaceId,
          page: currentPage,
          size: PAGE_SIZE,
        })
        if (error) return false

        const tableItems = data?.content ?? []
        const totalCount = data?.page?.total
        if (totalCount) {
          totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
        }

        const matched = tableItems.some((item) => String(item.id) === tableId)
        if (matched) {
          setTables(
            tableItems.map((item) => ({
              ...mapTableFromApi(item),
              selected: selectedTableIdsRef.current.includes(String(item.id)),
            }))
          )
          pagination.onChange(currentPage, PAGE_SIZE)
          onSelectTable(tableId)
          return true
        }

        if (!totalCount && tableItems.length < PAGE_SIZE) break
        currentPage += 1
      }

      return false
    },
    [dbId, onSelectTable, pagination, spaceId]
  )

  const fetchTables = useCallback(
    async (tableItems: ExternalDatabaseTableListItem[]) => {
      if (!dbId || !spaceId) {
        setTables([])
        return
      }

      const nextTables = tableItems.map((item) => {
        return {
          ...mapTableFromApi(item),
          selected: selectedTableIdsRef.current.includes(String(item.id)),
        }
      })

      setTables(nextTables)
    },
    [dbId, spaceId]
  )


  const refreshAnnotatedCount = useCallback(async () => {
    if (!dbId || !spaceId) {
      setAnnotatedCount(0)
      return
    }

    const count = await fetchAnnotatedCount({ dbId, spaceId })
    setAnnotatedCount(count || 0)
  }, [dbId, spaceId])

  const debounceSearch = useDebounce((keyword: string) => {
    search({
      ...initialParams,
      keyword: keyword.trim() || undefined,
    })
  }, 200, false)

  useEffect(() => {
    setSearchValue('')
    setTables([])
    setSelectedTableIds([])
    setTargetLocateFinished(false)
    if (dbId && spaceId) {
      reset(initialParams)
    }
    void refreshAnnotatedCount()
  }, [dbId, initialParams, refreshAnnotatedCount, reset, spaceId])

  useEffect(() => {
    setTargetLocateFinished(false)
  }, [dbId, spaceId, targetTableId])

  useEffect(() => {
    fetchTables(tableRows)
  }, [fetchTables, tableRows])

  useEffect(() => {
    if (refreshKey > 0) {
      reload()
      void refreshAnnotatedCount()
    }
  }, [refreshAnnotatedCount, refreshKey, reload])

  useEffect(() => {
    if (clearSelectionKey > 0) {
      setSelectedTableIds([])
    }
  }, [clearSelectionKey])

  useEffect(() => {
    selectedTableIdsRef.current = selectedTableIds
  }, [selectedTableIds])

  useEffect(() => {
    setTables((prev) =>
      prev.map((table) => ({
        ...table,
        selected: selectedTableIds.includes(table.id),
      }))
    )
  }, [selectedTableIds])

  useEffect(() => {
    onTablesChange(tables)
  }, [onTablesChange, tables])

  useEffect(() => {
    if (targetTableId && !targetLocateFinished && selectedTableId !== targetTableId) {
      return
    }

    if (!tables.length) {
      if (selectedTableId) {
        onSelectTable('')
      }
      return
    }

    if (!selectedTableId || !tables.some((table) => table.id === selectedTableId)) {
      onSelectTable(tables[0].id)
    }
  }, [onSelectTable, selectedTableId, tables, targetLocateFinished, targetTableId])

  useEffect(() => {
    if (!targetTableId || targetLocateFinished || !dbId || !spaceId || loading) return

    const currentPageTarget = tables.find((table) => table.id === targetTableId)
    if (currentPageTarget) {
      onSelectTable(targetTableId)
      setTargetLocateFinished(true)
      setLocatingTargetTable(false)
      return
    }

    let ignore = false
    const locateTargetTable = async () => {
      setLocatingTargetTable(true)
      await fetchTargetTablePage(targetTableId)
      if (ignore) return
      setTargetLocateFinished(true)
      setLocatingTargetTable(false)
    }

    void locateTargetTable()

    return () => {
      ignore = true
    }
  }, [
    dbId,
    fetchTargetTablePage,
    loading,
    onSelectTable,
    spaceId,
    tables,
    targetLocateFinished,
    targetTableId,
  ])

  const allSelected =
    tables.length > 0 && tables.every((table) => selectedTableIds.includes(table.id))
  const currentPageSelectedCount = useMemo(
    () => tables.filter((table) => selectedTableIds.includes(table.id)).length,
    [selectedTableIds, tables]
  )
  const isIndeterminate =
    currentPageSelectedCount > 0 && currentPageSelectedCount < tables.length
  const selectedCount = selectedTableIds.length

  const handleSearchChange = (value: string) => {
    setSearchValue(value)
    debounceSearch(value)
  }

  const handleToggleTableSelection = (tableId: string, checked: boolean) => {
    setSelectedTableIds((prev) =>
      checked ? Array.from(new Set([...prev, tableId])) : prev.filter((id) => id !== tableId)
    )
  }

  const handleToggleAllSelection = (checked: boolean) => {
    const currentPageTableIds = tables.map((table) => table.id)
    setSelectedTableIds((prev) => {
      if (checked) {
        return Array.from(new Set([...prev, ...currentPageTableIds]))
      }
      return prev.filter((id) => !currentPageTableIds.includes(id))
    })
  }

  const handleBatchGenerate = () => {
    onBatchGenerate(selectedTableIds.map((id) => Number(id)))
  }

  return (
    <aside className='relative flex h-full w-[318px] min-w-[318px] flex-col rounded-[10px] bg-[#F5F7FE] transition-all duration-300 ease-out dark:bg-layout'>
      <Loading loading={loading || locatingTargetTable} />

      <div className='border-b border-[#EEF1F6] px-3 py-4 dark:border-b1'>
        <div className='flex items-center justify-between'>
          <SectionTitle className='text-[14px] mb-0!'>
            {t('databaseAnnotation.tableList')}
          </SectionTitle>
          <span className='text-[13px] text-text-regular'>
            {t('databaseAnnotation.annotatedProgress')}
            <span>
              <span className='text-primary'>{annotatedCount}</span> / {total}
            </span>
          </span>
        </div>

        <SearchInput
          value={searchValue}
          onChange={(event) => handleSearchChange(event.target.value)}
          placeholder={t('databaseAnnotation.searchTablePlaceholder')}
          className='mt-4 h-9 rounded-[6px] border-[#D9E1EC] bg-white text-[13px] dark:border-b1 dark:bg-background'
        />
      </div>

      <div className='flex-1 overflow-y-auto px-3'>
        <div className='space-y-[10px]'>
          {tables.map((table) => {
            const isActive = table.id === selectedTableId
            const annotated = table.managedViewCount > 0

            return (
              <button
                key={table.id}
                type='button'
                className={cn(
                  'relative w-full rounded-[8px] border bg-white px-[10px] py-[10px] text-left transition-all duration-200 ease-out hover:-translate-y-[1px] dark:border-b1 dark:bg-background',
                  isActive
                    ? 'border-[#D6E4FF] bg-[#FCFDFF] shadow-[inset_-3px_0_0_#2F6BFF] dark:bg-layout'
                    : 'border-[#EEF1F6] hover:border-[#D6E4FF] dark:hover:bg-layout'
                )}
                onClick={() => onSelectTable(table.id)}
              >
                <div className='flex items-start gap-2'>
                  <Checkbox
                    checked={table.selected}
                    onCheckedChange={(checked) =>
                      handleToggleTableSelection(table.id, Boolean(checked))
                    }
                    onClick={(event) => event.stopPropagation()}
                    className='mt-[9px]'
                  />
                  <div className='mt-[2px] flex h-[30px] w-[30px] items-center justify-center rounded-[6px] bg-[#FFF4D9] text-[#F59E0B]'>
                    {/* <Database className='size-[15px]' /> */}
                    <img src={DatabaseTablePng} className='w-[28px]'></img>
                  </div>
                  <div className='min-w-0 flex-1'>
                    <div className='truncate text-[13px] leading-[18px] font-medium text-[#344054] dark:text-text-primary'>
                      {table.code}
                    </div>
                    <div className='mt-[3px] truncate text-[12px] leading-4 text-[#667085] dark:text-text-regular'>
                      {table.name}
                    </div>
                    {annotated ? (
                      <div className='mt-[4px] inline-flex items-center gap-1 text-[12px] leading-4 text-[#16A34A] dark:text-text-regular'>
                        <span className='h-[6px] w-[6px] rounded-full bg-[#22C55E]' />
                        <span>{t('databaseAnnotation.annotated')}</span>
                      </div>
                    ) : null}
                  </div>
                </div>
              </button>
            )
          })}

          {tables.length === 0 && <EmptyComp></EmptyComp>}
        </div>
      </div>

      <div className='border-t border-[#EEF1F6] px-3 py-3 pt-4 dark:border-b1'>
        <AutoPagination
          className='mb-4 justify-center'
          page={pagination.current}
          pageSize={pagination.pageSize}
          total={pagination.total}
          showTotal={false}
          showPageSize={false}
          showJumpInput={false}
          maxVisiblePages={2}
          onChange={(nextPage, nextPageSize) => {
            pagination.onChange(nextPage, nextPageSize)
          }}
        />

        <div className='flex items-center justify-between gap-2 text-[12px] text-[#344054] dark:text-text-primary'>
          <div className='flex items-center gap-2'>
            <Checkbox
              checked={isIndeterminate ? 'indeterminate' : allSelected}
              onCheckedChange={(checked) => handleToggleAllSelection(Boolean(checked))}
            />
            <span>{t('databaseAnnotation.selectAll')}</span>
          </div>
          <span className='text-[#2F6BFF] dark:text-text-primary'>
            {t('databaseAnnotation.selectedCount', { count: selectedCount })}
          </span>
        </div>

        <Button
          disabled={selectedCount === 0}
          variant={'default'}
          className='w-full mt-3 h-10'
          // className='mt-3 h-10 w-full rounded-[6px] bg-[#5B86F1] text-[14px] transition-all duration-200 hover:bg-[#4B74DC] hover:shadow-[0_6px_18px_rgba(91,134,241,0.28)]'
          onClick={handleBatchGenerate}
        >
          {t('databaseAnnotation.batchGenerate')}
        </Button>
      </div>
    </aside>
  )
}
