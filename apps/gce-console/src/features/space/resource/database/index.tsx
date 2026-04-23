import { useMemo, useRef } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  databaseDeletePost,
  databaseListGet,
  externalDatabaseDeletePost,
  externalDatabaseListGet,
  type DatabaseListGetParams,
  type ExternalDatabaseListGetParams,
} from '@/servers'
import type {
  ExternalDatabaseListItem,
  GetSpaceDatabaseDetail,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { Button } from '@gce/ui'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import AutoPagination from '@/components/pagination/auto-pagination'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import DatabaseCard from './database-card'
import DatabaseCreateDialog from './database-create-dialog'
import DirectDatabaseCard from './direct-database-card'
import { cacheDatabaseDetail } from './utils'
import { DB_TYPE_META, DB_TYPE_ORDER } from './constants'

type DatabaseSearchParams = {
  space_id: number
  current?: number
  size?: number
  name?: string
  db_type?: string
}

type DirectSearchParams = {
  space_id: number
  current?: number
  size?: number
  keyword?: string
  db_type?: string
}

export default function DataBase() {
  const navigate = useNavigate()
  const searchParamsFromUrl = useSearch({ from: '/_authenticated/space/resource/' })
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const { activeSpace } = useAuth()
  const { t } = useTranslation('space')
  const createRef = useRef<{ open: () => void } | null>(null)
  const activeTab = searchParamsFromUrl.tab === 'direct' ? 'direct' : 'local'

  if (!activeSpace) return <SelectSpacePlaceholder />

  const resetParams = (): DatabaseSearchParams => ({
    space_id: activeSpace.id as number,
    current: 1,
    size: 9,
    name: undefined,
  })

  const resetDirectParams = (): DirectSearchParams => ({
    space_id: activeSpace.id as number,
    current: 1,
    size: 9,
    keyword: undefined,
    db_type: undefined,
  })

  const {
    pagination,
    data: databaseList,
    loading,
    search,
    setSearchParams,
    reset,
    reload,
  } = useTable({
    pageSize: 9,
    apiParams: resetParams(),
    apiFn: (params: DatabaseSearchParams) => {
      const query: DatabaseListGetParams & { name?: string } = {
        space_id: params.space_id,
        page: params.current ?? 1,
        size: params.size ?? 9,
        name: params.name,
      }
      return databaseListGet(query)
    },
    unInitData: !activeSpace?.id,
  })

  const {
    pagination: directPagination,
    data: directDatabaseList,
    loading: directLoading,
    search: directSearch,
    setSearchParams: setDirectSearchParams,
    reset: directReset,
    reload: directReload,
  } = useTable({
    pageSize: 9,
    apiParams: resetDirectParams(),
    apiFn: (params: DirectSearchParams) => {
      const query: ExternalDatabaseListGetParams = {
        space_id: params.space_id,
        page: params.current ?? 1,
        size: params.size ?? 9,
        keyword: params.keyword,
        db_type: params.db_type,
      }
      return externalDatabaseListGet(query)
    },
    unInitData: !activeSpace?.id,
  })

  const searchOptionsLocal: TableFormSearchConfig<DatabaseSearchParams> =
    useMemo(
      () => ({
        searchFields: [
          {
            label: '',
            key: 'name',
            type: 'searchInput',
            placeholder: t('dbName'),
          },
        ],
      }),
      [t]
    )

  const searchOptionsDirect: TableFormSearchConfig<DirectSearchParams> =
    useMemo(
      () => ({
        searchFields: [
          {
            key: 'db_type',
            type: 'select',
            placeholder: t('dbTypeLabel'),
            options: /* [
              { label: 'MySQL', value: 'mysql' },
              { label: 'PostgreSQL', value: 'postgresql' },
              { label: 'SQL Server', value: 'sqlserver' },
              { label: 'Oracle', value: 'oracle' },
              { label: 'ClickHouse', value: 'clickhouse' },
            ] */DB_TYPE_ORDER.map((item) => {
              return {
                label: DB_TYPE_META[item].label,
                value: item,
              }
            }),
            itemWidth: 160,
          },
          {
            label: '',
            key: 'keyword',
            type: 'searchInput',
            placeholder: t('dbNameOrDesc'),
            itemWidth: 200,
          },
        ],
      }),
      [t]
    )

  const currentSearchOptions =
    activeTab === 'local' ? searchOptionsLocal : searchOptionsDirect

  /** 同步数据库页签到路由，刷新后按 URL 回显选中态 */
  const handleTabChange = (tab: 'local' | 'direct') => {
    navigate({
      to: '/space/resource',
      search: (prev) => ({
        ...prev,
        type: 'database',
        tab,
      }),
      replace: true,
    })
  }

  const handleEdit = (item: GetSpaceDatabaseDetail) => {
    if (!item?.db_id) {
      toast.error(t('dbIdMissing'))
      return
    }
    cacheDatabaseDetail(item)
    navigate({
      to: '/space/resource/database',
      search: { id: String(item.db_id) },
    })
  }

  const handleDelete = (item: GetSpaceDatabaseDetail) => {
    if (!item?.db_id) {
      toast.error(t('dbIdMissing'))
      return
    }
    confirm({
      desc: t('confirmDeleteDatabase', {
        name: item.name ? `「${item.name}」` : '',
      }),
      destructive: true,
      onOk: async () => {
        const { error } = await databaseDeletePost({
          param: { pks: [item.db_id] },
          space_id: activeSpace.id as number,
        })
        if (!error) {
          toast.success(t('deleteSuccess'))
          reload()
        }
      },
    })
  }

  const handleDirectEdit = (item: ExternalDatabaseListItem) => {
    navigate({
      to: '/space/resource/database/create',
      search: { dbId: item.id },
    })
  }

  const handleDirectDelete = (item: ExternalDatabaseListItem) => {
    confirm({
      desc: t('confirmDeleteDatabase', {
        name: item.name ? `「${item.name}」` : '',
      }),
      destructive: true,
      onOk: async () => {
        const { error } = await externalDatabaseDeletePost({
          param: { pks: [item.id] },
          space_id: activeSpace.id as number,
        })
        if (!error) {
          toast.success(t('deleteSuccess'))
          directReload()
        }
      },
    })
  }

  const handleCreate = () => {
    if (activeTab === 'local') {
      createRef.current?.open?.()
      return
    }
    navigate({ to: '/space/resource/database/create' })
  }

  const handleAnnotate = (db: ExternalDatabaseListItem) => {
    navigate({
      to: '/space/resource/database/annotation',
      search: {
        dbId: String(db.id),
        dbName: db.name,
      },
    })
  }

  const handleOpenSettings = (db: ExternalDatabaseListItem) => {
    navigate({
      to: '/space/resource/database/open-settings',
      search: {
        dbId: String(db.id),
        dbName: db.name,
      },
    })
  }

  return (
    <div className='relative flex h-full w-full flex-col'>
      <div className='flex items-center justify-between gap-4'>
        <div className='flex flex-1 items-center flex-wrap pt-[2px]'>
          {/* Tabs */}
          <div className='mr-4 flex h-[32px] items-center rounded-[4px]'>
            <div
              className={`flex h-full cursor-pointer whitespace-nowrap items-center justify-center rounded-l-[4px] border px-[16px] ${activeTab === 'local'
                  ? 'border-primary text-primary font-medium relative z-2 dark:bg-background'
                  : 'hover:text-primary border-[#e1e3ef] text-[#5f6873] transition-colors dark:border-b1 dark:bg-muted dark:text-text-regular'
                }`}
              onClick={() => {
                handleTabChange('local')
              }}
            >
              {t('localData')}
            </div>
            <div
              className={`-ml-[1px] flex h-full whitespace-nowrap cursor-pointer items-center justify-center rounded-r-[4px] border px-[16px] ${activeTab === 'direct'
                  ? 'border-primary text-primary relative z-10 font-medium dark:bg-background'
                  : 'hover:text-primary relative border-[#e1e3ef] text-[#5f6873] transition-colors dark:border-b1 dark:bg-muted dark:text-text-regular'
                }`}
              onClick={() => handleTabChange('direct')}
            >
              {t('directConnect')}
            </div>
          </div>
          {activeTab === 'local' ? (
            <SearchForm
              className='py-0'
              options={searchOptionsLocal}
              onChange={(values) =>
                setSearchParams(values as DatabaseSearchParams)
              }
              onSearch={(values) => search(values as DatabaseSearchParams)}
              onReset={reset}
            />
          ) : (
            <SearchForm
              className='py-0'
              options={searchOptionsDirect}
              onChange={(values) =>
                setDirectSearchParams(values as DirectSearchParams)
              }
              onSearch={(values) => directSearch(values as DirectSearchParams)}
              onReset={directReset}
            />
          )}
        </div>
        <Button
          onClick={handleCreate}
          className='shrink-0 bg-gradient-to-r from-[#38f] to-[#b168ff]'
        >
          <Plus size={14} className='mr-1' />
          {t('createDatabase')}
        </Button>
      </div>
      <div className='relative flex flex-1 flex-col gap-4 overflow-hidden px-1 py-4'>
        <Loading loading={activeTab === 'local' ? loading : directLoading} />
        {activeTab === 'local' ? (
          databaseList.length ? (
            <div className='grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] gap-[16px]'>
              {databaseList.map((item) => (
                <DatabaseCard
                  key={item.db_id}
                  data={item}
                  onEdit={() => handleEdit(item)}
                  onDelete={() => handleDelete(item)}
                />
              ))}
            </div>
          ) : (
            <div className='flex h-full w-full items-center justify-center'>
              <EmptyComp loading={loading} />
            </div>
          )
        ) : directDatabaseList.length ? (
          <div className='grid grid-cols-[repeat(auto-fill,minmax(320px,1fr))] content-start gap-[16px]'>
            {directDatabaseList.map((item) => (
              <DirectDatabaseCard
                key={item.id}
                data={item}
                onEdit={() => handleDirectEdit(item)}
                onDelete={() => handleDirectDelete(item)}
                onAnnotate={() => handleAnnotate(item)}
                onSetting={() => handleOpenSettings(item)}
              />
            ))}
          </div>
        ) : (
          <div className='flex h-full w-full items-center justify-center'>
            <EmptyComp loading={directLoading} />
          </div>
        )}
      </div>

      {activeTab === 'local' ? (
        <AutoPagination
          className='justify-end'
          showJumpInput={false}
          page={pagination.current}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onChange={pagination.onChange}
        />
      ) : (
        <AutoPagination
          className='justify-end'
          showJumpInput={false}
          page={directPagination.current}
          pageSize={directPagination.pageSize}
          total={directPagination.total}
          onChange={directPagination.onChange}
        />
      )}

      <DatabaseCreateDialog ref={createRef} onSuccess={reload} />
    </div>
  )
}
