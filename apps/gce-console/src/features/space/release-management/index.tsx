import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  releaseManageCancelPost,
  releaseManageListGet,
  releaseManageOfflinePost,
  ReleaseManageListGetPlatformsAnyOfItem,
  ReleaseManageListGetReleaseTypesAnyOfItem,
  type ReleaseManageItem,
  type ReleaseManageListGetParams,
} from '@/servers'
import { Button } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { cn, formatDate } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import Table from '@/components/table'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { type TableColumn } from '@/components/table/type'

type ReleaseManageSearchParams = ReleaseManageListGetParams & {
  current?: number
}

const serializeQueryParams = (params: Record<string, any>) => {
  const searchParams = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return
    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (item === undefined || item === null || item === '') return
        searchParams.append(key, String(item))
      })
      return
    }
    searchParams.append(key, String(value))
  })
  return searchParams.toString()
}

const RELEASE_TYPE_LABEL_MAP: Record<string, string> = {
  assistant: 'releaseManagement.releaseTypes.assistant',
  work_flow: 'releaseManagement.releaseTypes.workFlow',
  skill: 'releaseManagement.releaseTypes.skill',
  tool: 'releaseManagement.releaseTypes.tool',
}

const PLATFORM_LABEL_MAP: Record<string, string> = {
  AI_gateway: 'releaseManagement.platforms.aiGateway',
  WeCom: 'releaseManagement.platforms.weCom',
  WeChatServiceAccount: 'releaseManagement.platforms.weChatServiceAccount',
  WeChatSubscription: 'releaseManagement.platforms.weChatSubscription',
}

const APPROVAL_STATUS_META_MAP: Record<
  number,
  { labelKey: string; dotClassName: string }
> = {
  0: {
    labelKey: 'releaseManagement.approvalStatuses.pending',
    dotClassName: 'bg-cyan-500',
  },
  1: {
    labelKey: 'releaseManagement.approvalStatuses.checking',
    dotClassName: 'bg-blue-500',
  },
  2: {
    labelKey: 'releaseManagement.approvalStatuses.approved',
    dotClassName: 'bg-green-500',
  },
  3: {
    labelKey: 'releaseManagement.approvalStatuses.inReview',
    dotClassName: 'bg-blue-500',
  },
  4: {
    labelKey: 'releaseManagement.approvalStatuses.rejected',
    dotClassName: 'bg-orange-500',
  },
  6: {
    labelKey: 'releaseManagement.approvalStatuses.offline',
    dotClassName: 'bg-gray-500',
  },
  7: {
    labelKey: 'releaseManagement.approvalStatuses.cancelled',
    dotClassName: 'bg-red-500',
  },
}

const formatTokenUsage = (value?: number) => {
  if (value === undefined || value === null) return '-'
  if (value < 1000) return String(value)
  const kValue = value / 1000
  const fixed = kValue < 10 ? kValue.toFixed(1) : kValue.toFixed(0)
  return `${fixed.replace(/\.0$/, '')}K`
}

export default function ReleaseManagement() {
  const { t } = useTranslation()
  const { t: tSpace } = useTranslation('space')
  const { confirm } = useConfirm()
  const { toast } = useToast()
  const { activeSpace } = useAuth()
  const navigate = useNavigate()
  const formValuesRef = useRef<Record<string, any>>({})
  const realtimeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  const initialParams = useMemo<ReleaseManageSearchParams>(
    () => ({
      current: 1,
      size: 10,
      space_id: activeSpace.id,
      creator_type: undefined,
      release_types: undefined,
      status: undefined,
      platforms: undefined,
      object_name: undefined,
    }),
    [activeSpace.id]
  )

  const { pagination, data, loading, search, reset, reload } = useTable({
    pageSize: 10,
    apiParams: initialParams,
    apiFn: (params: ReleaseManageSearchParams) => {
      const { current, page, size, ...rest } = params
      return releaseManageListGet(
        {
          ...rest,
          space_id: activeSpace.id,
          page: page ?? current ?? 1,
          size,
        },
        {
          paramsSerializer: {
            serialize: serializeQueryParams,
          },
        }
      )
    },
  })

  const creatorOptions = useMemo(
    () => [
      {
        value: 'all',
        label: tSpace('releaseManagement.creators.all'),
      },
      {
        value: 'me',
        label: tSpace('releaseManagement.creators.me'),
      },
    ],
    [tSpace]
  )

  const releaseTypeOptions = useMemo(
    () => [
      {
        value: ReleaseManageListGetReleaseTypesAnyOfItem.assistant,
        label: tSpace('releaseManagement.releaseTypes.assistant'),
      },
      {
        value: ReleaseManageListGetReleaseTypesAnyOfItem.work_flow,
        label: tSpace('releaseManagement.releaseTypes.workFlow'),
      },
      {
        value: ReleaseManageListGetReleaseTypesAnyOfItem.skill,
        label: tSpace('releaseManagement.releaseTypes.skill'),
      },
      {
        value: ReleaseManageListGetReleaseTypesAnyOfItem.tool,
        label: tSpace('releaseManagement.releaseTypes.tool'),
      },
    ],
    [tSpace]
  )

  const approvalStatusOptions = useMemo(
    () => [
      {
        value: 0,
        label: tSpace('releaseManagement.approvalStatuses.pending'),
      },
      // {
      //   value: 1,
      //   label: tSpace('releaseManagement.approvalStatuses.checking'),
      // },
      {
        value: 2,
        label: tSpace('releaseManagement.approvalStatuses.approved'),
      },
      {
        value: 3,
        label: tSpace('releaseManagement.approvalStatuses.inReview'),
      },
      {
        value: 4,
        label: tSpace('releaseManagement.approvalStatuses.rejected'),
      },
      {
        value: 6,
        label: tSpace('releaseManagement.approvalStatuses.offline'),
      },
      {
        value: 7,
        label: tSpace('releaseManagement.approvalStatuses.cancelled'),
      },
    ],
    [tSpace]
  )

  const platformOptions = useMemo(
    () => [
      {
        value: ReleaseManageListGetPlatformsAnyOfItem.AI_gateway,
        label: tSpace('releaseManagement.platforms.aiGateway'),
      },
      {
        value: ReleaseManageListGetPlatformsAnyOfItem.WeCom,
        label: tSpace('releaseManagement.platforms.weCom'),
      },
      {
        value: ReleaseManageListGetPlatformsAnyOfItem.WeChatServiceAccount,
        label: tSpace('releaseManagement.platforms.weChatServiceAccount'),
      },
      {
        value: ReleaseManageListGetPlatformsAnyOfItem.WeChatSubscription,
        label: tSpace('releaseManagement.platforms.weChatSubscription'),
      },
    ],
    [tSpace]
  )

  const list = useMemo(() => (data as ReleaseManageItem[]) || [], [data])

  const normalizeSearchParams = useCallback(
    (values: Record<string, any>): Partial<ReleaseManageSearchParams> => {
      const nextCreatorType =
        values.creator_type as ReleaseManageListGetParams['creator_type']

      const releaseTypes = Array.isArray(values.release_types)
        ? (values.release_types
          .map(String)
          .filter((v) =>
            Object.prototype.hasOwnProperty.call(
              ReleaseManageListGetReleaseTypesAnyOfItem,
              v
            )
          ) as ReleaseManageListGetParams['release_types'])
        : undefined

      const approvalStatuses = Array.isArray(values.status)
        ? values.status.map((v) => Number(v)).filter((v) => Number.isFinite(v))
        : undefined

      const platforms = Array.isArray(values.platforms)
        ? (values.platforms
          .map(String)
          .filter((v) =>
            Object.prototype.hasOwnProperty.call(
              ReleaseManageListGetPlatformsAnyOfItem,
              v
            )
          ) as ReleaseManageListGetParams['platforms'])
        : undefined
      const keyword =
        typeof values.object_name === 'string' ? values.object_name.trim() : ''

      return {
        creator_type: nextCreatorType === 'all' ? undefined : nextCreatorType,
        release_types: releaseTypes?.length ? releaseTypes : undefined,
        status: approvalStatuses?.length ? approvalStatuses : undefined,
        platforms: platforms?.length ? platforms : undefined,
        object_name: keyword ? keyword : undefined,
      }
    },
    []
  )

  const handlePublishNavigation = useCallback(
    (record: ReleaseManageItem) => {
      if (!record.resourceId) {
        toast.error(tSpace('releaseManagement.errors.missingResourceId'))
        return
      }

      const releaseType = record.releaseType
      if (releaseType === 'assistant') {
        navigate({
          to: '/space/build/assistant/$id',
          params: { id: String(record.resourceId) },
          search: { tab: 'platform-publish' },
        })
      } else if (releaseType === 'work_flow') {
        navigate({
          to: '/space/build/flow/$id',
          params: { id: String(record.resourceId) },
          search: { tab: 'platform-publish' },
        })
      } else {
        toast.info(tSpace('releaseManagement.publishNotSupported'))
      }
    },
    [navigate, tSpace, toast]
  )

  const handleEditNavigation = useCallback(
    (record: ReleaseManageItem) => {
      if (!record.resourceId) {
        toast.error(tSpace('releaseManagement.errors.missingResourceId'))
        return
      }

      const releaseType = record.releaseType
      if (releaseType === 'assistant') {
        navigate({
          to: '/space/build/assistant/$id',
          params: { id: String(record.resourceId) },
        })
      } else if (releaseType === 'work_flow') {
        navigate({
          to: '/space/build/flow/$id',
          params: { id: String(record.resourceId) },
        })
      } else {
        toast.info(tSpace('releaseManagement.editNotSupported'))
      }
    },
    [navigate, tSpace, toast]
  )

  const handleAction = useCallback(
    (action: 'offline' | 'cancel', record: ReleaseManageItem) => {
      if (!record.releaseId) {
        toast.error(tSpace('releaseManagement.errors.missingReleaseId'))
        return
      }
      if (!activeSpace?.id) {
        toast.error(tSpace('releaseManagement.errors.missingSpace'))
        return
      }

      const name = record.resourceName || record.versionName || ''

      const actionConfig = {
        offline: {
          title: tSpace('releaseManagement.actions.offlineTitle'),
          desc: tSpace('releaseManagement.actions.offlineConfirm', { name }),
          api: releaseManageOfflinePost,
          success: tSpace('releaseManagement.actions.offlineSuccess'),
        },
        cancel: {
          title: tSpace('releaseManagement.actions.cancelTitle'),
          desc: tSpace('releaseManagement.actions.cancelConfirm', { name }),
          api: releaseManageCancelPost,
          success: tSpace('releaseManagement.actions.cancelSuccess'),
        },
      }[action]

      confirm({
        title: actionConfig.title,
        desc: actionConfig.desc,
        onOk: async () => {
          const { error } = await actionConfig.api({
            release_id: record.releaseId,
            space_id: activeSpace.id,
          })
          if (error) return
          toast.success(actionConfig.success)
          reload()
        },
      })
    },
    [activeSpace?.id, confirm, reload, tSpace, toast]
  )

  const columns: TableColumn<ReleaseManageItem>[] = useMemo(
    () => [
      {
        key: 'resourceName',
        title: tSpace('releaseManagement.columns.object'),
        dataIndex: 'resourceName',
        align: 'left',
        width: 260,
        render: (_value, record) => {
          if (!record) return '-'
          return (
            <div className='flex flex-col items-start gap-1'>
              <div className='text-text-primary leading-5 font-[500] break-all'>
                {record.resourceName || '-'}
              </div>
              {record.versionName ? (
                <div className='text-text-regular text-xs leading-4 break-all'>
                  {record.versionName}
                </div>
              ) : null}
            </div>
          )
        },
      },
      {
        key: 'creatorName',
        title: tSpace('releaseManagement.columns.creator'),
        dataIndex: 'creatorName',
        align: 'left',
        width: 140,
        render: (_value, record) => {
          if (!record) return '-'
          return record.creatorName || '-'
        },
      },
      {
        key: 'releaseType',
        title: tSpace('releaseManagement.columns.releaseType'),
        dataIndex: 'releaseType',
        align: 'left',
        width: 120,
        render: (value) => {
          const key = value ? RELEASE_TYPE_LABEL_MAP[String(value)] : undefined
          return key ? tSpace(key) : value || '-'
        },
      },
      {
        key: 'spaceName',
        title: tSpace('releaseManagement.columns.space'),
        dataIndex: 'spaceName',
        align: 'left',
        width: 160,
        render: (value) => value || '-',
      },
      {
        key: 'approvalStatus',
        title: tSpace('releaseManagement.columns.approvalStatus'),
        dataIndex: 'approvalStatus',
        align: 'left',
        width: 140,
        render: (_value, record) => {
          if (!record) return '-'
          const meta = APPROVAL_STATUS_META_MAP[record.approvalStatus]
          const label =
            record.approvalStatusName || (meta ? tSpace(meta.labelKey) : '')
          if (!label) return '-'
          return (
            <div className='flex items-center gap-2'>
              <span
                className={cn(
                  'inline-block h-2 w-2 rounded-full',
                  meta?.dotClassName || 'bg-muted-foreground'
                )}
              />
              <span className='text-text-primary'>{tSpace(meta.labelKey)}</span>
            </div>
          )
        },
      },
      {
        key: 'platformTags',
        title: tSpace('releaseManagement.columns.platforms'),
        dataIndex: 'platformTags',
        align: 'left',
        width: 160,
        render: (_value, record) => {
          if (!record) return '-'
          const labels = (record.platformTags ?? [])
            .map((tag) => {
              const key = PLATFORM_LABEL_MAP[String(tag)]
              return key ? tSpace(key) : String(tag)
            })
            .filter(Boolean)
          return labels.length ? labels.join('、') : '-'
        },
      },
      {
        key: 'updatedTime',
        title: tSpace('releaseManagement.columns.latestPublishedAt'),
        dataIndex: 'updatedTime',
        align: 'left',
        width: 170,
        render: (value) => (value ? formatDate(value, 'YYYY/M/D HH:mm') : '-'),
      },
      {
        key: 'tokenUsage',
        title: tSpace('releaseManagement.columns.tokenUsage'),
        dataIndex: 'tokenUsage',
        align: 'left',
        width: 120,
        render: (value) => formatTokenUsage(value),
      },
      {
        key: 'op',
        title: tSpace('releaseManagement.columns.operations'),
        dataIndex: 'op',
        width: 140,
        fixed: 'right',
        render: (_value, record) => {
          if (!record) return null

          const status = record.approvalStatus
          const showCancel = status === 0 || status === 1
          const showOffline = status === 2
          const showPublish = status === 4 || status === 7

          return (
            <div className='flex items-center gap-2'>
              <Button
                variant='link'
                onClick={() => handleEditNavigation(record)}
              >
                {t('common.edit')}
              </Button>
              {showCancel && (
                <Button
                  variant='link'
                  onClick={() => handleAction('cancel', record)}
                >
                  {tSpace('releaseManagement.actionButtons.cancel')}
                </Button>
              )}
              {showOffline && (
                <Button
                  variant='link'
                  onClick={() => handleAction('offline', record)}
                >
                  {tSpace('releaseManagement.actionButtons.offline')}
                </Button>
              )}
              {showPublish && (
                <Button
                  variant='link'
                  onClick={() => handlePublishNavigation(record)}
                >
                  {tSpace('releaseManagement.actionButtons.publish')}
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [handleAction, handleEditNavigation, handlePublishNavigation, t, tSpace]
  )

  const searchOptions: TableFormSearchConfig<any> = useMemo(
    () => ({
      searchFields: [
        {
          key: 'creator_type',
          type: 'select',
          placeholder: tSpace('releaseManagement.filters.creator'),
          defaultValue: 'all',
          options: creatorOptions,
        },
        {
          key: 'release_types',
          type: 'multiSelect',
          placeholder: tSpace('releaseManagement.filters.releaseType'),
          inputPlaceholder: tSpace(
            'releaseManagement.filters.searchInDropdown'
          ),
          defaultValue: [],
          options: releaseTypeOptions,
        },
        {
          key: 'status',
          type: 'multiSelect',
          placeholder: tSpace('releaseManagement.filters.approvalStatus'),
          inputPlaceholder: tSpace(
            'releaseManagement.filters.searchInDropdown'
          ),
          defaultValue: [],
          options: approvalStatusOptions,
        },
        {
          label: tSpace('releaseManagement.filters.platform'),
          key: 'platforms',
          type: 'multiSelect',
          inputPlaceholder: tSpace(
            'releaseManagement.filters.searchInDropdown'
          ),
          defaultValue: [],
          options: platformOptions,
        },
        {
          label: tSpace('releaseManagement.filters.objectPlaceholder'),
          key: 'object_name',
          type: 'input',
          defaultValue: '',
        },
      ],
    }),
    [
      approvalStatusOptions,
      creatorOptions,
      platformOptions,
      releaseTypeOptions,
      tSpace,
    ]
  )

  useEffect(() => {
    return () => {
      if (realtimeTimerRef.current) {
        clearTimeout(realtimeTimerRef.current)
        realtimeTimerRef.current = null
      }
    }
  }, [])

  const handleFormSearch = useCallback(
    (values: Record<string, any>) => {
      search(normalizeSearchParams(values) as any)
    },
    [normalizeSearchParams, search]
  )

  const handleFormReset = useCallback(() => {
    reset()
  }, [reset])

  const handleFormChange = useCallback(
    (updater: any) => {
      const prev = formValuesRef.current
      const next = typeof updater === 'function' ? updater(prev) : updater
      formValuesRef.current = next

      const isSameArray = (a: unknown, b: unknown) => {
        if (!Array.isArray(a) && !Array.isArray(b)) return true
        if (!Array.isArray(a) || !Array.isArray(b)) return false
        if (a.length !== b.length) return false
        for (let i = 0; i < a.length; i++) {
          if (String(a[i]) !== String(b[i])) return false
        }
        return true
      }

      const isSameValue = (a: unknown, b: unknown) => {
        if (Array.isArray(a) || Array.isArray(b)) return isSameArray(a, b)
        return String(a ?? '') === String(b ?? '')
      }

      const keys: Array<
        | 'creator_type'
        | 'release_types'
        | 'status'
        | 'platforms'
        | 'object_name'
      > = [
          'creator_type',
          'release_types',
          'status',
          'platforms',
          'object_name',
        ]
      const changedKeys = keys.filter((k) => !isSameValue(prev?.[k], next?.[k]))

      const run = () => {
        search(normalizeSearchParams(next) as any)
      }

      if (changedKeys.length === 1 && changedKeys[0] === 'object_name') {
        if (realtimeTimerRef.current) {
          clearTimeout(realtimeTimerRef.current)
        }
        realtimeTimerRef.current = setTimeout(run, 300)
        return
      }

      if (realtimeTimerRef.current) {
        clearTimeout(realtimeTimerRef.current)
        realtimeTimerRef.current = null
      }
      run()
    },
    [normalizeSearchParams, search]
  )

  return (
    <TableLayout
      title={tSpace('releaseManagement.title')}
      tableSearchRender={
        <SearchForm
          options={searchOptions}
          onChange={handleFormChange}
          onSearch={handleFormSearch}
          onReset={handleFormReset}
          expand={true}
        />
      }
    >
      <Table
        data={list}
        loading={loading}
        columns={columns}
        rowKey='releaseId'
        pagination={pagination}
      />
    </TableLayout>
  )
}
