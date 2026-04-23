import { Plus } from 'lucide-react'
import { useMemo } from 'react'
import { Button } from '@gce/ui'
import { useNavigate } from '@tanstack/react-router'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { useTable } from '@/hooks/use-table'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/auth-provider'
import { useDict } from '@/hooks/use-dict'
import AutoPagination from '@/components/pagination/auto-pagination'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { useTranslation } from 'react-i18next'
import PluginCard from './card'
import {
  assistantModelToolsDeletePost,
  assistantModelToolsPageGet,
  assistantModelToolsPublishPost,
  type AssistantModelToolsPageGetParams,
  type ModelToolsTypeResponse,
} from '@/servers'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import { cachePluginDetail } from './utils'
import TagTab from '@/components/common/tag-tab'

export default function Plugin() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const { activeSpace } = useAuth()
  const { t } = useTranslation('space')
  // 字典数据
  const { data: statusOptions, dataMap: statusMap } = useDict('model_tools_status')
  const { data: tagOptions, dataMap: tagMap } = useDict('model_tools_tag')
  if (!activeSpace) return <SelectSpacePlaceholder />

  const integrationTypes = useMemo(
    () => [
      { value: '1', label: t('plugin.integration.api') },
      { value: '2', label: t('plugin.integration.mcp') },
    ],
    [t]
  )
  const resetParams = () => ({
    space_id: activeSpace.id as number,
    name: undefined,
    type: undefined,
    status: undefined,
    tag_id: undefined,
  })
  const {
    pagination,
    data: pluginData,
    loading,
    search,
    searchParams,
    setSearchParams,
    reset,
    reload,
  } = useTable({
    pageSize: 9,
    apiParams: resetParams(),
    apiFn: assistantModelToolsPageGet,
    // 只有在 spaceId 存在且处于插件页时才初始化
    unInitData: !activeSpace?.id,
  })

  if (!activeSpace) return <SelectSpacePlaceholder />

  const handleAction = async (
    action: 'delete' | 'publish',
    record: ModelToolsTypeResponse
  ) => {
    if (!record.id || !activeSpace?.id) return toast.error(t('missingRequiredParams'))

    const execute = async () => {
      const res = action === 'delete'
        ? await assistantModelToolsDeletePost({ id: Number(record.id), space_id: activeSpace.id as number })
        : await assistantModelToolsPublishPost({ id: Number(record.id), published: true, space_id: activeSpace.id as number })

      if (!res.error) {
        toast.success(action === 'delete' ? t('deleteSuccess') : t('plugin.publishSuccess'))
        reload()
      }
    }

    if (action === 'delete') {
      confirm({
        desc: t('plugin.deleteConfirmDesc'),
        onOk: execute,
      })
    } else if (action === 'publish') {
      confirm({
        desc: t('plugin.publishConfirm', { name: record.name ? `「${record.name}」` : '' }),
        onOk: execute,
      })
    }
  }

  const searchOptions: TableFormSearchConfig<any> = {
    searchFields: [
      { label: t('plugin.search.name'), key: 'name', type: 'input' },
      { label: t('plugin.search.integration'), key: 'type', type: 'select', options: integrationTypes },
      {
        label: t('plugin.search.status'),
        key: 'status',
        type: 'select',
        options: statusOptions,
      },
    ],
  }

  if (!activeSpace) return <SelectSpacePlaceholder />

  const handleEdit = (item: ModelToolsTypeResponse) => {
    if (!item.id) {
      toast.error(t('plugin.missingPluginId'))
      return
    }
    cachePluginDetail(item)
    navigate({
      to: '/space/resource/plugin',
      search: { actionType: 'edit', id: String(item.id) },
    })
  }

  return (
    <div className='flex flex-col relative'>
      <div className='flex flex-col gap-4 pb-2'>
        <div className='flex items-center justify-between'>
          <Button onClick={() => navigate({ to: '/space/resource/plugin', search: { actionType: 'create' } })}>
            <Plus size={14} className="mr-1" />
            {t('plugin.create')}
          </Button>
          <SearchForm
            options={searchOptions}
            onChange={(values) => setSearchParams(values as AssistantModelToolsPageGetParams)}
            onSearch={(values) => search(values as AssistantModelToolsPageGetParams)}
            onReset={reset}
          />
        </div>
        <TagTab
          options={tagOptions}
          value={searchParams?.tag_id}
          onChange={(val) => {
            // 触发搜索，保留其他参数，更新 tag_id
            search({
              ...(pagination as any).params,
              tag_id: val
            })
          }}
        />
      </div>
      <div className="flex-1 overflow-hidden flex flex-col gap-4 py-4 px-1 relative">
        <Loading loading={loading} />
        {
          pluginData.length ?
            <div className="grid gap-[16px] grid-cols-[repeat(auto-fill,minmax(380px,1fr))]">
              {
                pluginData.map(item => (
                  <PluginCard
                    statusMap={statusMap}
                    tagMap={tagMap}
                    key={item.id}
                    data={item}
                    onEdit={() => handleEdit(item)}
                    onDelete={() => handleAction('delete', item)}
                    onPublish={() => handleAction('publish', item)}
                  />
                ))
              }
            </div> :
            <div className='h-full w-full flex items-center justify-center'>
              <EmptyComp loading={loading} />
            </div>
        }
      </div>
      <AutoPagination
        className="justify-end"
        showJumpInput={false}
        page={pagination.current}
        {...pagination}
      />
    </div>
  )
}
