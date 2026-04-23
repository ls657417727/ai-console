import { useTable } from '@/hooks/use-table'
import AutoPagination from '@/components/pagination/auto-pagination'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import { portalScheduledTaskCenterUnsubscribePost } from '@/servers'
import { fetchSubscribePage } from '../utils'
import SubscribedCard from './subscribed-card'
import SubscribeSearch from './subscribe-search'
import EmptyComp from '@/components/common/empty-comp'
import { useTranslation } from 'react-i18next'

export default function SubscribedList() {
  const { ownSpace } = useAuth()
  const { t } = useTranslation()
  const { message } = useToast()
  const { data, pagination, page, pageSize, search, searchParams, reload } = useTable({
    apiParams: {
      current: 1,
      size: 4,
      keyword: '',
      tab: 'subscribed',
      space_id: ownSpace?.id ?? 0,
    },
    apiFn: fetchSubscribePage,
  })

  const handleUnsubscribe = async (item: { id?: number }) => {
    if (!ownSpace?.id || !item.id) return

    const { error } = await portalScheduledTaskCenterUnsubscribePost({
      spaceId: ownSpace.id,
      taskId: item.id,
    })
    if (error) return

    message({
      variant: 'success',
      description: t('subscribe.unsubscribeSuccess'),
    })
    await reload()
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-6'>
      <SubscribeSearch
        keyword={String(searchParams?.keyword ?? '')}
        onSearch={(keyword) => {
          search({ keyword })
        }}
      />

      <div className='flex-1 overflow-y-auto pr-1'>
        {data.length > 0 && (<section className='grid md:grid-cols-1 4xl:grid-cols-2 gap-6'>
          {data.map((item) => (
            <SubscribedCard key={item.id} item={item} onUnsubscribe={handleUnsubscribe} />
          ))}
        </section>)}

        {data.length === 0 && (
          <EmptyComp title={t('subscribe.noData')}></EmptyComp>
        )}
      </div>

      <AutoPagination
        className='justify-end pt-1'
        page={page}
        pageSize={pageSize}
        total={pagination.total}
        onChange={pagination.onChange}
        showJumpInput={false}
        showPageSize={false}
      />
    </div>
  )
}
