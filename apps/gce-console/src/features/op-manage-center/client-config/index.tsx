import { useMemo, useState } from 'react'
import { Tabs, TabsList, TabsTrigger } from '@gce/ui'
import { useTranslation } from 'react-i18next'

import { TableLayout } from '@/components/table/table-layout'

import { AppHomeConfig } from './components/app-home-config'
import { AppOtherConfig } from './components/app-other-config'
import { PcHomeConfig } from './components/pc-home-config'
import { PcOtherConfig } from './components/pc-other-config'
import type { TabValue } from './types'

export default function ClientConfig() {
  const { t } = useTranslation()

  const [activeTab, setActiveTab] = useState<TabValue>('app-home')

  const tabOptions: Array<{ value: TabValue; label: string }> = useMemo(
    () => [
      { value: 'app-home', label: t('page.clientConfig.tabs.appHome') },
      { value: 'app-other', label: t('page.clientConfig.tabs.appOther') },
      { value: 'pc-home', label: t('page.clientConfig.tabs.pcHome') },
      { value: 'pc-other', label: t('page.clientConfig.tabs.pcOther') },
    ],
    [t]
  )

  const header = useMemo(
    () => (
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabValue)}>
        <TabsList className='h-9 rounded-sm bg-muted p-1'>
          {tabOptions.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    ),
    [activeTab, tabOptions]
  )

  return (
    <TableLayout title={header}>
      <div className='flex-1 flex flex-col overflow-hidden'>
        {activeTab === 'app-home' && <AppHomeConfig />}
        {activeTab === 'app-other' && <AppOtherConfig />}
        {activeTab === 'pc-home' && <PcHomeConfig />}
        {activeTab === 'pc-other' && <PcOtherConfig />}
      </div>
    </TableLayout>
  )
}
