import { useMemo, useState, lazy, Suspense, type ComponentType } from 'react'
import { useTranslation } from 'react-i18next'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@gce/ui'

import { TableLayout } from '@/components/table/table-layout'
import Loading from '@/components/common/loading'

// Lazy load tab components for code splitting
const VendorTab = lazy(() => import('./tabs/vendor-tab').then(mod => ({ default: mod.VendorTab as ComponentType })))
const BuiltinTab = lazy(() => import('./tabs/builtin-tab').then(mod => ({ default: mod.BuiltinTab as ComponentType })))
const KnowledgeTab = lazy(() => import('./tabs/knowledge-tab').then(mod => ({ default: mod.KnowledgeTab as ComponentType })))
const AssistantTab = lazy(() => import('./tabs/assistant-tab').then(mod => ({ default: mod.AssistantTab as ComponentType })))
const OtherTab = lazy(() => import('./tabs/other-tab').then(mod => ({ default: mod.OtherTab as ComponentType })))

const TAB_VALUES = {
  VENDOR: 'vendor',
  BUILTIN: 'builtin',
  KNOWLEDGE: 'knowledge',
  ASSISTANT: 'assistant',
  OTHER: 'other',
} as const

export default function ModelCustomConfig() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<string>(TAB_VALUES.VENDOR)

  const vendorTabHeader = useMemo(
    () => (
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-4'>
          <div className='text-[20px]'>{t('page.opManageCenter.modelVendor.title')}</div>
        </div>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value={TAB_VALUES.VENDOR}>{t('page.opManageCenter.modelVendor.tabs.vendor')}</TabsTrigger>
            <TabsTrigger value={TAB_VALUES.BUILTIN}>{t('page.opManageCenter.modelVendor.tabs.builtin')}</TabsTrigger>
            <TabsTrigger value={TAB_VALUES.KNOWLEDGE}>{t('page.opManageCenter.modelVendor.tabs.knowledge')}</TabsTrigger>
            <TabsTrigger value={TAB_VALUES.ASSISTANT}>{t('page.opManageCenter.modelVendor.tabs.assistant')}</TabsTrigger>
            <TabsTrigger value={TAB_VALUES.OTHER}>{t('page.opManageCenter.modelVendor.tabs.other')}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    ),
    [activeTab, t]
  )

  return (
    <TableLayout className='h-full max-h-full' title={vendorTabHeader}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className='flex-1 flex flex-col overflow-hidden'>
        <Suspense fallback={<Loading loading className='flex-1' />}>
          <TabsContent value={TAB_VALUES.VENDOR} className='flex-1 flex flex-col overflow-hidden m-0'>
            <VendorTab />
          </TabsContent>
          <TabsContent value={TAB_VALUES.BUILTIN} className='flex-1 flex flex-col overflow-hidden m-0'>
            <BuiltinTab />
          </TabsContent>
          <TabsContent value={TAB_VALUES.KNOWLEDGE} className='flex-1 m-0'>
            <KnowledgeTab />
          </TabsContent>
          <TabsContent value={TAB_VALUES.ASSISTANT} className='flex-1 m-0'>
            <AssistantTab />
          </TabsContent>
          <TabsContent value={TAB_VALUES.OTHER} className='flex-1 m-0'>
            <OtherTab />
          </TabsContent>
        </Suspense>
      </Tabs>
    </TableLayout>
  )
}
