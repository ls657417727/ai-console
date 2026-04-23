import { useEffect, useMemo, useRef, useState, type UIEvent } from 'react'
import { ChevronDown, LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Input, Popover, PopoverContent, PopoverTrigger } from '@gce/ui'
import EmptyComp from '@/components/common/empty-comp'
import { SearchInput } from '@/components/common/input-search'
import { cn } from '@/lib/utils'

export type SearchScrollSelectOption = {
  /** 展示文案 */
  label: string
  /** 选项值 */
  value: string
}

/**
 * 可输入搜索 + 下拉滚动加载的单选组件。
 *
 * 交互约定：
 * - 触发器只负责展示当前值
 * - 搜索输入框位于下拉层顶部
 * - 打开后输入触发防抖搜索 `onSearch`
 * - 下拉滚动触底时触发 `onLoadMore`
 */
type Props = {
  /** 当前选中值 */
  value?: string
  /** 当前可展示选项列表（由外部维护） */
  options: SearchScrollSelectOption[]
  /** 占位文案 */
  placeholder?: string
  /** 是否禁用 */
  disabled?: boolean
  /** 首屏/搜索中加载状态 */
  loading?: boolean
  /** 触底加载更多状态 */
  loadingMore?: boolean
  /** 是否还有下一页 */
  hasMore?: boolean
  /** 非打开态展示文本（常用于回显当前值） */
  displayLabel?: string
  /** 输入框 className */
  className?: string
  /** 下拉层 className */
  contentClassName?: string
  /** 搜索回调（组件内部已做 300ms 防抖） */
  onSearch?: (keyword: string) => void
  /** 触底加载回调 */
  onLoadMore?: () => void
  /** 选中回调 */
  onValueChange?: (value: string, option?: SearchScrollSelectOption) => void
}

export default function SearchScrollSelect({
  value,
  options,
  placeholder,
  disabled = false,
  loading = false,
  loadingMore = false,
  hasMore = false,
  displayLabel,
  className,
  contentClassName,
  onSearch,
  onLoadMore,
  onValueChange,
}: Props) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [keyword, setKeyword] = useState('')
  const onSearchRef = useRef(onSearch)
  const onLoadMoreRef = useRef(onLoadMore)

  useEffect(() => {
    onSearchRef.current = onSearch
  }, [onSearch])

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore
  }, [onLoadMore])

  // 触发器展示：优先选中项标签，其次使用 displayLabel（用于外部兜底回显）。
  const selectedOption = useMemo(
    () => options.find((item) => item.value === value),
    [options, value]
  )

  const inputValue = selectedOption?.label || displayLabel || ''

  // 输入搜索：仅在下拉打开时触发，避免外部无意义请求。
  useEffect(() => {
    if (!open || !onSearchRef.current) return
    const timer = window.setTimeout(() => {
      onSearchRef.current?.(keyword.trim())
    }, 300)
    return () => window.clearTimeout(timer)
  }, [keyword, open])

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen)
    if (nextOpen) {
      setKeyword('')
      return
    }
    setKeyword('')
  }

  const handleSelect = (option: SearchScrollSelectOption) => {
    onValueChange?.(option.value, option)
    setOpen(false)
    setKeyword('')
  }

  // 触底加载更多（距离底部 24px 触发）。
  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    if (!hasMore || loading || loadingMore || !onLoadMoreRef.current) return
    const target = event.currentTarget
    if (target.scrollTop + target.clientHeight >= target.scrollHeight - 24) {
      onLoadMoreRef.current()
    }
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <div className='relative w-full'>
          <Input
            value={inputValue}
            readOnly
            disabled={disabled}
            placeholder={placeholder || t('common.pleaseSelect')}
            className={cn('h-8 pr-9 text-[13px]', className)}
          />
          <ChevronDown className='pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[#98a1b2]' />
        </div>
      </PopoverTrigger>

      <PopoverContent
        align='start'
        sideOffset={6}
        className={cn('w-[var(--radix-popover-trigger-width)] p-0', contentClassName)}
      >
        <div className='max-h-[300px] overflow-auto p-1' onScroll={handleScroll}>
          <SearchInput
            value={keyword}
            inputClassName='mb-2 h-8 text-[13px]'
            placeholder={t('common.pleaseInput')}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event) => event.stopPropagation()}
          />

          {loading ? (
            <div className='flex min-h-[220px] w-full flex-col items-center justify-center gap-3 px-3 py-6 text-[#7d8795]'>
              <div className='flex size-10 items-center justify-center rounded-full bg-[#f5f7fe]'>
                <LoaderCircle className='size-5 animate-spin text-[#165dff]' />
              </div>
              <span className='text-[13px]'>{t('common.loading')}</span>
            </div>
          ) : options.length === 0 ? (
            <div className='flex min-h-[220px] w-full items-center justify-center text-xs'>
              <EmptyComp className='p-0' size={40} title={t('common.noData')} description='' />
            </div>
          ) : (
            options.map((item) => (
              <div
                key={item.value}
                role='button'
                tabIndex={0}
                className={cn(
                  'cursor-pointer rounded-sm px-2 py-1.5 text-[13px] text-[#22262b] hover:bg-[#f6f8fa]',
                  item.value === value && 'bg-[#ebf3ff] text-[#165dff]'
                )}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => handleSelect(item)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    handleSelect(item)
                  }
                }}
              >
                <span className='block truncate'>{item.label}</span>
              </div>
            ))
          )}

          {loadingMore ? (
            <div className='flex items-center gap-2 px-3 py-2 text-[12px] text-[#7d8795]'>
              <LoaderCircle className='size-3.5 animate-spin' />
              <span>{t('common.loading')}</span>
            </div>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
