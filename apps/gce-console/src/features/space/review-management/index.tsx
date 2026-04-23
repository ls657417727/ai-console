import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  releaseManageBatchReviewPost,
  releaseManageReviewInfoPost,
  releaseManageReviewInfoStatusCountPost,
  VersionReleaseReviewBatchParamReviewResult as VersionReleaseReviewBatchParamReviewResultEnum,
  type VersionReleaseReviewItem,
  type VersionReleaseReviewPageParamCreatorType,
  type VersionReleaseReviewPageParamStatus,
} from '@/servers'
import {
  Button,
  Checkbox,
  Label,
  RadioGroup,
  RadioGroupItem,
  ScrollArea,
  Tabs,
  TabsList,
  TabsTrigger,
  Textarea,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import BookIcon from '@/assets/imgs/book-icon.png'
import { cn, formatDate } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import EmptyComp from '@/components/common/empty-comp'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import AutoPagination from '@/components/pagination/auto-pagination'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'

type ReviewTabValue = 'all' | '0' | '2' | '4'

type ReviewSearchParams = {
  current?: number
  size?: number
  keyword?: string
  creatorType?: VersionReleaseReviewPageParamCreatorType
  status?: VersionReleaseReviewPageParamStatus
}

type ReviewDialogPayload = {
  releaseReviewIds: number[]
}

type VersionReleaseReviewBatchResult =
  (typeof VersionReleaseReviewBatchParamReviewResultEnum)[keyof typeof VersionReleaseReviewBatchParamReviewResultEnum]

const STATUS_TABS: Array<{
  value: ReviewTabValue
  status: VersionReleaseReviewPageParamStatus
}> = [
    { value: 'all', status: 'all' },
    { value: '0', status: 0 },
    { value: '2', status: 2 },
    { value: '4', status: 4 },
  ]

const PLATFORM_LABEL_KEY_MAP: Record<string, string> = {
  AI_gateway: 'releaseManagement.platforms.aiGateway',
  WeCom: 'releaseManagement.platforms.weCom',
  WeChatServiceAccount: 'releaseManagement.platforms.weChatServiceAccount',
  WeChatSubscription: 'releaseManagement.platforms.weChatSubscription',
}

const RESOURCE_TYPE_LABEL_KEY_MAP: Record<string, string> = {
  assistant: 'releaseManagement.releaseTypes.assistant',
  work_flow: 'releaseManagement.releaseTypes.workFlow',
  skill: 'releaseManagement.releaseTypes.skill',
  tool: 'releaseManagement.releaseTypes.tool',
}

const getStatusMeta = (
  tSpace: ReturnType<typeof useTranslation>['t'],
  status: number
) => {
  const map: Record<number, { label: string; className: string }> = {
    0: {
      label: tSpace('reviewManagement.status.pending'),
      className: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    },
    2: {
      label: tSpace('reviewManagement.status.approved'),
      className: 'bg-green-50 text-green-700 border-green-200',
    },
    4: {
      label: tSpace('reviewManagement.status.rejected'),
      className: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    3: {
      label: tSpace('reviewManagement.status.inReview'),
      className: 'bg-blue-50 text-blue-700 border-blue-200',
    },
  }

  return map[status]
}

import { useNavigate } from '@tanstack/react-router'

export default function ReviewManagement() {
  const navigate = useNavigate()
  const { t: tSpace } = useTranslation('space')
  const { toast } = useToast()
  const { activeSpace } = useAuth()

  const [activeTab, setActiveTab] = useState<ReviewTabValue>('all')
  const [selectedReleaseIds, setSelectedReleaseIds] = useState<number[]>([])
  const [reviewDialogOpen, setReviewDialogOpen] = useState(false)
  const [reviewDialogPayload, setReviewDialogPayload] =
    useState<ReviewDialogPayload>({
      releaseReviewIds: [],
    })
  const [reviewResult, setReviewResult] =
    useState<VersionReleaseReviewBatchResult>(
      VersionReleaseReviewBatchParamReviewResultEnum.NUMBER_2
    )
  const [reviewSuggestion, setReviewSuggestion] = useState('')
  const [tabCounts, setTabCounts] = useState({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  })
  const countingRef = useRef(0)

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  const initialParams = useMemo<ReviewSearchParams>(
    () => ({
      current: 1,
      size: 12,
      keyword: undefined,
      creatorType: 'all',
      status: 'all',
    }),
    []
  )

  const { data, loading, loaded, pagination, search, searchParams, reload } =
    useTable({
      pageSize: 12,
      apiParams: initialParams,
      apiFn: (params: ReviewSearchParams) => {
        const { current, size, keyword, creatorType, status } = params
        return releaseManageReviewInfoPost({
          page: current ?? 1,
          size: size ?? 12,
          keyword: keyword?.trim() ? keyword.trim() : undefined,
          creatorType: creatorType ?? 'all',
          status: status ?? 'all',
          spaceId: activeSpace?.id,
        })
      },
    })

  const list = useMemo(() => (data as VersionReleaseReviewItem[]) || [], [data])
  const listIdSet = useMemo(() => new Set(list.map((item) => item.id)), [list])
  const isPendingTab = activeTab === '0'
  const pendingItems = useMemo(
    () => list.filter((item) => item.status === 0),
    [list]
  )
  const selectableIds = useMemo(
    () => pendingItems.map((item) => item.id),
    [pendingItems]
  )
  const selectedCount = selectedReleaseIds.length
  const selectAllState = useMemo(() => {
    if (selectableIds.length === 0) return false
    if (selectedCount === 0) return false
    if (selectedCount === selectableIds.length) return true
    return 'indeterminate'
  }, [selectableIds.length, selectedCount])

  useEffect(() => {
    setSelectedReleaseIds((prev) => prev.filter((id) => listIdSet.has(id)))
  }, [listIdSet])

  const buildPlatformLabels = useCallback(
    (tags?: string[]) => {
      if (!tags?.length) return '-'
      const labels = tags
        .map((tag) => {
          const key = PLATFORM_LABEL_KEY_MAP[String(tag)]
          return key ? tSpace(key) : String(tag)
        })
        .filter(Boolean)
      return labels.length ? labels.join('、') : '-'
    },
    [tSpace]
  )

  const buildResourceTypeLabel = useCallback(
    (value?: string) => {
      if (!value) return '-'
      const key = RESOURCE_TYPE_LABEL_KEY_MAP[String(value)]
      return key ? tSpace(key) : value
    },
    [tSpace]
  )

  const creatorOptions = useMemo(
    () => [
      { value: 'all', label: tSpace('reviewManagement.creators.all') },
      { value: 'me', label: tSpace('reviewManagement.creators.me') },
    ],
    [tSpace]
  )

  const searchOptions: TableFormSearchConfig<ReviewSearchParams> = useMemo(
    () => ({
      searchFields: [
        {
          label: tSpace('reviewManagement.filters.keyword'),
          key: 'keyword',
          type: 'searchInput',
          placeholder: tSpace('reviewManagement.filters.keywordPlaceholder'),
        },
        {
          label: tSpace('reviewManagement.filters.creator'),
          key: 'creatorType',
          type: 'select',
          options: creatorOptions,
          defaultValue: 'all',
          placeholder: tSpace('reviewManagement.filters.creatorPlaceholder'),
        },
      ],
    }),
    [creatorOptions, tSpace]
  )

  const openReviewDialog = useCallback((payload: ReviewDialogPayload) => {
    setReviewDialogPayload(payload)
    setReviewResult(VersionReleaseReviewBatchParamReviewResultEnum.NUMBER_2)
    setReviewSuggestion('')
    setReviewDialogOpen(true)
  }, [])

  const handleSubmitReview = useCallback(async () => {
    if (!reviewDialogPayload.releaseReviewIds.length) {
      toast.error(tSpace('reviewManagement.errors.noSelection'))
      return
    }

    if (
      reviewResult ===
      VersionReleaseReviewBatchParamReviewResultEnum.NUMBER_4 &&
      !reviewSuggestion.trim()
    ) {
      toast.error('请输入驳回理由')
      return
    }

    const { error } = await releaseManageBatchReviewPost({
      releaseReviewIds: reviewDialogPayload.releaseReviewIds,
      reviewResult,
      reviewSuggestion: reviewSuggestion.trim()
        ? reviewSuggestion.trim()
        : undefined,
      spaceId: activeSpace?.id != null ? activeSpace.id : undefined,
    })
    if (error) return
    toast.success(tSpace('reviewManagement.reviewSuccess'))
    setReviewDialogOpen(false)
    setSelectedReleaseIds([])
    reload()
  }, [
    reload,
    reviewDialogPayload.releaseReviewIds,
    reviewResult,
    reviewSuggestion,
    tSpace,
    toast,
  ])

  const handleTabChange = useCallback(
    (value: string) => {
      const next = value as ReviewTabValue
      if (next === activeTab) return
      setActiveTab(next)
      setSelectedReleaseIds([])
      const status =
        STATUS_TABS.find((tab) => tab.value === next)?.status ?? 'all'
      search({ status })
    },
    [activeTab, search]
  )

  const handleSearch = useCallback(
    (values: ReviewSearchParams) => {
      const keyword = values.keyword?.trim() ? values.keyword.trim() : undefined
      const creatorType = values.creatorType ?? 'all'
      const status =
        STATUS_TABS.find((tab) => tab.value === activeTab)?.status ?? 'all'
      setSelectedReleaseIds([])
      search({ keyword, creatorType, status })
    },
    [activeTab, search]
  )

  const handleReset = useCallback(() => {
    const status =
      STATUS_TABS.find((tab) => tab.value === activeTab)?.status ?? 'all'
    setSelectedReleaseIds([])
    search({ keyword: undefined, creatorType: 'all', status })
  }, [activeTab, search])

  const toggleSelect = useCallback((releaseId: number, checked: boolean) => {
    setSelectedReleaseIds((prev) => {
      const set = new Set(prev)
      if (checked) set.add(releaseId)
      else set.delete(releaseId)
      return Array.from(set)
    })
  }, [])

  const toggleSelectAll = useCallback(
    (checked: boolean | 'indeterminate') => {
      setSelectedReleaseIds(checked === true ? selectableIds : [])
    },
    [selectableIds]
  )

  const loadCounts = useCallback(
    async (filters: {
      keyword?: string
      creatorType?: VersionReleaseReviewPageParamCreatorType
    }) => {
      const requestId = ++countingRef.current

      const { data, error } = await releaseManageReviewInfoStatusCountPost({
        keyword: filters.keyword?.trim() ? filters.keyword.trim() : undefined,
        creatorType: filters.creatorType ?? 'all',
        spaceId: activeSpace?.id,
      })

      if (requestId !== countingRef.current) return
      if (error || !data) return

      const countMap: Record<number | string, number> = {}
      for (const item of data) {
        countMap[item.status] = item.count ?? 0
      }
      // status: 0=待审核, 2=已通过, 4=已驳回，all=全部之和
      const pending = countMap[0] ?? 0
      const approved = countMap[2] ?? 0
      const rejected = countMap[4] ?? 0
      const all = pending + approved + rejected
      setTabCounts({ all, pending, approved, rejected })
    },
    [activeSpace?.id]
  )

  useEffect(() => {
    const keyword = (searchParams as any)?.keyword as string | undefined
    const creatorType = (searchParams as any)?.creatorType as
      | VersionReleaseReviewPageParamCreatorType
      | undefined
    loadCounts({ keyword, creatorType })
  }, [loadCounts, searchParams])

  const batchDisabled = selectedReleaseIds.length === 0

  const tabLabel = useMemo(
    () => ({
      all: tSpace('reviewManagement.tabs.all'),
      pending: tSpace('reviewManagement.tabs.pending'),
      approved: tSpace('reviewManagement.tabs.approved'),
      rejected: tSpace('reviewManagement.tabs.rejected'),
    }),
    [tSpace]
  )

  return (
    <>
      <TableLayout
        loading={loading}
        tableSearchRender={
          <div className='flex flex-col gap-4'>
            <div className='flex items-center justify-between'>
              <Tabs
                value={activeTab}
                onValueChange={handleTabChange}
                className='w-auto'
              >
                <TabsList className='bg-muted h-9 rounded-sm p-1'>
                  <TabsTrigger
                    value='all'
                    className='data-[state=active]:bg-background data-[state=active]:text-primary rounded-sm px-4 py-1 text-sm transition-all data-[state=active]:shadow-sm'
                  >
                    {tabLabel.all} ({tabCounts.all})
                  </TabsTrigger>
                  <TabsTrigger
                    value='0'
                    className='data-[state=active]:bg-background data-[state=active]:text-primary rounded-sm px-4 py-1 text-sm transition-all data-[state=active]:shadow-sm'
                  >
                    {tabLabel.pending} ({tabCounts.pending})
                  </TabsTrigger>
                  <TabsTrigger
                    value='2'
                    className='data-[state=active]:bg-background data-[state=active]:text-primary rounded-sm px-4 py-1 text-sm transition-all data-[state=active]:shadow-sm'
                  >
                    {tabLabel.approved} ({tabCounts.approved})
                  </TabsTrigger>
                  <TabsTrigger
                    value='4'
                    className='data-[state=active]:bg-background data-[state=active]:text-primary rounded-sm px-4 py-1 text-sm transition-all data-[state=active]:shadow-sm'
                  >
                    {tabLabel.rejected} ({tabCounts.rejected})
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <div className='flex items-center justify-between'>
              <div className='flex items-center gap-2'>
                <Checkbox
                  checked={selectAllState}
                  onCheckedChange={toggleSelectAll}
                />
                <span className='text-muted-foreground text-sm'>
                  {tSpace('reviewManagement.selectAll')}
                </span>
                <span className='text-muted-foreground text-sm'>
                  {tSpace('reviewManagement.selectedCount', {
                    count: selectedCount,
                  })}
                </span>
                <Button
                  disabled={batchDisabled}
                  onClick={() => {
                    if (batchDisabled) {
                      toast.info(tSpace('reviewManagement.tips.selectFirst'))
                      return
                    }
                    openReviewDialog({ releaseReviewIds: selectedReleaseIds })
                  }}
                >
                  {tSpace('reviewManagement.batchReview')}
                </Button>
              </div>
              <SearchForm
                options={searchOptions}
                onSearch={handleSearch}
                onReset={handleReset}
              />
            </div>
          </div>
        }
      >
        <ScrollArea type='always' className="min-h-0 flex-1 box-border pl-1 pr-4 flex flex-col">
          {list.length > 0 ? (
            <div className='grid grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-4'>
              {list.map((item) => {
                const resourceTypeLabel = buildResourceTypeLabel(
                  item.resourceType
                )
                const tags = [
                  resourceTypeLabel,
                  ...(item.resourceTypeTags?.filter(Boolean) ?? []),
                ]
                  .filter(Boolean)
                  .slice(0, 6)

                const statusMeta = getStatusMeta(tSpace, item.status)
                const statusLabel = statusMeta?.label ?? item.statusName

                return (
                  <div
                    key={item.id}
                    className={cn(
                      'group border-border bg-card relative rounded-[10px] border p-4 transition-all',
                      'hover:border-border hover:from-primary/10 hover:to-background hover:bg-gradient-to-b hover:shadow-sm',
                      selectedReleaseIds.includes(item.id)
                        ? ''
                        : ''
                    )}
                  >
                    {item.status === 0 && (
                      <div className='absolute top-3 right-3 z-10'>
                        <Checkbox
                          checked={selectedReleaseIds.includes(item.id)}
                          onCheckedChange={(checked) => {
                            toggleSelect(item.id, checked === true)
                          }}
                        />
                      </div>
                    )}

                    <div className='flex items-start justify-between gap-3'>
                      <div className='flex flex-col min-w-0 gap-2'>
                        <div className='flex min-w-0 items-center gap-2'>
                          <div className='text-text-primary truncate text-[16px] font-medium'>
                            {item.resourceName}
                          </div>

                        </div>
                        {tags.length > 0 ? (
                          <div className='flex flex-wrap gap-2'>
                            {tags.map((tag, index) => (
                              <span
                                key={`${item.id}-${tag}-${index}`}
                                className={cn(
                                  'rounded-[999px] px-3 py-[2px] text-[12px] leading-[1.6]',
                                  index === 0
                                    ? 'bg-primary/10 text-primary'
                                    : 'bg-muted text-foreground'
                                )}
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className='text-muted-foreground mt-4 flex flex-col gap-2 text-sm'>
                      <div className='flex gap-2'>
                        <span className='shrink-0'>
                          {tSpace('reviewManagement.fields.aiSuggestion')}
                          {tSpace('reviewManagement.colon')}
                        </span>
                        <span
                          className={cn(
                            item.aiSuggestion
                              ? 'text-text-primary'
                              : 'text-muted-foreground'
                          )}
                        >
                          {item.aiSuggestion || '-'}
                        </span>
                      </div>
                      <div className='flex gap-2'>
                        <span className='shrink-0'>
                          {tSpace('reviewManagement.fields.platforms')}
                          {tSpace('reviewManagement.colon')}
                        </span>
                        <span className='text-text-primary'>
                          {buildPlatformLabels(item.platformTags)}
                        </span>
                      </div>
                      <div className='flex gap-2'>
                        <span className='shrink-0'>
                          {tSpace('reviewManagement.fields.appliedAt')}
                          {tSpace('reviewManagement.colon')}
                        </span>
                        <span className='text-text-primary'>
                          {item.applyTime
                            ? formatDate(item.applyTime, 'YYYY-MM-DD')
                            : '-'}
                        </span>
                      </div>
                      {item.status !== 0 && item.reviewSuggestion ? (
                        <div className='flex gap-2'>
                          <span className='shrink-0'>
                            {tSpace('reviewManagement.fields.reviewSuggestion')}
                            {tSpace('reviewManagement.colon')}
                          </span>
                          <span className='text-text-primary break-words'>
                            {item.reviewSuggestion}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className='absolute right-3 bottom-3 flex items-center gap-2'>
                      {item.status === 0 ? (
                        <Button
                          size='sm'
                          variant='default'
                          className='shrink-0'
                          onClick={() =>
                            navigate({
                              to: '/space/review-management/review-details/$id',
                              params: { id: String(item.id) },
                              search: {
                                resourceId: item.resourceId,
                                resourceType: item.resourceType,
                                aiSuggestion: item.aiSuggestion || undefined,
                                aiSuggestionDetail: item.aiSuggestionDetail || undefined,
                              },
                            })
                          }
                        >
                          {tSpace('reviewManagement.review')}
                        </Button>
                      ) : (
                        <span
                          className={cn(
                            'inline-flex shrink-0 items-center rounded-[8px] border px-3 py-[6px] text-xs cursor-pointer hover:opacity-80 transition-opacity',
                            statusMeta?.className ??
                            'bg-muted text-muted-foreground border-border'
                          )}
                          onClick={() =>
                            navigate({
                              to: '/space/review-management/review-details/$id',
                              params: { id: String(item.id) },
                              search: {
                                resourceId: item.resourceId,
                                resourceType: item.resourceType,
                                aiSuggestion: item.aiSuggestion || undefined,
                                aiSuggestionDetail: item.aiSuggestionDetail || undefined,
                                reviewStatus: item.status,
                                reviewSuggestion: item.reviewSuggestion || undefined,
                                platformTags: item.platformTags?.join(',') || undefined,
                              },
                            })
                          }
                        >
                          {statusLabel}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            !loading && (
              <div className='flex items-center justify-center py-12'>
                <EmptyComp
                  title={tSpace('reviewManagement.emptyTitle')}
                  description={tSpace('reviewManagement.emptyDesc')}
                />
              </div>
            )
          )}
        </ScrollArea>
        {loaded && list.length > 0 ? (
          <AutoPagination
            className='mt-2 justify-end'
            showJumpInput={false}
            page={pagination.current}
            {...pagination}
          />
        ) : null}
      </TableLayout>

      <DialogComp
        open={reviewDialogOpen}
        setOpen={setReviewDialogOpen}
        title={tSpace('reviewManagement.dialog.title')}
        className='w-[520px]'
        onSubmit={handleSubmitReview}
      >
        <div className='flex flex-col gap-4'>
          <div className='flex flex-col gap-2'>
            <Label className='text-sm'>
              {tSpace('reviewManagement.dialog.result')}
            </Label>
            <RadioGroup
              value={reviewResult}
              onValueChange={(val) =>
                setReviewResult(
                  val as VersionReleaseReviewBatchResult
                )
              }
              className='flex items-center gap-6'
            >
              <div className='flex items-center gap-2'>
                <RadioGroupItem
                  value={
                    VersionReleaseReviewBatchParamReviewResultEnum.NUMBER_2
                  }
                  id='review-approve'
                />
                <Label htmlFor='review-approve'>
                  {tSpace('reviewManagement.dialog.approve')}
                </Label>
              </div>
              <div className='flex items-center gap-2'>
                <RadioGroupItem
                  value={
                    VersionReleaseReviewBatchParamReviewResultEnum.NUMBER_4
                  }
                  id='review-reject'
                />
                <Label htmlFor='review-reject'>
                  {tSpace('reviewManagement.dialog.reject')}
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className='flex flex-col gap-2'>
            <Label className='text-sm'>
              {tSpace('reviewManagement.dialog.suggestion')}
            </Label>
            <Textarea
              value={reviewSuggestion}
              onChange={(e) => setReviewSuggestion(e.target.value)}
              placeholder={
                reviewResult ===
                  VersionReleaseReviewBatchParamReviewResultEnum.NUMBER_4
                  ? '请输入驳回理由'
                  : '请输入审核意见（选填）'
              }
              rows={4}
            />
          </div>
        </div>
      </DialogComp>
    </>
  )
}
