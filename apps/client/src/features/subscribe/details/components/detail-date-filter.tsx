import { useMemo, useState } from 'react'
import { DateRangePicker } from '@gce/ui'
import { enUS, zhCN } from 'date-fns/locale'
import { useTranslation } from 'react-i18next'
import { ACTIVITY_TREND } from '../constants'

export default function DetailDateFilter() {
  const { t, i18n } = useTranslation()
  const [dateRange, setDateRange] = useState<[string, string]>([
    ACTIVITY_TREND.dates[0],
    ACTIVITY_TREND.dates[ACTIVITY_TREND.dates.length - 1],
  ])

  const datePickerLocale = useMemo(() => {
    const language = (i18n.language || '').toLowerCase()
    if (language.startsWith('zh')) {
      return zhCN
    }
    return enUS
  }, [i18n.language])

  return (
    <DateRangePicker
      className='w-full sm:w-[320px]'
      locale={datePickerLocale}
      value={dateRange}
      placeholder={[t('startDate'), t('common.endDate')]}
      onValueChange={(nextValue) => {
        if (nextValue.length === 2) {
          setDateRange(nextValue)
        }
      }}
    />
  )
}
