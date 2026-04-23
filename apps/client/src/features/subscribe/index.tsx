import { useNavigate, useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import PurpleButton from '@/components/common/purple-button'
import DiscoverList from './components/discover-list'
import SubscribedList from './components/subscribed-list'
import TopRightBgSubscribe from './components/top-right-bg'

export default function Subscribe() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const search = useSearch({ strict: false }) as { tabType?: unknown }
  const activeTab =
    search.tabType === 'subscribed' ? 'subscribed' : 'discover'

  return (
    <div className='relative flex h-full flex-1 flex-col pt-6 pb-6 overflow-hidden'>
      <TopRightBgSubscribe />

      <div className='relative mx-[110px] flex min-h-0 flex-1 flex-col gap-4'>
        <header className='mt-4'>
          <h1 className='text-[20px] leading-7 font-[600]'>
            {t('subscribe.title')}
          </h1>
          <p className='text-text-regular mt-1 text-[14px] leading-5'>
            {t('subscribe.description')}
          </p>
        </header>

        <div className='flex min-h-0 flex-1 flex-col gap-[26px]'>
          <div className='flex items-center gap-2'>
            <PurpleButton
              isActive={activeTab === 'discover'}
              onClick={() => {
                void navigate({
                  to: '/subscribe',
                  search: (prev) => ({
                    ...prev,
                    tabType: 'discover',
                  }),
                })
              }}
            >
              {t('subscribe.discover')}
            </PurpleButton>

            <PurpleButton
              isActive={activeTab === 'subscribed'}
              onClick={() => {
                void navigate({
                  to: '/subscribe',
                  search: (prev) => ({
                    ...prev,
                    tabType: 'subscribed',
                  }),
                })
              }}
            >
              {t('subscribe.subscribed')}
            </PurpleButton>
          </div>

          {activeTab === 'discover' ? <DiscoverList /> : <SubscribedList />}
        </div>
      </div>
    </div>
  )
}
