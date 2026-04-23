import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  externalDatabaseByDbIdGet,
  externalDatabaseViewOpenListGet,
  externalDatabaseViewOpenStatisticsGet,
  externalDatabaseViewOpenStatusByViewIdPost,
} from '@/servers'
import type {
  ExternalDatabaseViewListItem,
  ExternalDatabaseViewOpenListGetParams,
  GetExternalDatabaseDetail,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import type { RequestResult } from '@/servers/request/request'
import {
  Button,
  Switch,
} from '@gce/ui'
import { Database } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import { useConfirm } from '@/hooks/use-confirm'
import BreadcrumbComp from '@/components/breadcrumb'
import Loading from '@/components/common/loading'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SvgIcon from '@/components/common/svg-icon'
import { ViewLayout } from '@/components/layout/view-layout'
import Table from '@/components/table'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import type { TableColumn } from '@/components/table/type'
import { useTable } from '@/hooks/use-table'
import type {
  DatabaseOpenSettingsFilters,
  DatabaseOpenSettingsStatus,
} from '../types'
import { DB_TYPE_META, type DBTypeId } from '../constants'
import SectionTitle from '@gce/ui/custom/section-title'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'

type OpenSettingsViewItem = {
  id: string
  tableId: number
  name: string
  description: string
  tableName: string
  openQuery: boolean
}

type OpenSettingsSearchFormValues = Partial<DatabaseOpenSettingsFilters>

type OpenSettingsTableParams = {
  space_id: number
  current?: number
  size?: number
  keyword?: string
  status?: DatabaseOpenSettingsStatus
}

type OpenSettingsViewListResponse = {
  data?: {
    page?: {
      total?: number
      size?: number
    }
    content?: OpenSettingsViewItem[]
    empty?: boolean
  }
}

const mapViewItem = (
  view: ExternalDatabaseViewListItem
): OpenSettingsViewItem => ({
  id: String(view.id),
  tableId: view.tableId,
  name: view.viewName,
  description: view.sourceViewName || '',
  tableName: view.sourceTableName,
  openQuery: view.isOpenQuery,
})

const PAGE_SIZE = 5

export default function DatabaseOpenSettingsPage() {
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const { t } = useTranslation('space')
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const search = useSearch({
    from: '/_authenticated/space/resource/database/open-settings',
  })

  const dbId = Number(search.dbId)
  const spaceId = activeSpace?.id as number

  const [dbDetails, setDbDetails] = useState<GetExternalDatabaseDetail | null>(null)
  const [stats, setStats] = useState({
    total: 0,
    opened: 0,
  })
  const [showNotice, setShowNotice] = useState(true)

  const database = useMemo(
    () => ({
      dbId: search.dbId || '',
      dbName: search.dbName || '',
    }),
    [search.dbId, search.dbName]
  )

  const initialParams = useMemo(
    (): OpenSettingsTableParams => ({
      space_id: spaceId,
      current: 1,
      size: PAGE_SIZE,
      status: 'all',
    }),
    [spaceId]
  )

  const searchOptions: TableFormSearchConfig<OpenSettingsSearchFormValues> =
    useMemo(
      () => ({
        searchFields: [
          {
            key: 'keyword',
            type: 'searchInput',
            placeholder: t('databaseOpenSettings.searchPlaceholder'),
            itemWidth: 180,
          },
          {
            key: 'status',
            type: 'select',
            placeholder: t('databaseAnnotation.openQueryStatus'),
            // defaultValue: 'all',
            options: [
              // { label: t('databaseAnnotation.allStatus'), value: 'all' },
              { label: t('databaseAnnotation.opened'), value: 'open' },
              { label: t('databaseAnnotation.closed'), value: 'closed' },
            ],
            itemWidth: 180,
          },
        ],
      }),
      [t]
    )

  const fetchViews = useCallback(
    async (
      params: OpenSettingsTableParams
    ): Promise<RequestResult<OpenSettingsViewListResponse>> => {
      const query: ExternalDatabaseViewOpenListGetParams = {
        space_id: params.space_id,
        page: params.current ?? 1,
        size: params.size ?? PAGE_SIZE,
        view_name: params.keyword,
        is_open_query:
          params.status === 'open'
            ? true
            : params.status === 'closed'
              ? false
              : undefined,
      }
      const { data, error } = await externalDatabaseViewOpenListGet(query)

      return {
        error,
        data: data
          ? {
            ...data,
            content: (data.content ?? []).map(mapViewItem),
          }
          : data,
      }
    },
    []
  )

  const fetchStats = useCallback(async () => {
    if (!spaceId) return

    const { data, error } = await externalDatabaseViewOpenStatisticsGet({
      space_id: spaceId,
    })
    if (error) return

    setStats({
      total: data?.viewTotal ?? 0,
      opened: data?.openQueryCount ?? 0,
    })
  }, [spaceId])

  const getDbDetails = useCallback(async () => {
    if (!dbId || !spaceId) return

    const { error, data } = await externalDatabaseByDbIdGet(dbId, {
      space_id: spaceId,
    })
    if (!error) {
      setDbDetails(data || null)
    }
  }, [dbId, spaceId])

  const dbType = dbDetails?.dbType as DBTypeId | undefined
  const dbIcon = dbType ? DB_TYPE_META[dbType]?.icon : undefined

  const {
    pagination,
    data: views,
    loading,
    search: searchViews,
    reset,
    reload,
  } = useTable({
    pageSize: PAGE_SIZE,
    apiParams: initialParams,
    apiFn: fetchViews,
    unInitData: !spaceId,
  })

  const handleToggleOpenQuery = useCallback((view: OpenSettingsViewItem) => {
    const enableQuery = !view.openQuery

    confirm({
      desc: enableQuery
        ? t('databaseOpenSettings.enableConfirm', { name: view.name })
        : t('databaseOpenSettings.disableConfirm', { name: view.name }),
      confirmText: t('common.confirm'),
      cancelBtnText: t('common.cancel'),
      onOk: async () => {
        if (!spaceId) return

        const { error } = await externalDatabaseViewOpenStatusByViewIdPost(
          Number(view.id),
          {
            spaceId,
            isOpenQuery: enableQuery,
          }
        )

        if (!error) {
          reload()
          void fetchStats()
          toast.success(
            enableQuery
              ? t('databaseOpenSettings.enableSuccess')
              : t('databaseOpenSettings.disableSuccess')
          )
        }
      },
    })
  }, [confirm, fetchStats, reload, spaceId, t, toast])

  const tableColumns = useMemo<TableColumn<OpenSettingsViewItem>[]>(
    () => [
      {
        key: 'name',
        title: t('databaseOpenSettings.tableHeaders.viewName'),
        dataIndex: 'name',
        // width: 792,
        minWidth: 200,
        render: (_value, view) => {
          const { name, description, tableName } = view || {}
          return (
            <div className='flex items-center gap-2 overflow-hidden'>
              <div className='relative size-8 shrink-0'>
                <SvgIcon name='view' size={32} />
              </div>
              <div className='min-w-0'>
                <LineClampTooltip lines={1} className='text-[14px] leading-5 font-medium text-text-primary dark:text-text-primary'>
                  {name}
                </LineClampTooltip>
                <LineClampTooltip lines={1} className='text-[12px] leading-4 text-[#5F6873] dark:text-text-regular'>
                  {description || tableName}
                </LineClampTooltip>
              </div>
            </div>
          )
        },
      },
      {
        key: 'openQuery',
        title: t('databaseOpenSettings.tableHeaders.openQuery'),
        dataIndex: 'openQuery',
        width: 150,
        render: (_value, view) => {
          const { openQuery = false } = view || {}
          return (
            <div className='flex items-center gap-2'>
              <Switch
                checked={openQuery}
                onCheckedChange={() => {
                  if (view) handleToggleOpenQuery(view)
                }}
              />
              <span
                className={`text-[14px] leading-5 ${openQuery ? 'text-[#165DFF] dark:text-text-primary' : 'text-[#5F6873] dark:text-text-regular'}`}
              >
                {openQuery
                  ? t('databaseAnnotation.yes')
                  : t('databaseAnnotation.no')}
              </span>
            </div>
          )
        },
      },
      {
        key: 'actions',
        title: t('databaseOpenSettings.tableHeaders.actions'),
        dataIndex: 'operate',
        width: 140,
        fixed: 'right',
        render: (_value, view) => {
          const { id, tableId } = view || {}
          return (
            <Button
              variant='link'
              className='h-auto px-0 text-[14px] leading-5 font-normal text-[#165DFF]'
              onClick={() =>
                navigate({
                  to: '/space/resource/database/annotation',
                  search: {
                    dbId: database.dbId,
                    dbName: database.dbName,
                    tableId: tableId || undefined,
                    viewId: id ? Number(id) : undefined,
                  },
                })
              }
            >
              {t('databaseOpenSettings.detailSettings')}
            </Button>
          )
        },
      },
    ],
    [database.dbId, database.dbName, handleToggleOpenQuery, navigate, t]
  )

  useEffect(() => {
    setShowNotice(true)
    if (spaceId) {
      reset(initialParams)
    }
  }, [initialParams, reset, spaceId])

  useEffect(() => {
    void getDbDetails()
    void fetchStats()
  }, [fetchStats, getDbDetails])

  const handleSearchFormSearch = (values: Record<string, unknown>) => {
    searchViews({
      ...initialParams,
      keyword: String(values.keyword ?? '').trim() || undefined,
      status:
        (values.status as DatabaseOpenSettingsFilters['status']) || 'all',
    })
  }

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      window.history.back()
    } else {
      navigate({
        to: '/space/resource',
        search: { type: 'database', tab: 'direct' },
      })
    }
  }
  const header = (
    <BreadcrumbComp
      list={[
        {
          name: t('resourceTabs.database'),
          to: '/space/resource?type=database',
        },
        {
          name: t('databaseOpenSettings.title'),
          to: '/space/resource/database/open-settings',
        },
      ]}
      className='mb-4'
      onBack={handleBack}
    />
  )

  if (!activeSpace) return <SelectSpacePlaceholder />

  return (
    <ViewLayout scrollable={false} header={header}>
      <div className='relative flex h-full min-h-0 flex-col bg-background '>
        <Loading loading={loading} />
        <div className='mx-auto flex h-full min-h-0 w-full flex-col'>
          <div className='flex items-center gap-2'>
            <div className='flex h-10 w-10 items-center justify-center '>
              {dbIcon ? (
                <img src={dbIcon} className='w-10' alt='' />
              ) : (
                <Database className='size-6' />
              )}
            </div>
            <span className='text-[18px] font-medium text-[#101828] dark:text-text-primary'>
              {dbDetails?.name || database.dbName || '-'}
            </span>
          </div>

          <div className='mt-4 grid grid-cols-1 gap-4 md:grid-cols-2'>
            <div className='flex h-[84px] items-end justify-between overflow-hidden rounded-[8px] bg-layout px-4 py-4 dark:bg-layout'>
              <div className='flex flex-col gap-1 text-text-primary dark:text-text-primary'>
                <div className='text-[14px] leading-5 font-medium'>
                  {t('databaseOpenSettings.viewTotal')}
                </div>
                <div className='text-[20px] leading-7 font-medium'>
                  {stats.total}
                </div>
              </div>
              <div className='relative size-8 shrink-0'>
                <SvgIcon name='view' size={32} />
              </div>
            </div>

            <div className='flex h-[84px] items-end justify-between overflow-hidden rounded-[8px] bg-layout px-4 py-4 dark:bg-layout'>
              <div className='flex flex-col gap-1 text-text-primary dark:text-text-primary'>
                <div className='text-[14px] leading-5 font-medium'>
                  {t('databaseOpenSettings.openedTotal')}
                </div>
                <div className='text-[20px] leading-7 font-medium'>
                  {stats.opened}
                </div>
              </div>
              <div className='relative size-8 shrink-0'>
                <SvgIcon name='open-settings-info-search' size={32} />
              </div>
            </div>
          </div>

          {showNotice ? (
            <div className='mt-4 flex items-center gap-3 rounded-[4px] bg-[#E5EDFA] px-3 py-2 dark:bg-muted'>
              <div className='relative size-6 shrink-0'>
                <SvgIcon
                  name='open-settings-info-circle'
                  size={20}
                  className='absolute top-[2px] left-[2px]'
                />
              </div>
              <div className='flex-1 text-[14px] leading-6 text-text-primary dark:text-text-regular'>
                {t('databaseOpenSettings.notice')}
              </div>
              <button
                type='button'
                className='relative size-6 shrink-0 rounded-[4px] transition-colors hover:bg-white/70'
                onClick={() => setShowNotice(false)}
              >
                <SvgIcon
                  name='open-settings-banner-close'
                  size={10}
                  className='absolute top-[7px] left-[7px]'
                />
              </button>
            </div>
          ) : null}

          <div className='mt-4 flex items-center justify-between'>
            <SectionTitle className='mb-0!'>{t('databaseOpenSettings.listTitle')}</SectionTitle>

            <SearchForm
              options={searchOptions}
              onSearch={handleSearchFormSearch}
              showActions
              visibleThreshold={3}
              className='py-0'
            />
          </div>

          <div className='mt-4 min-h-0 flex-1 overflow-auto'>
            <Table
              data={views}
              rowKey='id'
              columns={tableColumns}
              headerTextAlign='left'
              emptyText={
                <div className='flex h-[216px] items-center justify-center text-[14px] text-[#999999] dark:text-text-regular'>
                  {t('databaseOpenSettings.empty')}
                </div>
              }
              className='w-full'
              pagination={pagination}
              showJumpInput={false}
            />
          </div>
        </div>

      </div>
    </ViewLayout>
  )
}
