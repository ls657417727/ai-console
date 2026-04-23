import { useState } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@gce/ui'
import mathBg from '@/assets/imgs/mathBg.png'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SearchForm from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { useAuth } from '@/context/auth-provider'
import { BlacklistTab } from './components/blacklist-tab'
import { QueryLogTab } from './components/query-log-tab'
import { ViolationRuleTab } from './components/violation-rule-tab'
import { WarningRecordTab } from './components/warning-record-tab'
import { MATH_LOG_TAB_ITEMS, MATH_LOG_TABS_ENUMS } from './enums'
import type {
  BlacklistFilterState,
  QueryLogFilterState,
  ViolationRuleFilterState,
  WarningRecordFilterState,
} from './type'
import {
  getBlacklistSearchFormOptions,
  getDefaultBlacklistFilters,
  getDefaultQueryLogFilters,
  getDefaultViolationRuleFilters,
  getDefaultWarningRecordFilters,
  getQueryLogSearchFormOptions,
  getViolationRuleSearchFormOptions,
  getWarningRecordSearchFormOptions,
  normalizeBlacklistFilters,
  normalizeQueryLogFilters,
  normalizeViolationRuleFilters,
  normalizeWarningRecordFilters,
} from './utils'

export default function MathLogPage() {
  const { activeSpace } = useAuth()
  const [activeTab, setActiveTab] = useState<MATH_LOG_TABS_ENUMS>(
    MATH_LOG_TABS_ENUMS.VIOLATION_RULE
  )
  const [violationRuleFilters, setViolationRuleFilters] =
    useState<ViolationRuleFilterState>(getDefaultViolationRuleFilters())
  const [queryLogFilters, setQueryLogFilters] = useState<QueryLogFilterState>(
    getDefaultQueryLogFilters()
  )
  const [warningRecordFilters, setWarningRecordFilters] =
    useState<WarningRecordFilterState>(getDefaultWarningRecordFilters())
  const [blacklistFilters, setBlacklistFilters] =
    useState<BlacklistFilterState>(getDefaultBlacklistFilters())

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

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
                <div className='text-[20px]'>AI问数日志</div>
              </div>
              <div className='flex w-full items-center justify-between'>
                <Tabs
                  value={activeTab}
                  onValueChange={(value) => {
                    setActiveTab(value as MATH_LOG_TABS_ENUMS)
                  }}
                >
                  <TabsList>
                    {MATH_LOG_TAB_ITEMS.map((tab) => (
                      <TabsTrigger key={tab.value} value={tab.value}>
                        {tab.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
                {activeTab === MATH_LOG_TABS_ENUMS.VIOLATION_RULE ? (
                  <SearchForm
                    className='py-0'
                    options={getViolationRuleSearchFormOptions()}
                    onSearch={(values) => {
                      setViolationRuleFilters(normalizeViolationRuleFilters(values))
                    }}
                    onReset={() => {
                      setViolationRuleFilters(getDefaultViolationRuleFilters())
                    }}
                    showActions
                    expand={false}
                  />
                ) : null}
                {activeTab === MATH_LOG_TABS_ENUMS.QUERY_LOG ? (
                  <SearchForm
                    className='py-0'
                    options={getQueryLogSearchFormOptions()}
                    onSearch={(values) => {
                      setQueryLogFilters(normalizeQueryLogFilters(values))
                    }}
                    onReset={() => {
                      setQueryLogFilters(getDefaultQueryLogFilters())
                    }}
                    showActions
                    expand={false}
                  />
                ) : null}
                {activeTab === MATH_LOG_TABS_ENUMS.WARNING_RECORD ? (
                  <SearchForm
                    className='py-0'
                    options={getWarningRecordSearchFormOptions()}
                    onSearch={(values) => {
                      setWarningRecordFilters(normalizeWarningRecordFilters(values))
                    }}
                    onReset={() => {
                      setWarningRecordFilters(getDefaultWarningRecordFilters())
                    }}
                    showActions
                    expand={false}
                  />
                ) : null}
                {activeTab === MATH_LOG_TABS_ENUMS.BLACKLIST ? (
                  <SearchForm
                    className='py-0'
                    options={getBlacklistSearchFormOptions()}
                    onSearch={(values) => {
                      setBlacklistFilters(normalizeBlacklistFilters(values))
                    }}
                    onReset={() => {
                      setBlacklistFilters(getDefaultBlacklistFilters())
                    }}
                    showActions
                    expand={false}
                  />
                ) : null}
              </div>
            </div>
          }
        >
          {activeTab === MATH_LOG_TABS_ENUMS.VIOLATION_RULE ? (
            <ViolationRuleTab filters={violationRuleFilters} />
          ) : null}
          {activeTab === MATH_LOG_TABS_ENUMS.QUERY_LOG ? (
            <QueryLogTab filters={queryLogFilters} />
          ) : null}
          {activeTab === MATH_LOG_TABS_ENUMS.WARNING_RECORD ? (
            <WarningRecordTab filters={warningRecordFilters} />
          ) : null}
          {activeTab === MATH_LOG_TABS_ENUMS.BLACKLIST ? (
            <BlacklistTab filters={blacklistFilters} />
          ) : null}
        </TableLayout>
      </div>
    </div>
  )
}
