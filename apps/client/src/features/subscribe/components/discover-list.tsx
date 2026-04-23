import { useTable } from '@/hooks/use-table'
import AutoPagination from '@/components/pagination/auto-pagination'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import { portalScheduledTaskCenterSubscribePost } from '@/servers'
import { useTranslation } from 'react-i18next'
import { fetchSubscribePage } from '../utils'
import DiscoveryCard from './discovery-card'
import SubscribeSearch from './subscribe-search'
import EmptyComp from '@/components/common/empty-comp'

export default function DiscoverList() {
  const { ownSpace } = useAuth()
  const { message } = useToast()
  const { t } = useTranslation()
  const { data, pagination, page, pageSize, search, searchParams, reload } = useTable({
    apiParams: {
      current: 1,
      size: 5,
      keyword: '',
      tab: 'discover',
      space_id: ownSpace?.id ?? 0,
    },
    apiFn: fetchSubscribePage,
  })

  const handleSubscribe = async (item: { id?: number }) => {
    if (!ownSpace?.id || !item.id) return

    const { error } = await portalScheduledTaskCenterSubscribePost({
      spaceId: ownSpace.id,
      taskId: item.id,
    })
    if (error) return

    message({
      variant: 'success',
      description: t('subscribe.subscribeSuccess'),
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
        {data.length > 0 && (<section className='grid gap-4 gap-y-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5'>
          {data.map((item) => (
            <DiscoveryCard key={item.id} item={item} onSubscribe={handleSubscribe} />
          ))}

        </section>)}

        {data.length === 0 && (
          <EmptyComp></EmptyComp>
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
