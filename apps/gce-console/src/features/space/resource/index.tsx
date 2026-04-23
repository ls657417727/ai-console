import { useNavigate, useSearch } from '@tanstack/react-router'
import { useAuth } from '@/context/auth-provider'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'

import { useTranslation } from 'react-i18next'
import { Tabs, TabsList, TabsTrigger } from '@gce/ui'
import Plugin from './plugin'
import Database from './database'
import Prompt from './prompt'
import Knowledge from './knowledge'
import { TableLayout } from '@/components/table/table-layout'

type TabKey = 'plugin' | 'knowledge' | 'database' | 'prompt'

export default function Resource() {
  const { activeSpace } = useAuth()
  const { t } = useTranslation('space')
  const navigate = useNavigate()

  const searchParamsFromUrl = useSearch({ from: '/_authenticated/space/resource/' })
  const tabsType = (searchParamsFromUrl.type as TabKey) || 'plugin'
  const tabsConfig: { value: TabKey; label: string }[] = [
    { value: 'plugin', label: t('resourceTabs.plugin') },
    { value: 'knowledge', label: t('resourceTabs.knowledge') },
    { value: 'database', label: t('resourceTabs.database') },
    { value: 'prompt', label: t('resourceTabs.prompt') },
  ]

  const handleTabChange = (value: string) => {
    navigate({
      to: '/space/resource',
      search: (prev) => ({ ...prev, type: value as TabKey }),
    })
  }

  if (!activeSpace) return <SelectSpacePlaceholder />

  return (
    <TableLayout>
      <div className="flex items-center justify-between pb-4">
        <Tabs value={tabsType} onValueChange={handleTabChange}>
          <TabsList>
            {tabsConfig.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <div className="flex-1 min-h-0 overflow-hidden">
        {tabsType === 'plugin' && <Plugin />}
        {tabsType === 'knowledge' && <Knowledge />}
        {tabsType === 'database' && <Database />}
        {tabsType === 'prompt' && <Prompt />}
      </div>
    </TableLayout>
  )
}
