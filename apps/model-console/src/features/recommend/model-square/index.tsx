import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  modelSquarePageGet,
  type DictDataPageVO,
  type ModelSquarePageGetParams,
  type SquareModelPageVO,
} from '@/servers'
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Button,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@gce/ui'
import dayjs from 'dayjs'
import { ChevronDown, FilterX, RefreshCcw, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import ModelCardIcon from '@/assets/recommend/model-square/model-card-icon.png'
import { cn } from '@/lib/utils'
import { useDict } from '@/hooks/use-dict'
import { useTable } from '@/hooks/use-table'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'

const CONTEXT_RANGE_OPTIONS = [
  { label: '0k - 32k', value: '0,32' },
  { label: '32k - 64k', value: '32,64' },
  { label: '64k - 128k', value: '64,128' },
  { label: '128k+', value: '128,' },
]

const DEFAULT_QUERY_PARAMS: ModelSquarePageGetParams = {
  companyIds: undefined,
  tagList: undefined,
  name: undefined,
  minContentSize: undefined,
  maxContentSize: undefined,
}

/**
 * 解析上下文区间选项值，转换为后端查询参数。
 * @param contextRange 形如 "32,64" 的区间值。
 * @returns 拆分后的最小/最大上下文长度。
 */
function parseContextRange(contextRange: string): {
  minContentSize?: string
  maxContentSize?: string
} {
  if (!contextRange) {
    return { minContentSize: undefined, maxContentSize: undefined }
  }
  const [min, max] = contextRange.split(',')
  return {
    minContentSize: min || undefined,
    maxContentSize: max || undefined,
  }
}

/**
 * 格式化模型更新时间文案。
 * @param updateTime 后端返回的更新时间字符串。
 * @returns 展示用日期，无法解析时返回短横线。
 */
function getUpdateText(updateTime?: string): string {
  if (!updateTime) return '-'
  const parsed = dayjs(updateTime)
  if (!parsed.isValid()) return '-'
  return parsed.format('YYYY-MM-DD')
}

/**
 * 生成卡片底部的上下文长度文案。
 * @param model 模型列表项。
 * @returns 上下文展示文本。
 */
function getContextText(model: SquareModelPageVO): string {
  const size = model.customConfig?.contextSize
  return size ? `${size}k` : '-'
}

/**
 * 生成卡片顶部标签列表，优先显示模型类型与标签字典文案。
 * @param model 模型列表项。
 * @param modelTypeMap 模型类型字典映射。
 * @param modelTagMap 模型标签字典映射。
 * @returns 最多两个标签文案。
 */
function getModelTagTexts(
  model: SquareModelPageVO,
  modelTypeMap: Record<string | number, DictDataPageVO>,
  modelTagMap: Record<string | number, DictDataPageVO>,
  defaultTagLabel: string
): string[] {
  const tags: string[] = []
  const modelTypeLabel = model.type ? modelTypeMap[model.type]?.label : ''
  if (modelTypeLabel) {
    tags.push(modelTypeLabel)
  }

  const tagLabels =
    model.tagList
      ?.map((item) => modelTagMap[item]?.label)
      .filter(Boolean)
      .slice(0, 1) || []
  tags.push(...tagLabels)

  if (!tags.length) {
    tags.push(defaultTagLabel)
  }
  return tags.slice(0, 2)
}

function isVisionModelLabel(label?: string) {
  if (!label) return false
  const normalized = label.toLowerCase()
  return (
    normalized.includes('视觉') ||
    normalized.includes('vision') ||
    normalized.includes('图像') ||
    normalized.includes('image') ||
    normalized.includes('多模态') ||
    normalized.includes('multimodal')
  )
}

/**
 * 模型广场页面，包含筛选、检索、列表展示与基础卡片操作。
 * @returns 模型广场页面节点。
 */
export default function ModelSquarePage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: companyOptions } = useDict('model_company')
  const { data: modelTypeOptions, dataMap: modelTypeMap } =
    useDict('model_type')
  const { data: modelTagOptions, dataMap: modelTagMap } = useDict('model_tag')

  const [keyword, setKeyword] = useState('')
  const [contextRange, setContextRange] = useState('')
  const [expanded, setExpanded] = useState(true)
  const [selectedCompanyIds, setSelectedCompanyIds] = useState<string[]>([])
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [activeCardId, setActiveCardId] = useState('')

  const {
    data: modelList = [],
    loading,
    search,
    reset,
  } = useTable({
    pageSize: 9,
    apiFn: modelSquarePageGet,
    apiParams: DEFAULT_QUERY_PARAMS,
  })

  const displayTagOptions = useMemo(() => {
    return modelTagOptions.length ? modelTagOptions : modelTypeOptions
  }, [modelTagOptions, modelTypeOptions])

  useEffect(() => {
    if (!modelList.length) {
      setActiveCardId('')
      return
    }
    const hasActive =
      activeCardId && modelList.some((item) => item.id === activeCardId)
    if (activeCardId && !hasActive) {
      setActiveCardId('')
    }
  }, [activeCardId, modelList])

  /**
   * 执行列表查询。
   */
  async function handleSearch() {
    const { minContentSize, maxContentSize } = parseContextRange(contextRange)
    search({
      ...DEFAULT_QUERY_PARAMS,
      companyIds: selectedCompanyIds.join(',') || undefined,
      tagList: selectedTagIds.join(',') || undefined,
      name: keyword.trim() || undefined,
      minContentSize,
      maxContentSize,
    })
  }

  /**
   * 重置所有筛选条件并回到默认列表。
   */
  function handleReset() {
    setKeyword('')
    setContextRange('')
    setSelectedCompanyIds([])
    setSelectedTagIds([])
    reset()
  }

  /**
   * 重置顶部筛选区（厂商/标签）并立即刷新列表。
   */
  function handleTopFilterReset() {
    void handleSearch()
  }

  function handleClearCompanyFilters() {
    setSelectedCompanyIds([])
    search({
      ...DEFAULT_QUERY_PARAMS,
      companyIds: undefined,
      tagList: selectedTagIds.join(',') || undefined,
      name: keyword.trim() || undefined,
      ...parseContextRange(contextRange),
    })
  }

  function handleClearTagFilters() {
    setSelectedTagIds([])
    search({
      ...DEFAULT_QUERY_PARAMS,
      companyIds: selectedCompanyIds.join(',') || undefined,
      tagList: undefined,
      name: keyword.trim() || undefined,
      ...parseContextRange(contextRange),
    })
  }

  /**
   * 切换厂商筛选项。
   * @param companyId 厂商字典值。
   */
  function handleToggleCompany(companyId: string) {
    setSelectedCompanyIds((previous) =>
      previous.includes(companyId)
        ? previous.filter((item) => item !== companyId)
        : [...previous, companyId]
    )
  }

  /**
   * 切换模型标签筛选项。
   * @param tagId 标签字典值。
   */
  function handleToggleTag(tagId: string) {
    setSelectedTagIds((previous) =>
      previous.includes(tagId)
        ? previous.filter((item) => item !== tagId)
        : [...previous, tagId]
    )
  }

  /**
   * 跳转模型详情页面。
   * @param model 当前卡片模型。
   */
  function handleViewDetail(model: SquareModelPageVO) {
    if (!model.id) return
    navigate({
      to: '/recommend/model-square/details',
      search: { modelId: model.id },
    })
  }

  /**
   * 触发模型精调占位交互。
   * @param model 当前卡片模型。
   */
  function handleFineTune(model: SquareModelPageVO) {
    if (!model.id) return
    navigate({
      to: '/space/model-fine-tuning/create',
    })
  }

  /**
   * 跳转立即体验。
   * @param model 当前卡片模型。
   */
  function handleExperience(model: SquareModelPageVO) {
    if (!model.id) return
    const modelTypeLabel =
      modelTypeMap[model.type || '']?.label ||
      modelTypeMap[String(model.type || '')]?.label ||
      ''

    navigate({
      to: isVisionModelLabel(modelTypeLabel)
        ? '/model-experience/vision-model'
        : '/model-experience/text-model',
      search: { modelId: model.id },
    })
  }

  return (
    <div className='flex h-full min-h-0 flex-col gap-4'>
      <section className='rounded-[8px] border border-[#5252ff] bg-[#edeffc] p-4 dark:bg-[linear-gradient(180deg,#1f2333_0%,#171b27_100%)]'>
        <div className='flex flex-col gap-4'>
          <div className='space-y-2'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-3'>
                <span className='text-text-primary text-[14px] font-medium'>
                  {t('page.recommend.modelSquare.modelCompany')}
                </span>
                <span className='flex size-5 items-center justify-center rounded-full bg-white/70 text-[13px] font-medium text-[#5252ff] dark:bg-white/10'>
                  {selectedCompanyIds.length}
                </span>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type='button'
                    variant='ghost'
                    className='text-text-regular hover:text-text-primary size-7 rounded-[6px] p-0 transition-all duration-200 ease-out hover:bg-white/60 dark:hover:bg-white/8'
                    onClick={handleClearCompanyFilters}
                  >
                    <FilterX className='size-4' />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('common.clearAll')}</TooltipContent>
              </Tooltip>
            </div>
            <div
              className={cn(
                'grid transition-all duration-300 ease-out',
                expanded
                  ? 'grid-rows-[1fr] opacity-100'
                  : 'grid-rows-[0fr] opacity-0'
              )}
            >
              <div className='overflow-hidden'>
                <div className='flex flex-wrap items-center gap-2'>
                  {companyOptions.map((option) => {
                    const selected = selectedCompanyIds.includes(option.value)
                    return (
                      <Button
                        key={option.value}
                        type='button'
                        onClick={() => handleToggleCompany(option.value)}
                        className={cn(
                          'flex h-[25px] items-center rounded-[4px] border border-transparent px-2 text-[12px] transition-all duration-200 ease-out hover:-translate-y-[1px] hover:border hover:border-white/40 hover:!bg-white/60 hover:!text-[#5252ff] active:translate-y-0 active:scale-[0.98] dark:hover:!bg-white/8',
                          selected
                            ? 'gap-1 border bg-white/70 font-medium text-[#5252ff] shadow-[0px_2px_12px_0px_rgba(27,77,187,0.16)] dark:bg-white/10 dark:shadow-none'
                            : 'bg-background text-text-regular'
                        )}
                      >
                        {option.label}
                        {selected && (
                          <X
                            className='size-3 text-[#6378FF]'
                            strokeWidth={2.4}
                          />
                        )}
                      </Button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className='space-y-2'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-3'>
                <span className='text-text-primary text-[14px] font-medium'>
                  {t('page.recommend.modelSquare.modelTag')}
                </span>
                <span className='flex size-5 items-center justify-center rounded-full bg-white/70 text-[13px] font-medium text-[#5252ff] dark:bg-white/10'>
                  {selectedTagIds.length}
                </span>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type='button'
                    variant='ghost'
                    className='text-text-regular hover:text-text-primary size-7 rounded-[6px] p-0 transition-all duration-200 ease-out hover:bg-white/60 dark:hover:bg-white/8'
                    onClick={handleClearTagFilters}
                  >
                    <FilterX className='size-4' />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t('common.clearAll')}</TooltipContent>
              </Tooltip>
            </div>
            <div className='flex items-start justify-between gap-2'>
              <div
                className={cn(
                  'grid flex-1 transition-all duration-300 ease-out',
                  expanded
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0'
                )}
              >
                <div className='overflow-hidden'>
                  <div className='flex flex-wrap items-center gap-2'>
                    {displayTagOptions.map((option) => {
                      const selected = selectedTagIds.includes(option.value)
                      return (
                        <Button
                          key={option.value}
                          type='button'
                          onClick={() => handleToggleTag(option.value)}
                          className={cn(
                            'flex h-[25px] items-center rounded-[4px] border border-transparent px-2 text-[12px] transition-all duration-200 ease-out hover:-translate-y-[1px] hover:border hover:border-white/40 hover:!bg-white/60 hover:!text-[#5252ff] active:translate-y-0 active:scale-[0.98] dark:hover:!bg-white/8',
                            selected
                              ? 'gap-1 border bg-white/70 font-medium text-[#5252ff] shadow-[0px_2px_12px_0px_rgba(27,77,187,0.16)] dark:bg-white/10 dark:shadow-none'
                              : 'bg-background text-text-regular'
                          )}
                        >
                          {option.label}
                          {selected && (
                            <X
                              className='size-3 text-[#6378FF]'
                              strokeWidth={2.4}
                            />
                          )}
                        </Button>
                      )
                    })}
                  </div>
                </div>
              </div>
              <div className='flex shrink-0 items-center gap-2'>
                <Button
                  type='button'
                  variant='ghost'
                  className='text-text-regular hover:text-text-primary h-7 gap-0.5 rounded-[6px] px-1.5 text-right text-[14px] font-normal transition-all duration-200 ease-out hover:bg-white/60 dark:hover:bg-white/8'
                  style={{ fontFamily: 'PingFang SC' }}
                  onClick={() => setExpanded((previous) => !previous)}
                >
                  {expanded ? t('common.collapse') : t('common.expand')}
                  <ChevronDown
                    className={cn(
                      'size-3.5 transition-transform duration-200 ease-out',
                      expanded ? 'rotate-180' : 'rotate-0'
                    )}
                  />
                </Button>
                <Button
                  type='button'
                  className='border-b1 bg-layout text-text-regular hover:bg-background flex size-8 items-center justify-center rounded-[6px] border transition-all duration-200 ease-out hover:-translate-y-[1px] hover:shadow-[0_4px_10px_rgba(15,23,42,0.08)] active:translate-y-0 active:scale-[0.96] dark:hover:shadow-none'
                  onClick={handleTopFilterReset}
                >
                  <RefreshCcw className='size-4' />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className='bg-layout rounded-[6px] p-4'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='flex min-w-[320px] flex-1 flex-wrap items-center justify-start gap-4'>
            <Input
              boxClassName='w-[200px]'
              value={keyword}
              close
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={t('page.recommend.modelSquare.modelNamePlaceholder')}
              className='bg-background text-text-primary h-8 w-[200px] text-[14px]'
            />
            <Select close value={contextRange} onValueChange={setContextRange}>
              <SelectTrigger className='border-b1 bg-background text-text-hint h-8 w-[200px] text-[14px]'>
                <SelectValue
                  placeholder={t(
                    'page.recommend.modelSquare.contextLengthPlaceholder'
                  )}
                />
              </SelectTrigger>
              <SelectContent>
                {CONTEXT_RANGE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <button
              type='button'
              className='border-b1 bg-background text-text-regular hover:bg-layout flex size-8 items-center justify-center rounded-[6px] border transition-colors'
              onClick={handleReset}
            >
              <RefreshCcw className='size-4' />
            </button>
            <button
              type='button'
              className='flex size-8 items-center justify-center rounded-[6px] bg-[#165dff] text-white'
              onClick={handleSearch}
            >
              <Search className='size-4' />
            </button>
          </div>
        </div>
      </section>

      <section className='relative flex-1'>
        {modelList.length > 0 && (
          <div className='grid grid-cols-1 gap-4 xl:grid-cols-3'>
            {modelList.map((model) => {
              const isActive = model.id === activeCardId
              const tagTexts = getModelTagTexts(
                model,
                modelTypeMap,
                modelTagMap,
                t('page.recommend.modelSquare.defaultTagLabel')
              )
              return (
                <article
                  key={model.id || model.name}
                  className={cn(
                    'border-b1 bg-background cursor-pointer rounded-[8px] border p-4 transition-all',
                    isActive
                      ? 'border-[#5252ff] bg-[linear-gradient(246.84deg,#e3f0ff_0%,#f6faff_24.07%,#ffffff_100%)] shadow-[0px_2px_12px_0px_rgba(27,77,187,0.16)] dark:bg-[linear-gradient(180deg,#1d2436_0%,#161b27_100%)] dark:shadow-none'
                      : ''
                  )}
                  onMouseEnter={() => setActiveCardId(model.id || '')}
                  onMouseLeave={() => setActiveCardId('')}
                >
                  <div className='flex flex-col gap-4'>
                    <div className='flex flex-col gap-2'>
                      <div className='flex items-center gap-2'>
                        <div
                          className={cn(
                            'relative flex size-10 items-center justify-center rounded-[6px] border-[0.8px] border-white/60 dark:border-white/10',
                            isActive
                              ? 'bg-[#edf5ff] dark:bg-[#253252]'
                              : 'bg-layout'
                          )}
                        >
                          <img
                            src={ModelCardIcon}
                            alt='model-icon'
                            className='size-8 object-cover'
                          />
                        </div>
                        <h3 className='text-text-primary text-[16px] font-medium'>
                          {model.name || t('common.unkown')}
                        </h3>
                      </div>

                      <div className='flex flex-wrap items-center gap-2'>
                        {tagTexts.map((tag, index) => (
                          <span
                            key={`${model.id}-${tag}-${index}`}
                            className={cn(
                              'rounded-[4px] px-2 py-[3px] text-[12px]',
                              index === 0
                                ? isActive
                                  ? 'bg-[#dae5ff] text-[#165dff] dark:bg-[#253252]'
                                  : 'border border-white/60 bg-[#e5edfa] text-[#165dff] dark:border-white/10 dark:bg-[#21283a]'
                                : isActive
                                  ? 'text-text-primary bg-[#f5f6fb] dark:bg-[#262d3d]'
                                  : 'dark:bg-layout text-text-primary border border-white/60 bg-[#f1f2f9] dark:border-white/10'
                            )}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <p className='text-text-regular line-clamp-2 min-h-9 text-[13px] leading-[18px]'>
                        {model.description || t('common.noDesc')}
                      </p>
                    </div>

                    {isActive ? (
                      <div className='flex h-[50px] items-center gap-2'>
                        <button
                          type='button'
                          className='border-b1 bg-background text-text-primary h-8 flex-1 rounded-[4px] border px-4 text-[14px] font-medium transition-all duration-200 ease-out hover:-translate-y-[1px] hover:border-[#cfd5e3] hover:shadow-[0_4px_10px_rgba(15,23,42,0.08)] active:translate-y-0 active:scale-[0.98] dark:hover:shadow-none'
                          onClick={(event) => {
                            event.stopPropagation()
                            handleViewDetail(model)
                          }}
                        >
                          {t('page.recommend.modelSquare.viewDetail')}
                        </button>
                        <button
                          type='button'
                          className='border-b1 bg-background text-text-primary h-8 flex-1 rounded-[4px] border px-4 text-[14px] font-medium transition-all duration-200 ease-out hover:-translate-y-[1px] hover:border-[#cfd5e3] hover:shadow-[0_4px_10px_rgba(15,23,42,0.08)] active:translate-y-0 active:scale-[0.98] dark:hover:shadow-none'
                          onClick={(event) => {
                            event.stopPropagation()
                            handleFineTune(model)
                          }}
                        >
                          {t('page.recommend.modelSquare.fineTune')}
                        </button>
                        <button
                          type='button'
                          className='h-8 flex-1 rounded-[4px] bg-gradient-to-r from-[#3388ff] to-[#b168ff] px-4 text-[14px] font-medium text-white transition-all duration-200 ease-out hover:-translate-y-[1px] hover:shadow-[0_8px_16px_rgba(82,82,255,0.28)] hover:brightness-105 active:translate-y-0 active:scale-[0.98]'
                          onClick={(event) => {
                            event.stopPropagation()
                            handleExperience(model)
                          }}
                        >
                          {t('page.recommend.modelSquare.experienceNow')}
                        </button>
                      </div>
                    ) : (
                      <div className='flex h-[50px] items-center justify-between'>
                        <div className='text-text-regular flex items-center gap-2 text-[12px]'>
                          <span>{`${t('page.recommend.modelSquare.contextLength')}：${getContextText(model)}`}</span>
                          <span className='text-text-hint'>|</span>
                          <span>{`${getUpdateText(model.updateTime)}${t('page.recommend.modelSquare.updatedSuffix')}`}</span>
                        </div>
                        <div className='border-b1 bg-layout flex size-5 items-center justify-center rounded-[3px] border'>
                          <img
                            src={ModelCardIcon}
                            alt='company-icon'
                            className='size-4 object-cover'
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {!loading && modelList.length === 0 && (
          <EmptyComp
            title={t('common.noData')}
            className='h-full min-h-[240px]'
          />
        )}
        <Loading loading={loading} />
      </section>
    </div>
  )
}
