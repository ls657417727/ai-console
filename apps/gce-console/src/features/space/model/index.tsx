import { useDict } from '@/hooks/use-dict'
import { useTranslation } from 'react-i18next'
import { TableLayout } from '@/components/table/table-layout'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { Button, ScrollArea, Tabs, TabsList, TabsTrigger } from '@gce/ui'
import { Plus, RefreshCw } from 'lucide-react'
import { useNavigate } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import ModelCard from './components/card'
import ModelFilter from './components/model-filter'
import { useTable } from '@/hooks/use-table'
import type { LLMModelPageReq } from '@/servers'
import { modelVendorListGet, llmGetLlmPagePost } from '@/servers/api/atai-agent-platform/v1/v1'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import AutoPagination from '@/components/pagination/auto-pagination'

type ModelSearchFormValues = Pick<LLMModelPageReq, 'name'> & {
  contextLengthRange?: string
}

export default function ModelPage() {
  const navigate = useNavigate()
  const { t } = useTranslation('space')
  const [activeTab, setActiveTab] = useState('official')
  const [tabSwitching, setTabSwitching] = useState(false)
  const [selectedVendors, setSelectedVendors] = useState<number[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [vendorOptions, setVendorOptions] = useState<Array<{ value: number; label: string; icon?: string }>>([])
  const [isResetting, setIsResetting] = useState(false)

  // 字典数据
  const { data: categoryOptions, dataMap: categoryMap } = useDict('model_type')

  const contextLengthOptions = useMemo(() => [
    { label: '0-32k', value: '0-32k' },
    { label: '32k-64k', value: '32k-64k' },
    { label: '64k-128k', value: '64k-128k' },
    { label: '128k-256k', value: '128k-256k' },
    { label: t('model.contextLengthAbove', { value: '256k' }), value: '256k+' },
  ], [t])

  const parseContextLengthRange = (range: string) => {
    if (!range || range === '') {
      return { maxLengthStart: undefined, maxLengthEnd: undefined }
    }
    // 如果是 256k+ 这种格式（没有 -），表示大于等于
    if (!range.includes('-')) {
      const cleanStart = range.replace('+', '')
      return { maxLengthStart: cleanStart, maxLengthEnd: undefined }
    }
    const [start, end] = range.split('-')
    const isMax = end === '+' || end?.includes('+')
    return { maxLengthStart: start, maxLengthEnd: isMax ? undefined : end }
  }

  const searchOptions: TableFormSearchConfig<ModelSearchFormValues> = useMemo(
    () => ({
      searchFields: [
        { label: t('model.name'), key: 'name', type: 'input' },
        {
          label: t('model.contextLength'),
          key: 'contextLengthRange',
          type: 'select',
          options: contextLengthOptions,
        },
      ],
    }),
    [contextLengthOptions, t]
  )

  // 切换厂商选中状态
  const toggleVendor = (vendorValue: number) => {
    setSelectedVendors(prev =>
      prev.includes(vendorValue)
        ? prev.filter(v => v !== vendorValue)
        : [...prev, vendorValue]
    )
  }

  // 移除单个厂商
  const removeVendor = (e: React.MouseEvent, vendorValue: number) => {
    e.stopPropagation()
    setSelectedVendors(prev => prev.filter(v => v !== vendorValue))
  }

  // 切换分类选中状态
  const toggleCategory = (categoryValue: string) => {
    setSelectedCategories(prev =>
      prev.includes(categoryValue)
        ? prev.filter(c => c !== categoryValue)
        : [...prev, categoryValue]
    )
  }

  // 移除单个分类
  const removeCategory = (e: React.MouseEvent, categoryValue: string) => {
    e.stopPropagation()
    setSelectedCategories(prev => prev.filter(c => c !== categoryValue))
  }

  const resetParams = (source: number = 1): LLMModelPageReq => ({
    name: undefined,
    maxLengthStart: undefined,
    maxLengthEnd: undefined,
    source,
    vendorId: undefined,
  } as unknown as LLMModelPageReq)

  const {
    data: modelList,
    loading,
    search,
    pagination,
    loaded,
  } = useTable({
    pageSize: 12,
    apiParams: resetParams(1),
    apiFn: llmGetLlmPagePost,
  })

  const searchRef = useRef(search)
  searchRef.current = search

  useEffect(() => {
    let active = true
    const loadVendors = async () => {
      const { data } = await modelVendorListGet({ status: 1 })
      if (!active) return
      if (data) {
        setVendorOptions(data.map((vendor) => ({
          value: vendor.id,
          label: vendor.name,
          icon: vendor.icon,
        })))
      }
    }
    loadVendors()
    return () => {
      active = false
    }
  }, [])

  const modelItems = Array.isArray(modelList) ? modelList : []

  useEffect(() => {
    const source = activeTab === 'official' ? 1 : 2
    searchRef.current({
      ...resetParams(source),
      vendorId: selectedVendors,
      modelType: selectedCategories,
    } as LLMModelPageReq)
  }, [selectedVendors, selectedCategories, activeTab])

  const vendorIconMap = useMemo(() => {
    const map = new Map<number, string>()
    vendorOptions.forEach((option) => {
      if (option.icon) map.set(option.value, option.icon)
    })
    return map
  }, [vendorOptions])

  // 获取厂商图标ID
  const getVendorIconId = (vendorId?: number) => {
    if (!vendorId) return undefined
    return vendorIconMap.get(vendorId)
  }

  const getModelContextLength = (item: (typeof modelItems)[number]) => {
    const topLevelMaxLength = (item as Record<string, unknown>).maxLength
    if (typeof topLevelMaxLength === 'string') {
      return topLevelMaxLength
    }
    const configMaxLength = item.config?.maxLength
    return typeof configMaxLength === 'string' ? configMaxLength : undefined
  }

  // 处理表单搜索（点击搜索按钮或 Enter）
  const handleSearch = (values: ModelSearchFormValues) => {
    console.log('values', values)
    const source = activeTab === 'official' ? 1 : 2
    // 空字符串转为 undefined，确保后端能正确过滤
    const name = values.name === '' ? undefined : values.name
    const lengthParams = parseContextLengthRange(values.contextLengthRange ?? '')
    searchRef.current({
      name,
      ...lengthParams,
      source,
      vendorId: selectedVendors,
      modelType: selectedCategories,
    } as LLMModelPageReq)
  }

  const handleReset = () => {
    setSelectedVendors([])
    setSelectedCategories([])
    const source = activeTab === 'official' ? 1 : 2
    searchRef.current(resetParams(source))
  }

  // 处理 tab 切换
  const handleTabChange = (tab: string) => {
    if (tab === activeTab) return
    const source = tab === 'official' ? 1 : 2
    setTabSwitching(true)
    setActiveTab(tab)
    // 清空筛选条件
    setSelectedVendors([])
    setSelectedCategories([])

    // 重新加载数据
    setTimeout(() => {
      search(resetParams(source))
      setTabSwitching(false)
    }, 300)
  }

  return (
    <TableLayout
      tableSearchRender={
        <div className='flex items-center justify-between'>
          <Tabs
            value={activeTab}
            onValueChange={handleTabChange}
          >
            <TabsList>
              <TabsTrigger
                value='official'
              >
                {t('model.official')}
              </TabsTrigger>
              <TabsTrigger
                value='personal'
              >
                {t('model.personal')}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      }
    >
      <ScrollArea type='always' className="min-h-0 flex-1 box-border pl-1 pr-4 mb-4 flex flex-col ">
        <Loading loading={loading || tabSwitching} />
        {/* 官方模型显示厂商和分类筛选，个人模型不显示 */}
        {activeTab === 'official' && !tabSwitching && (
          <div className='flex items-end justify-between bg-primary/10 p-4 rounded-[8px] border border-primary/30'>
            <div className='flex flex-col gap-4'>
              <ModelFilter
                title={t('model.vendor')}
                options={vendorOptions}
                selectedValues={selectedVendors}
                onToggle={toggleVendor as (value: unknown) => void}
                onRemove={removeVendor as (e: React.MouseEvent, value: unknown) => void}
              />
              <ModelFilter
                title={t('model.category')}
                options={categoryOptions}
                selectedValues={selectedCategories}
                onToggle={toggleCategory as (value: unknown) => void}
                onRemove={removeCategory as (e: React.MouseEvent, value: unknown) => void}
              />
            </div>

            <Button
              variant='outline'
              size='sm'
              onClick={() => {
                setIsResetting(true)
                setSelectedVendors([])
                setSelectedCategories([])
              }}
              className='px-3! bg-transparent'
              disabled={isResetting}
            >
              <RefreshCw
                className={isResetting ? 'animate-[spin_0.75s_linear]' : ''}
                size={14}
                onAnimationEnd={() => setIsResetting(false)}
              />
            </Button>
          </div>
        )}
        {/* 搜索表单 */}
        <div className='flex items-center justify-between'>
          <Button className='gap-2' onClick={() => navigate({ to: '/space/model/add', search: { source: activeTab === 'official' ? 1 : 2 } })}>
            <Plus className='h-4 w-4' />
            {t('model.add')}
          </Button>
          <SearchForm
            options={searchOptions}
            onSearch={handleSearch}
            onReset={handleReset}
          />
        </div>


        {/* 模型卡片列表 */}
        {modelItems.length > 0 ? (
          <>
            <div className='grid grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-4 pt-2 '>
              {modelItems.map((item) => {
                const modelTypes = Array.isArray(item.modelType)
                  ? item.modelType
                  : item.modelType
                    ? [item.modelType]
                    : []
                return (
                  <ModelCard
                    key={item.modelId}
                    name={item.modelName || ''}
                    description={item.description}
                    tags={modelTypes.map((type, index) => ({
                      label: categoryMap[type]?.label || type,
                      tone: index === 0 ? 'primary' as const : 'default' as const,
                    }))}
                    contextLength={getModelContextLength(item)}
                    updateTime={item.updateTime}
                    vendorIconId={getVendorIconId(item.vendorId)}
                    vendorName={item.vendorName}
                    onActionClick={() => navigate({ to: `/space/model/detail/${item.modelId}` })}
                    onEditClick={() =>
                      navigate({
                        to: '/space/model/add',
                        search: {
                          source: activeTab === 'official' ? 1 : 2,
                          mode: 'edit',
                          modelId: item.modelId,
                          serverId: item.serviceId,
                        },
                      })
                    }
                  />
                )
              })}
            </div>
          </>
        ) : (
          !loading && !tabSwitching && (
            <div className='flex items-center justify-center py-12'>
              <EmptyComp
                title={activeTab === 'official' ? t('model.emptyOfficial') : t('model.emptyPersonal')}
                description={activeTab === 'official' ? 'NO OFFICIAL MODEL' : 'NO PERSONAL MODEL'}
              />
            </div>
          )
        )}
        {/* 分页组件 */}
        {loaded && modelItems.length > 0 && (
          <AutoPagination
            className='justify-end mt-4'
            showJumpInput={false}
            page={pagination.current}
            {...pagination}
          />
        )}
      </ScrollArea>
    </TableLayout>
  )
}
