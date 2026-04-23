import { useMemo } from 'react'
import { Input } from '@gce/ui/components/input'
import { useTranslation } from 'react-i18next'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import SearchJianbianPng from '@/assets/imgs/search-jianbian.png'

type SubscribeSearchProps = {
  keyword?: string
  onSearch: (keyword: string) => void
}

export default function SubscribeSearch({
  keyword = '',
  onSearch,
}: SubscribeSearchProps) {
  const { t } = useTranslation()

  const searchOptions = useMemo<TableFormSearchConfig>(
    () => ({
      searchFields: [
        {
          key: 'keyword',
          type: 'slot',
          itemWidth: 240,
          defaultValue: keyword,
          render: ({ value, onChange }) => (
            <div className='relative w-full flex items-center'>
              <img
                src={SearchJianbianPng}
                alt=''
                aria-hidden='true'
                className='pointer-events-none z-1 h-5 w-5 object-contain absolute left-2 top-1/2 -translate-y-1/2'
              />
              <Input
                value={String(value ?? '')}
                placeholder={t('subscribe.searchPlaceholder')}
                onChange={(event) => {
                  onChange(event.target.value, 'debounce')
                }}
                className='pl-8'
                close
              />
            </div>
          ),
        },
      ],
    }),
    [keyword, t]
  )

  return (
    <SearchForm
      options={searchOptions}
      showActions={false}
      className='py-0'
      onSearch={(values) => {
        onSearch(String(values.keyword ?? ''))
      }}
    />
  )
}
