import { useMemo, useState } from 'react'

import { TableLayout } from '@/components/table/table-layout'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@gce/ui'
import { useTranslation } from 'react-i18next'

import { DefaultIconTab } from './tabs/default-icon-tab'
import { SceneTagTab } from './tabs/scene-tag-tab'

const TAB_VALUES = {
  SCENE_TAG: 'scene-tag',
  DEFAULT_ICON: 'default-icon',
}

export default function AgentVendor() {
  const [activeTab, setActiveTab] = useState<string>(TAB_VALUES.SCENE_TAG)
  const { t } = useTranslation()

  const header = useMemo(
    () => (
      <div className='flex items-center justify-between'>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className='bg-muted h-9 rounded-sm p-1'>
            <TabsTrigger value={TAB_VALUES.SCENE_TAG}>
              {t('page.agentVendor.tabs.sceneTag')}
            </TabsTrigger>
            <TabsTrigger value={TAB_VALUES.DEFAULT_ICON}>
              {t('page.agentVendor.tabs.defaultIcon')}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    ),
    [activeTab, t]
  )

  return (
    <TableLayout  title={header}>
      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className='flex-1 flex flex-col overflow-hidden'
      >
        <TabsContent value={TAB_VALUES.SCENE_TAG} className='flex-1 m-0 overflow-hidden'>
          <SceneTagTab />
        </TabsContent>
        <TabsContent value={TAB_VALUES.DEFAULT_ICON} className='flex-1 m-0'>
          <DefaultIconTab />
        </TabsContent>
      </Tabs>
    </TableLayout>
  )
}
