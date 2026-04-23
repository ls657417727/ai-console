import { Tabs, TabsList, TabsTrigger } from '@gce/ui'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { TableLayout } from '@/components/table/table-layout'
import FineTuneModelList from './components/fine-tune-model-list'
import UploadModelList from './components/upload-model-list'

const getRealTabType = (type: string): 'fine-tune' | 'upload' => {
  const list = ['fine-tune', 'upload']
  return list.includes(type) ? (type as 'fine-tune' | 'upload') : 'fine-tune'
}

export default function MyModelPage() {
  const { t } = useTranslation()
  const { activeSpace } = useAuth()
  const { tabType, name } = useSearch({
    from: '/_authenticated/space/my-model/',
  })
  const navigate = useNavigate()
  const activeTab = getRealTabType(tabType || 'fine-tune')
  const spaceId = activeSpace?.id ?? ''

  const handleTabChange = (value: string) => {
    navigate({
      to: '/space/my-model',
      replace: true,
      search: {
        tabType: value,
        // name,
      },
    })
  }

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }

  return (
    <TableLayout
      title={
        <div className='flex flex-1 items-center gap-6'>
          <div className=''>{t('page.myModel.title')}</div>
          <Tabs
            value={activeTab}
            onValueChange={(value) => {
              handleTabChange(value)
            }}
          >
            <TabsList>
              <TabsTrigger value='fine-tune'>
                {t('page.myModel.tabs.fineTune')}
              </TabsTrigger>
              <TabsTrigger value='upload'>
                {t('page.myModel.tabs.upload')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      }
    >
      <div className='h-full flex-1'>
        {activeTab === 'fine-tune' ? (
          <FineTuneModelList
            key={`fine-tune-${spaceId}-${name || ''}`}
            spaceId={spaceId}
            initialName={name}
          />
        ) : (
          <UploadModelList
            key={`upload-${spaceId}-${name || ''}`}
            spaceId={spaceId}
            initialName={name}
          />
        )}
      </div>
    </TableLayout>
  )
}
