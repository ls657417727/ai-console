import {
  type ChangeEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  portalUserCenterCommonGet,
  portalUserCenterUsageRecordsGet,
} from '@/servers/api/atai-agent-platform/portal/portal'
import {
  Button,
  Input,
  Spinner,
} from '@gce/ui'
import dayjs from 'dayjs'
import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatNumber, getImageUrlById } from '@/lib/utils'
import { useRequest } from '@/hooks/use-request'
import DialogComp from '@/components/common/dialog'
import ResizeContainer from '@/components/common/resize-container'
import {
  USER_CENTER_USAGE_DIALOG_TITLE,
  USER_CENTER_USAGE_EMPTY_TEXT,
  USER_CENTER_USAGE_SEARCH_BUTTON_LABEL,
  USER_CENTER_USAGE_SEARCH_PLACEHOLDER,
  USER_CENTER_USAGE_SECTION_TITLE,
  USER_CENTER_USAGE_TIME_LABEL,
} from '../enums'
import type {
  UserCenterFavoriteAgentItem,
  UserCenterUsageDialogProps,
} from '../type'
import {
  filterFavoriteAgentItemsByKeyword,
  normalizeUsageAgentItems,
} from '../utils'

/** 将记录时间格式化为 YYYY-MM-DD HH:mm 文本。 */
function formatRecordTime(value: string): string {
  if (!value) return '--'
  const parsedDate = dayjs(value)
  return parsedDate.isValid() ? parsedDate.format('YYYY-MM-DD HH:mm') : value
}

/** 渲染常用/使用记录弹窗中的智能体卡片。 */
function UsageAgentCard({
  item,
  logoUrl,
  onClick,
}: {
  item: UserCenterFavoriteAgentItem
  logoUrl: string
  onClick?: (item: UserCenterFavoriteAgentItem) => void
}) {
  const { t } = useTranslation()

  return (
    <article
      className='group border-border/70 bg-background hover:border-primary/40 hover:bg-accent/30 cursor-pointer rounded-2xl border px-4 py-3 transition'
      onClick={() => onClick?.(item)}
    >
      <div className='flex gap-3'>
        <span className='bg-muted text-muted-foreground inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full'>
          {logoUrl ? (
            <img
              className='h-full w-full object-cover'
              src={logoUrl}
              alt={item.name}
            />
          ) : (
            <span className='text-sm font-semibold'>
              {Array.from(item.name)[0] ||
                t('page.userCenter.defaultAgentInitial')}
            </span>
          )}
        </span>

        <div className='min-w-0 flex-1'>
          <p className='text-foreground truncate text-base'>{item.name}</p>
          <p className='text-muted-foreground h-[38px] mt-0.5 line-clamp-2 text-sm'>
            {item.description || '--'}
          </p>
          <p className='text-muted-foreground mt-1 text-xs'>
            {t('page.userCenter.myUse')}: {formatNumber(item.visitCount)}{' '}
            <span className='mx-1'></span>
            {t(USER_CENTER_USAGE_TIME_LABEL)}:{' '}
            {formatRecordTime(item.collectTime)}
          </p>
        </div>
      </div>
    </article>
  )
}

/** 渲染常用/使用记录弹窗中的单个区块。 */
function UsageSection({
  title,
  items,
  emptyText,
  logoUrlMap,
  loading,
  onItemClick,
}: {
  title: string
  items: UserCenterFavoriteAgentItem[]
  emptyText: string
  logoUrlMap: Record<number, string>
  loading: boolean
  onItemClick?: (item: UserCenterFavoriteAgentItem) => void
}) {
  const { t } = useTranslation()

  return (
    <section>
      {/* <h3 className='text-sm font-semibold text-[#3A6A6A]'>{title}</h3> */}
      <div className='mt-3'>
        {loading && items.length === 0 ? (
          <div className='text-muted-foreground flex h-24 items-center justify-center'>
            <Spinner className='mr-2 size-4' />
            {t('page.userCenter.loading')}
          </div>
        ) : items.length > 0 ? (
          <ResizeContainer className='min-h-0' minItemWidth={320} gap={12}>
            {items.map((item) => (
              <UsageAgentCard
                key={item.id}
                item={item}
                logoUrl={logoUrlMap[item.id] || ''}
                onClick={onItemClick}
              />
            ))}
          </ResizeContainer>
        ) : (
          <div className='text-muted-foreground flex h-24 items-center justify-center text-sm'>
            {emptyText}
          </div>
        )}
      </div>
    </section>
  )
}

/** 渲染“我的常用/使用记录”弹窗。 */
export function UsageRecordsDialog({
  open,
  entry,
  onOpenChange,
}: UserCenterUsageDialogProps) {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [keywordInput, setKeywordInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [logoUrlMap, setLogoUrlMap] = useState<Record<number, string>>({})

  const { data: commonData, loading: commonLoading } = useRequest({
    api: portalUserCenterCommonGet,
    params: useMemo(() => ({ keyword }), [keyword]),
  })

  const { data: usageRecordsData, loading: usageRecordsLoading } = useRequest({
    api: portalUserCenterUsageRecordsGet,
    params: useMemo(() => ({ keyword }), [keyword]),
  })

  const commonItems = useMemo(
    () => normalizeUsageAgentItems(commonData?.commonAgents),
    [commonData]
  )
  const usageRecordItems = useMemo(
    () => normalizeUsageAgentItems(usageRecordsData?.commonAgents),
    [usageRecordsData]
  )

  const filteredCommonItems = useMemo(
    () => filterFavoriteAgentItemsByKeyword(commonItems, keyword),
    [commonItems, keyword]
  )
  const filteredUsageRecordItems = useMemo(
    () => filterFavoriteAgentItemsByKeyword(usageRecordItems, keyword),
    [keyword, usageRecordItems]
  )
  useEffect(() => {
    if (!open) return
    setKeywordInput('')
    setKeyword('')
  }, [open])

  useEffect(() => {
    if (!open) return
    const mergedItems = [...filteredCommonItems, ...filteredUsageRecordItems]
    if (mergedItems.length === 0) return

    const pendingItems = mergedItems.filter(
      (item) => item.logo && !logoUrlMap[item.id]
    )
    if (pendingItems.length === 0) return

    let canceled = false

    /** 加载弹窗智能体头像并写入本地映射。 */
    const loadLogo = async () => {
      const logoEntries = await Promise.all(
        pendingItems.map(async (item) => {
          const imageUrl = await getImageUrlById(item.logo)
          return [item.id, imageUrl] as const
        })
      )

      if (canceled) return

      setLogoUrlMap((prev) => {
        const nextMap = { ...prev }
        logoEntries.forEach(([id, imageUrl]) => {
          if (imageUrl) {
            nextMap[id] = imageUrl
          }
        })
        return nextMap
      })
    }

    void loadLogo()
    return () => {
      canceled = true
    }
  }, [filteredCommonItems, filteredUsageRecordItems, logoUrlMap, open])

  /** 根据输入关键词执行查询。 */
  function handleSearch(): void {
    setKeyword(keywordInput.trim())
  }

  /** 处理搜索框回车查询。 */
  function handleSearchInputKeyDown(
    event: KeyboardEvent<HTMLInputElement>
  ): void {
    if (event.key !== 'Enter') return
    handleSearch()
  }

  const handleAgentCardClick = useCallback(
    (item: UserCenterFavoriteAgentItem) => {
      if (!item.id || !item.flowType) return
      void navigate({
        to: '/agent-chat',
        search: {
          agentId: String(item.id),
          type: item.flowType,
        },
      })
      onOpenChange(false)
    },
    [navigate, onOpenChange]
  )

  return (
    <DialogComp
      open={open}
      setOpen={onOpenChange}
      title={t(USER_CENTER_USAGE_DIALOG_TITLE[entry])}
      footer={false}
      className='h-[80vh] w-[90vw] max-w-[1180px] overflow-hidden'
      boxClassName='flex h-full min-h-0 flex-col overflow-hidden p-0'
    >
          <div className='bg-card/90 border-b px-5 py-4 backdrop-blur md:px-6'>
            <div className='flex flex-wrap items-center gap-3'>
              <div className='bg-background flex h-9 w-full max-w-xs items-center gap-2 rounded-lg border px-3'>
                <Search className='text-muted-foreground size-4' />
                <Input
                  className='h-8 border-none bg-transparent px-0 text-sm shadow-none focus-visible:ring-0'
                  value={keywordInput}
                  placeholder={t(USER_CENTER_USAGE_SEARCH_PLACEHOLDER)}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    setKeywordInput(event.target.value)
                  }
                  onKeyDown={handleSearchInputKeyDown}
                />
              </div>
              <Button className='h-9 px-6 text-sm' onClick={handleSearch}>
                {t(USER_CENTER_USAGE_SEARCH_BUTTON_LABEL)}
              </Button>
            </div>
          </div>

          <div className='min-h-0 flex-1 overflow-y-auto px-5 py-4 md:px-6'>
            <div className='space-y-6'>
              {entry === 'common' && (
                <UsageSection
                  title={t(USER_CENTER_USAGE_SECTION_TITLE.common)}
                  items={filteredCommonItems}
                  emptyText={t(USER_CENTER_USAGE_EMPTY_TEXT.common)}
                  logoUrlMap={logoUrlMap}
                  loading={commonLoading}
                  onItemClick={handleAgentCardClick}
                />
              )}
              {entry === 'records' && (
                <UsageSection
                  title={t(USER_CENTER_USAGE_SECTION_TITLE.records)}
                  items={filteredUsageRecordItems}
                  emptyText={t(USER_CENTER_USAGE_EMPTY_TEXT.records)}
                  logoUrlMap={logoUrlMap}
                  loading={usageRecordsLoading}
                  onItemClick={handleAgentCardClick}
                />
              )}

            </div>
          </div>
    </DialogComp>
  )
}
