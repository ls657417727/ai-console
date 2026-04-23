import { type ElementRef, useEffect, useRef, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import { Button, Spinner, Tabs, TabsList, TabsTrigger } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import SvgIcon from '@/components/common/svg-icon'
import { AppNumType, AppType } from '@/features/space/build/flow/app'
import AppAvator from '@/features/space/build/flow/cardComponent/avatar'
import CreateApp from '../../create-app'
import { type AssistantTagItem, useAssistantStore } from '../assistant-store'

export type AssistantHeaderProps = {
  onBack: () => void
  onSave: () => void
  onTabChange: (tab: 'edit' | 'api' | 'analysis') => void
  saving?: boolean
  initialTab?: 'edit' | 'api' | 'analysis'
}

type CreateAppHandle = ElementRef<typeof CreateApp>

export default function Header({
  onBack,
  onSave,
  onTabChange,
  saving = false,
  initialTab = 'edit',
}: AssistantHeaderProps) {
  const { t } = useTranslation('flow')
  const { assistantState, dispatchAssistant } = useAssistantStore()
  const search = useSearch({ strict: false })

  const updateAppModalRef = useRef<CreateAppHandle | null>(null)
  const [tabType, setTabType] = useState<'edit' | 'api' | 'analysis'>(() => {
    const tab = (search as { tab?: string }).tab
    if (tab === 'platform-publish') return 'api'
    if (tab === 'analysis') return 'analysis'
    return initialTab
  })
  const needSaveRef = useRef(false)

  useEffect(() => {
    if (!needSaveRef.current) return
    needSaveRef.current = false
    onSave()
  }, [assistantState, onSave])

  const handleEditSave = (payload: {
    name?: string
    description?: string
    logo?: string
    tags?: AssistantTagItem[]
  }) => {
    dispatchAssistant('base', {
      name: payload.name ?? assistantState.name,
      description: payload.description ?? assistantState.description,
      logo: payload.logo ?? assistantState.logo,
      tags: payload.tags ?? assistantState.tags,
    })
    needSaveRef.current = true
  }

  return (
    <header className='border-border bg-background-main-content text-foreground relative flex items-center justify-between border-b px-8 py-4'>
      <div className='flex items-center'>
        <SvgIcon
          className='cursor-pointer transition-transform hover:scale-110 active:scale-95'
          onClick={onBack}
          name='left'
          width={32}
          height={32}
        ></SvgIcon>
        <div className='ml-6 flex items-center'>
          <AppAvator
            id={assistantState.name}
            url={assistantState.logo}
            flowType={AppNumType.ASSISTANT}
            className='h-[36px] w-[36px]'
          />
          <div className='pl-3'>
            <div className='flex items-center gap-3'>
              <span className='max-w-48 truncate text-[20px] font-medium'>
                {assistantState.name}
              </span>
              {/* <Button
                size='icon'
                variant='ghost'
                className='size-6'
                onClick={() => {
                  updateAppModalRef.current?.edit(AppType.ASSISTANT, {
                  id: String(assistantState.id),
                  name: assistantState.name,
                  description: assistantState.description,
                  logo: assistantState.logo,
                })
              }}
              >
                <PencilLineIcon className='size-4 text-gray-500' />
              </Button> */}
              <SvgIcon
                className='cursor-pointer text-[#165DFF] transition-transform hover:scale-110 active:scale-95'
                color='#165DFF'
                onClick={() => {
                  updateAppModalRef.current?.edit(AppType.ASSISTANT, {
                    id: String(assistantState.id),
                    name: assistantState.name,
                    description: assistantState.description,
                    logo: assistantState.logo,
                    tags: assistantState.tags,
                  })
                }}
                name='edit'
                width={24}
                height={24}
              ></SvgIcon>
            </div>
            {assistantState.tags.length > 0 && (
              <div className='text-muted-foreground mt-0.5 flex flex-wrap gap-2 text-xs'>
                {assistantState.tags.map((tag) => (
                  <span key={tag.id} className='bg-muted rounded px-2 py-0.5'>
                    {tag.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Tabs
        value={tabType}
        onValueChange={(value) => {
          const nextValue = value as 'edit' | 'api' | 'analysis'
          setTabType(nextValue)
          onTabChange(nextValue)
        }}
        className='absolute left-1/2 min-w-0 -translate-x-1/2'
      >
        <TabsList className='border-border bg-layout h-auto rounded-[21px] border p-[4px] shadow-sm'>
          <TabsTrigger
            value='edit'
            className='text-text-regular data-[state=active]:bg-background-main-content data-[state=active]:text-primary h-[28px] rounded-[40px] px-[16px] text-[14px] leading-none data-[state=active]:font-semibold data-[state=active]:shadow-sm'
          >
            {t('assistantOrchestration')}
          </TabsTrigger>
          <TabsTrigger
            value='api'
            className='text-text-regular data-[state=active]:bg-background-main-content data-[state=active]:text-primary h-[28px] rounded-[40px] px-[16px] text-[14px] leading-none data-[state=active]:font-semibold data-[state=active]:shadow-sm'
          >
            {t('externalRelease')}
          </TabsTrigger>
          <TabsTrigger
            value='analysis'
            className='text-text-regular data-[state=active]:bg-background-main-content data-[state=active]:text-primary h-[28px] rounded-[40px] px-[16px] text-[14px] leading-none data-[state=active]:font-semibold data-[state=active]:shadow-sm'
          >
            {t('analysisStatistics')}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <div className='relative z-10 flex items-center gap-3'>
        <Button
          variant='outline'
          className='border-border bg-layout text-foreground hover:bg-muted transition-all hover:opacity-90 active:scale-95'
          type='button'
          onClick={onSave}
          disabled={saving}
        >
          {saving && <Spinner className='mr-2 h-4 w-4' />}
          {t('save')}
        </Button>
      </div>

      <CreateApp ref={updateAppModalRef} onSave={handleEditSave} />
    </header>
  )
}
