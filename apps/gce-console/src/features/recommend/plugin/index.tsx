import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { useTranslation } from 'react-i18next'
import TagTab from '@/components/common/tag-tab'
import EmptyComp from '@/components/common/empty-comp'
import { TableLayout } from '@/components/table/table-layout'
import { useDict } from '@/hooks/use-dict'
import { useInfiniteScroll } from '@/hooks/use-infinite-scroll'
import {
  assistantModelToolsSquarePageGet,
  type AssistantModelToolsSquarePageGetParams,
  type ModelToolsSquareResponse,
} from '@/servers'
import PluginSquareCard from './card'
import { Plus } from 'lucide-react'
import { Button, ScrollArea } from '@gce/ui'
import { useToast } from '@/hooks/use-toast'
import { useNavigate } from '@tanstack/react-router'
import { cachePluginDetail } from '@/features/space/resource/plugin/utils'
import Loading from "@/components/common/loading";

const INTEGRATION_TYPES = [
  { value: '1', label: 'API' },
  { value: '2', label: 'MCP' },
]

export default function RecommendPlugin() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const sourceOptions = [
    { value: '1', label: t('recommendPlugin.filters.source.official') },
    { value: '0', label: t('recommendPlugin.filters.source.thirdParty') },
  ]
  const authOptions = [
    { value: '1', label: t('recommendPlugin.filters.auth.required') },
    { value: '0', label: t('recommendPlugin.filters.auth.none') },
  ]
  const payOptions = [
    { value: '1', label: t('recommendPlugin.filters.pay.paid') },
    { value: '0', label: t('recommendPlugin.filters.pay.free') },
  ]
  const { data: tagOptions, dataMap: tagMap } = useDict('model_tools_tag')

  const searchOptions: TableFormSearchConfig<AssistantModelToolsSquarePageGetParams> = {
    searchFields: [
      { label: t('recommendPlugin.search.name'), key: 'name', type: 'input' },
      { label: t('recommendPlugin.search.sourceType'), key: 'system', type: 'select', options: sourceOptions },
      { label: t('recommendPlugin.search.authConfig'), key: 'auth_status', type: 'select', options: authOptions },
      { label: t('recommendPlugin.search.payType'), key: 'pay_status', type: 'select', options: payOptions },
      { label: t('recommendPlugin.search.integrationType'), key: 'type', type: 'select', options: INTEGRATION_TYPES },
    ],
  }

  const resetParams = () => ({
    name: undefined,
    system: undefined,
    auth_status: undefined,
    pay_status: undefined,
    type: undefined,
    tag_id: undefined,
  })

  const {
    data: pluginData,
    loading,
    search,
    searchParams,
    setSearchParams,
    reset,
    loadMoreSentinelRef,
  } = useInfiniteScroll({
    pageSize: 9,
    apiParams: resetParams(),
    apiFn: assistantModelToolsSquarePageGet,
    getItemKey: (item) => String((item as any).id ?? 'none'),
  })

  const handleDetail = (item: ModelToolsSquareResponse) => {
    if (!item.id) {
      toast.error(t('plugin.missingPluginId'))
      return
    }
    cachePluginDetail(item)
    navigate({
      to: '/recommend/plugin/view',
      search: { id: String(item.id) },
    })
  }

  const showInitialLoading = loading && pluginData.length === 0

  return (
    <TableLayout
      loading={loading}
      tableSearchRender={
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-[20px] leading-[20px] ">
              {t('recommendPlugin.hero.title')}
            </h1>
            <p className="text-[13px] leading-[13px] text-[#4B618F]">
              {t('recommendPlugin.hero.subtitle')}
            </p>
          </div>
          <div className='flex items-center justify-between'>
            <Button
              onClick={() => navigate({ to: '/space/resource/plugin', search: { actionType: 'create' } })}
            >
              <Plus></Plus>
              {t('plugin.create')}
            </Button>
            <SearchForm
              options={searchOptions}
              onChange={setSearchParams}
              onSearch={search}
              onReset={reset}
            />
          </div>
          <TagTab
            options={tagOptions}
            value={searchParams?.tag_id}
            onChange={(val) => {
              search({
                ...(searchParams || {}),
                tag_id: val
              })
            }}
          />
        </div>
      }
    >
      <ScrollArea type='always' className="min-h-0 flex-1 box-border pl-1 pr-4 mb-4">
        {pluginData.length ? (
          <div className="flex flex-col gap-4 pb-6">
            <div className="grid gap-[16px] grid-cols-[repeat(auto-fill,minmax(380px,1fr))]">
              {pluginData.map((item) => (
                <PluginSquareCard key={item.id} data={item as any} tagMap={tagMap} onDetail={() => handleDetail(item)} />
              ))}
            </div>
            <div ref={loadMoreSentinelRef} className='h-1 w-full' />
          </div>
        ) : (
          <div className="h-full w-full flex items-center justify-center">
            {showInitialLoading ? <Loading loading></Loading> : (
              <EmptyComp loading={false} />
            )}
          </div>
        )}
      </ScrollArea>
    </TableLayout>
  )
}
