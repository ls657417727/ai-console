import { useCallback, useEffect, useRef, useState } from 'react'
import { modelPageGeneralGet } from '@/servers'
import { LoaderCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import SearchScrollSelect from '@/components/select/search-scroll-select'
import type { ModelExperienceAvailableModel } from '../types'

const MODEL_PAGE_SIZE = 20

export function ModelExperienceModelPicker({
  value,
  label,
  options,
  loading = false,
  switching = false,
  onChange,
}: {
  value?: string
  label?: string
  options: ModelExperienceAvailableModel[]
  loading?: boolean
  switching?: boolean
  onChange?: (option: ModelExperienceAvailableModel) => void
}) {
  const { t } = useTranslation()
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id
  const [modelOptions, setModelOptions] =
    useState<ModelExperienceAvailableModel[]>(options)
  const [hasMore, setHasMore] = useState(true)
  const [searching, setSearching] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  const loadingRef = useRef(false)
  const currentRef = useRef(1)

  useEffect(() => {
    if (!spaceId) return
    setModelOptions(options)
  }, [options, spaceId])

  const loadModelOptions = useCallback(
    async ({
      reset = false,
      nextKeyword = searchKeyword,
    }: { reset?: boolean; nextKeyword?: string } = {}) => {
      if (!spaceId || loadingRef.current) return

      const nextCurrent = reset ? 1 : currentRef.current
      loadingRef.current = true
      if (reset) {
        setSearching(true)
      } else {
        setLoadingMore(true)
      }

      const { error, data } = await modelPageGeneralGet(
        {
          spaceId,
          current: nextCurrent,
          size: MODEL_PAGE_SIZE,
          // status: '2',
          name: nextKeyword || undefined,
        },
        { hideToast: true }
      )

      if (!error) {
        const nextItems = (data?.content || [])
          .filter((item) => item.id && item.name)
          .map((item) => ({ id: item.id as string, name: item.name as string }))

        setModelOptions((previous) => {
          const base = reset ? [] : previous
          const unique = new Map<string, ModelExperienceAvailableModel>()
          base.forEach((item) => unique.set(item.id, item))
          nextItems.forEach((item) => unique.set(item.id, item))
          return [...unique.values()]
        })
        currentRef.current = nextCurrent + 1
        setHasMore(nextItems.length >= MODEL_PAGE_SIZE)
      }

      loadingRef.current = false
      setSearching(false)
      setLoadingMore(false)
    },
    [searchKeyword, spaceId]
  )

  const displayOptions = spaceId ? modelOptions : options

  const handleValueChange = (nextValue: string) => {
    const selected = displayOptions.find((option) => option.id === nextValue)
    if (selected) {
      onChange?.(selected)
    }
  }

  const handleSearch = (keyword: string) => {
    setSearchKeyword(keyword)
    currentRef.current = 1
    void loadModelOptions({ reset: true, nextKeyword: keyword })
  }

  const handleLoadMore = () => {
    void loadModelOptions({ reset: false, nextKeyword: searchKeyword })
  }

  return (
    <div className='relative min-w-[220px]'>
      <SearchScrollSelect
        value={value}
        options={displayOptions.map((item) => ({
          value: item.id,
          label: item.name,
        }))}
        displayLabel={label}
        disabled={loading || switching}
        loading={loading || searching}
        loadingMore={loadingMore}
        hasMore={hasMore}
        placeholder={t('page.modelExperience.modelPicker.selectModel')}
        className='text-text-primary border-0 bg-transparent px-2 pr-8 text-[14px] shadow-none focus-visible:ring-0'
        contentClassName='w-[280px]'
        onSearch={handleSearch}
        onLoadMore={handleLoadMore}
        onValueChange={(nextValue) => handleValueChange(nextValue)}
      />
      {switching ? (
        <div className='bg-background/90 dark:bg-layout/90 pointer-events-none absolute top-1/2 right-9 -translate-y-1/2 rounded-full p-0.5'>
          <LoaderCircle className='text-text-regular size-3.5 animate-spin' />
        </div>
      ) : null}
    </div>
  )
}
