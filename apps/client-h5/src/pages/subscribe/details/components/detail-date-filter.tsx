import { useState } from 'react'
import { DateRangePicker, type DateRangeValue } from '@/components/ui/date-picker'
import { ACTIVITY_TREND } from '../constants'

export default function DetailDateFilter() {
  const [dateRange, setDateRange] = useState<DateRangeValue>([
    ACTIVITY_TREND.dates[0],
    ACTIVITY_TREND.dates[ACTIVITY_TREND.dates.length - 1],
  ])

  return (
    <DateRangePicker
      value={dateRange}
      placeholder={['开始日期', '结束日期']}
      onValueChange={(nextValue) => {
        setDateRange(nextValue)
      }}
    />
  )
}
