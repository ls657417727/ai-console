import { useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import { Tabs, TabsList, TabsTrigger } from '@gce/ui'
import mathBg from '@/assets/imgs/mathBg.png'
import SearchForm from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { QualityQueryTab } from './components/quality-query-tab'
import { ScheduledTaskTab } from './components/scheduled-task-tab'
import { SUBSCRIPTION_TAB_ITEMS, SUBSCRIPTION_TABS_ENUMS } from './enums'
import type { QualityQueryFilterState, ScheduledTaskFilterState } from './type'
import {
  getDefaultQualityQueryFilters,
  getDefaultScheduledTaskFilters,
  getQualityQuerySearchFormOptions,
  getScheduledTaskSearchFormOptions,
  normalizeQualityQueryFilters,
} from './utils'

/**
 * 订阅页主视图，负责 Tab 壳层、统一搜索区与子视图切换。
 */
export default function Subscription() {
  const search = useSearch({ from: '/_authenticated/math/subscription/' })
  const [activeTab, setActiveTab] = useState<SUBSCRIPTION_TABS_ENUMS>(
    search.tab === SUBSCRIPTION_TABS_ENUMS.SCHEDULED_TASK
      ? SUBSCRIPTION_TABS_ENUMS.SCHEDULED_TASK
      : SUBSCRIPTION_TABS_ENUMS.QUALITY_QUERY
  )
  const [qualityQueryFilters, setQualityQueryFilters] =
    useState<QualityQueryFilterState>(getDefaultQualityQueryFilters())
  const [scheduledTaskFilters, setScheduledTaskFilters] =
    useState<ScheduledTaskFilterState>(getDefaultScheduledTaskFilters())

  return (
    <div className='flex h-full min-h-0 flex-col overflow-hidden'>
      <div className='relative mt-4'>
        <img
          src={mathBg}
          alt=''
          className='pointer-events-none absolute top-[-16px] right-0 z-0 h-full w-auto object-contain'
        />
      </div>

      <div className='mt-4 flex min-h-0 flex-1 overflow-hidden'>
        <TableLayout
          className='flex-1 p-0'
          tableSearchRender={
            <div className='flex flex-col gap-2'>
              <div className='flex items-center gap-4'>
                <div className='text-[20px]'>AI问数订阅</div>
              </div>
              <div className='flex w-full items-center justify-between'>
                <Tabs
                  value={activeTab}
                  onValueChange={(value) => {
                    setActiveTab(value as SUBSCRIPTION_TABS_ENUMS)
                  }}
                >
                  <TabsList>
                    {SUBSCRIPTION_TAB_ITEMS.map((tab) => (
                      <TabsTrigger key={tab.value} value={tab.value}>
                        {tab.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
                <SearchForm
                  className='py-0'
                  options={
                    activeTab === SUBSCRIPTION_TABS_ENUMS.QUALITY_QUERY
                      ? getQualityQuerySearchFormOptions()
                      : getScheduledTaskSearchFormOptions()
                  }
                  onSearch={(values) => {
                    if (activeTab === SUBSCRIPTION_TABS_ENUMS.QUALITY_QUERY) {
                      setQualityQueryFilters(
                        normalizeQualityQueryFilters(values)
                      )
                      return
                    }
                    setScheduledTaskFilters({
                      ruleName:
                        typeof values.ruleName === 'string'
                          ? values.ruleName
                          : '',
                      status:
                        (values.status as ScheduledTaskFilterState['status']) ??
                        getDefaultScheduledTaskFilters().status,
                    })
                  }}
                  onReset={() => {
                    if (activeTab === SUBSCRIPTION_TABS_ENUMS.QUALITY_QUERY) {
                      setQualityQueryFilters(getDefaultQualityQueryFilters())
                      return
                    }
                    setScheduledTaskFilters(getDefaultScheduledTaskFilters())
                  }}
                  showActions
                  expand={false}
                />
              </div>
            </div>
          }
        >
          {activeTab === SUBSCRIPTION_TABS_ENUMS.QUALITY_QUERY ? (
            <QualityQueryTab filters={qualityQueryFilters} />
          ) : (
            <ScheduledTaskTab filters={scheduledTaskFilters} />
          )}
        </TableLayout>
      </div>
    </div>
  )
}
