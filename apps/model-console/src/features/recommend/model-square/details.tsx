import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import appConfig from '@/config/app'
import {
  modelEvaluationTaskDetailGet,
  modelEvaluationTaskPageGet,
  modelSquareDetailGet,
  type DictDataPageVO,
  type ModelEvaluationTaskPageVO,
  type ModelFileDetailVO,
  type SquareModelDetailVO,
} from '@/servers'
import { Button, Tabs, TabsList, TabsTrigger } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark, vs } from 'react-syntax-highlighter/dist/cjs/styles/prism'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { toast } from 'sonner'
import ModelCardIcon from '@/assets/recommend/model-square/model-card-icon.png'
import { getApiBaseURL } from '@/lib/base-ur'
import { getToken } from '@/lib/token'
import { formatDate, isValidJSON } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useTheme } from '@/context/theme-provider'
import { useDict } from '@/hooks/use-dict'
import DialogComp from '@/components/common/dialog'
import Loading from '@/components/common/loading'
import { ViewLayout } from '@/components/layout/view-layout'
import MarkdownRender from '@/components/markdown/markdown-render'
import SubBack from '@/components/sub-back'
import TableCom from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { BENCHMARK_BAR_COLOR, ModelDetailTabValue } from './enums'
import type { BenchmarkChartItem, ModelInfoFieldItem } from './type'

/**
 * 将后端日期格式化为可展示文案。
 * @param value 后端时间字段。
 * @param pattern 展示格式。
 * @returns 格式化后的日期文案，缺失时返回短横线。
 */
function formatDateText(value?: string, pattern = 'YYYY-MM-DD HH:mm:ss') {
  if (!value) return '-'
  const formatted = formatDate(value, pattern)
  return formatted || '-'
}

/**
 * 将文件大小转换为可读单位文案。
 * @param byteSize 文件字节数。
 * @returns 带单位的文件大小字符串。
 */
function formatFileSize(byteSize?: number) {
  if (byteSize === undefined || byteSize === null) return '-'
  if (byteSize < 1024) return `${byteSize} B`
  if (byteSize < 1024 * 1024) return `${(byteSize / 1024).toFixed(2)} KB`
  if (byteSize < 1024 * 1024 * 1024) {
    return `${(byteSize / 1024 / 1024).toFixed(2)} MB`
  }
  return `${(byteSize / 1024 / 1024 / 1024).toFixed(2)} GB`
}

/**
 * 按多个字典映射优先级查找标签文案。
 * @param value 字典值。
 * @param maps 候选字典映射集合。
 * @returns 命中的字典文案，未命中时返回短横线。
 */
function getDictLabel(
  value: number | string | undefined,
  maps: Array<Record<string | number, DictDataPageVO>>
) {
  if (value === undefined || value === null || value === '') return '-'
  for (const map of maps) {
    const matched = map[value]?.label || map[String(value)]?.label
    if (matched) return matched
  }
  return String(value)
}

/**
 * 统一处理空值展示。
 * @param value 任意可展示值。
 * @returns 字符串或节点，空值时返回短横线。
 */
function toDisplayValue(value: string | number | undefined | null) {
  if (value === undefined || value === null || value === '') return '-'
  return value
}

/**
 * 将时间字符串转换为可比较的时间戳。
 * @param value 后端更新时间字符串。
 * @returns 时间戳，无法解析时返回 0。
 */
function toTimestamp(value?: string) {
  if (!value) return 0
  const timestamp = new Date(value).getTime()
  if (Number.isNaN(timestamp)) return 0
  return timestamp
}

/**
 * 根据文件名扩展名判断文件类型。
 * @param filename 文件名。
 * @returns 'json' | 'md' | 'text'
 */
function getFileType(filename?: string): 'json' | 'md' | 'text' {
  const ext = filename?.split('.').pop()?.toLowerCase()
  if (ext === 'json') return 'json'
  if (ext === 'md' || ext === 'markdown') return 'md'
  return 'text'
}

/**
 * 规整后端得分分布对象，仅保留可用数字值。
 * @param distribution 后端返回的分布对象。
 * @returns 规整后的得分分布，无法使用时返回 undefined。
 */
function normalizeScoreDistribution(
  distribution: unknown
): Record<string, number> | undefined {
  if (!distribution || typeof distribution !== 'object') return undefined
  const entries = Object.entries(distribution as Record<string, unknown>)
  const normalized = entries.reduce(
    (previous, [label, value]) => {
      const numericValue = Number(value)
      if (!Number.isFinite(numericValue)) {
        return previous
      }
      previous[label] = numericValue
      return previous
    },
    {} as Record<string, number>
  )
  if (!Object.keys(normalized).length) return undefined
  return normalized
}

/**
 * 解析分页接口返回的得分分布字符串。
 * @param rawValue 字符串形式的分布数据。
 * @returns 可用分布对象，解析失败时返回 undefined。
 */
function parsePageScoreDistribution(rawValue?: string) {
  if (!rawValue || !isValidJSON(rawValue)) return undefined
  try {
    const parsed = JSON.parse(rawValue)
    return normalizeScoreDistribution(parsed)
  } catch (_error) {
    return undefined
  }
}

/**
 * 将得分分布转换为图表数据结构。
 * @param scoreDistribution 规整后的得分分布对象。
 * @returns 图表数组数据。
 */
function toBenchmarkChartData(
  scoreDistribution?: Record<string, number>
): BenchmarkChartItem[] {
  if (!scoreDistribution) return []
  return Object.entries(scoreDistribution).map(([label, value]) => ({
    label,
    value,
  }))
}

/**
 * 从评测任务分页列表中挑选当前模型最近的有效任务。
 * @param tasks 评测任务列表。
 * @param modelName 当前模型名称。
 * @returns 命中的最新任务。
 */
function pickLatestMatchedTask(
  tasks: ModelEvaluationTaskPageVO[],
  modelName?: string
) {
  if (!modelName) return undefined
  const matchedTasks = tasks
    .filter((task) => task.modelName === modelName && task.scoreDistribution)
    .sort(
      (left, right) =>
        toTimestamp(right.updateTime) - toTimestamp(left.updateTime)
    )
  return matchedTasks[0]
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
 * 渲染模型详情页。
 * @returns 模型详情页面节点。
 */
export default function ModelSquareDetailsPage() {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const { activeSpace } = useAuth()
  const navigate = useNavigate()
  const { modelId } = useSearch({
    from: '/_authenticated/recommend/model-square/details',
  })
  const spaceId = activeSpace?.id

  const [loading, setLoading] = useState(false)
  const [benchmarkLoading, setBenchmarkLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<ModelDetailTabValue>(
    ModelDetailTabValue.ModelDetail
  )
  const [detail, setDetail] = useState<SquareModelDetailVO>()
  const [benchmarkChartData, setBenchmarkChartData] = useState<
    BenchmarkChartItem[]
  >([])

  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewFile, setPreviewFile] = useState<ModelFileDetailVO>()
  const [previewContent, setPreviewContent] = useState('')
  const [previewLoading, setPreviewLoading] = useState(false)

  const { dataMap: companyMap } = useDict('model_company')
  const { dataMap: modelTypeMap } = useDict('model_type')
  const { dataMap: modelTagMap } = useDict('model_tag')
  const { dataMap: trainingTypeMap } = useDict('fine_tuning_task_training_type')
  const { dataMap: trainingWaySftMap } = useDict(
    'fine_tuning_task_training_way_sft'
  )
  const { dataMap: trainingWayRlMap } = useDict(
    'fine_tuning_task_training_way_rl'
  )
  const { dataMap: trainingMethodSftMap } = useDict(
    'fine_tuning_task_training_method_sft'
  )
  const { dataMap: trainingMethodRlMap } = useDict(
    'fine_tuning_task_training_method_rl'
  )
  const { dataMap: trainingMethodPostPretrainMap } = useDict(
    'fine_tuning_task_training_method_postpretrain'
  )

  function handleExperienceNow() {
    if (!modelId) return
    const modelTypeLabel =
      modelTypeMap[detail?.type || '']?.label ||
      modelTypeMap[String(detail?.type || '')]?.label ||
      ''
    navigate({
      to: isVisionModelLabel(modelTypeLabel)
        ? '/model-experience/vision-model'
        : '/model-experience/text-model',
      search: { modelId },
    })
  }

  function handleFineTune() {
    if (!modelId) return
    navigate({
      to: '/space/model-fine-tuning/create',
    })
  }

  /**
   * 拉取模型评测分布并转换为图表数据。
   * @param modelName 当前模型名称。
   */
  const getBenchmarkChartData = useCallback(
    async (modelName?: string) => {
      if (!modelName) {
        setBenchmarkLoading(false)
        setBenchmarkChartData([])
        return
      }
      setBenchmarkLoading(true)
      const { data: pageData, error: pageError } =
        await modelEvaluationTaskPageGet({
          current: 1,
          size: 100,
          spaceId: spaceId || undefined,
        })
      if (pageError) {
        setBenchmarkLoading(false)
        setBenchmarkChartData([])
        toast.error(t('page.recommend.modelSquare.benchmarkLoadingFailed'))
        return
      }

      const latestTask = pickLatestMatchedTask(
        pageData?.content || [],
        modelName
      )
      if (!latestTask?.id) {
        setBenchmarkLoading(false)
        setBenchmarkChartData([])
        return
      }

      let scoreDistribution = parsePageScoreDistribution(
        latestTask.scoreDistribution
      )
      const { data: detailData, error: detailError } =
        await modelEvaluationTaskDetailGet({
          taskId: latestTask.id,
          spaceId: spaceId || undefined,
        })

      if (detailError) {
        toast.error(t('page.recommend.modelSquare.benchmarkLoadingFailed'))
      } else {
        scoreDistribution =
          normalizeScoreDistribution(detailData?.scoreDistribution) ||
          scoreDistribution
      }

      setBenchmarkChartData(toBenchmarkChartData(scoreDistribution))
      setBenchmarkLoading(false)
    },
    [spaceId, t]
  )

  /**
   * 拉取模型详情信息。
   */
  const getModelDetail = useCallback(async () => {
    if (!modelId) return
    setLoading(true)
    const { data, error } = await modelSquareDetailGet({ modelId })
    setLoading(false)
    if (error) {
      toast.error(t('page.recommend.modelSquare.detailLoadingFailed'))
      setBenchmarkChartData([])
      return
    }
    setDetail(data)
    void getBenchmarkChartData(data?.name)
  }, [getBenchmarkChartData, modelId, t])

  useEffect(() => {
    void getModelDetail()
  }, [getModelDetail])

  /**
   * 点击文件名，拉取文件内容并打开预览弹窗。
   * @param file 模型文件详情。
   */
  async function handleFileNameClick(file: ModelFileDetailVO) {
    if (!file.fileId) return
    setPreviewFile(file)
    setPreviewContent('')
    setPreviewLoading(true)
    setPreviewOpen(true)
    try {
      const token = getToken()
      const baseUrl = getApiBaseURL() || ''
      const res = await fetch(
        `${baseUrl}/atai-agent/system/api/file/content?id=${encodeURIComponent(file.fileId)}`,
        {
          headers: {
            'app-id': 'app-0003',
            [appConfig.localStorage.tokenKey]: token || '',
          },
        }
      )
      const text = await res.text()
      if (getFileType(file.filename) === 'json') {
        try {
          setPreviewContent(JSON.stringify(JSON.parse(text), null, 2))
        } catch {
          setPreviewContent(text)
        }
      } else {
        setPreviewContent(text)
      }
    } catch {
      toast.error(t('page.recommend.modelSquare.filePreviewFailed'))
      setPreviewOpen(false)
    } finally {
      setPreviewLoading(false)
    }
  }

  const tagTexts = useMemo(() => {
    if (!detail?.tagList?.length) return []
    return detail.tagList
      .map((tag) => modelTagMap[tag]?.label || modelTagMap[String(tag)]?.label)
      .filter(Boolean)
      .slice(0, 2)
  }, [detail?.tagList, modelTagMap])

  const descriptionParagraphs = useMemo(() => {
    const text = detail?.description?.trim()
    if (!text) return [t('page.recommend.modelSquare.detailIntroEmpty')]
    return text
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
  }, [detail?.description, t])

  const modelInfoFields = useMemo<ModelInfoFieldItem[]>(() => {
    const contextSize = detail?.customConfig?.contextSize
    const reasoningSupported = detail?.customConfig?.maxThinkingToken
      ? t('page.recommend.modelSquare.yes')
      : t('page.recommend.modelSquare.no')

    return [
      {
        label: `${t('page.recommend.modelSquare.releasedAt')}：`,
        value: formatDateText(
          detail?.publishTime || detail?.createTime,
          'YYYY-MM-DD'
        ),
      },
      {
        label: `${t('page.recommend.modelSquare.modelType')}：`,
        value: getDictLabel(detail?.type, [modelTypeMap]),
      },
      {
        label: `${t('page.recommend.modelSquare.supportedInputModality')}：`,
        value: t('page.recommend.modelSquare.textModality'),
      },
      {
        label: `${t('page.recommend.modelSquare.supportedOutputModality')}：`,
        value: t('page.recommend.modelSquare.textModality'),
      },
      {
        label: `${t('page.recommend.modelSquare.reasoningSupport')}：`,
        value: reasoningSupported,
      },
      {
        label: `${t('page.recommend.modelSquare.reasoningContextLength')}：`,
        value: contextSize ? `${contextSize}k` : '-',
      },
      {
        label: `${t('page.recommend.modelSquare.modelTrainingWay')}：`,
        value: getDictLabel(detail?.trainingType, [trainingTypeMap]),
      },
      {
        label: `${t('page.recommend.modelSquare.modelTrainingMethod')}：`,
        value: getDictLabel(detail?.trainingMethod, [
          trainingMethodSftMap,
          trainingMethodRlMap,
          trainingMethodPostPretrainMap,
        ]),
      },
      {
        label: `${t('page.recommend.modelSquare.inferencePricing')}：`,
        value: toDisplayValue(detail?.customConfig?.price),
      },
      {
        label: `${t('page.recommend.modelSquare.taskTrainingRoute')}：`,
        value: getDictLabel(detail?.trainingWay, [
          trainingWaySftMap,
          trainingWayRlMap,
        ]),
      },
    ]
  }, [
    detail,
    modelTypeMap,
    trainingMethodPostPretrainMap,
    trainingMethodRlMap,
    trainingMethodSftMap,
    trainingTypeMap,
    trainingWayRlMap,
    trainingWaySftMap,
    t,
  ])
  const benchmarkChartColors = useMemo(() => {
    const isDark = resolvedTheme === 'dark'
    return {
      grid: isDark ? '#3D4553' : '#d2d7e5',
      tick: isDark ? '#cfcfcf' : '#606266',
      tooltipBg: isDark ? '#1b1b1b' : '#ffffff',
      tooltipBorder: isDark ? '#444444' : '#d2d7e5',
    }
  }, [resolvedTheme])
  const codeTheme = resolvedTheme === 'dark' ? oneDark : vs

  return (
    <div className='relative isolate flex min-h-0 flex-1 flex-col'>
      <div className='bg-background pointer-events-none absolute -inset-x-4 -inset-y-3 z-0' />
      <div className='relative z-10 flex min-h-0 flex-1 flex-col'>
        <ViewLayout
          header={
            <SubBack
              title={t('page.recommend.modelSquare.detailTitle')}
              backUrl='/recommend/model-square'
              showBottomBorder={false}
              titleClassName='text-text-primary'
              extraRender={
                <>
                  <Button
                    variant='outline'
                    className='border-b1 bg-background text-text-primary hover:bg-layout h-8 rounded-[4px] px-4 text-[14px] font-medium'
                    onClick={handleFineTune}
                  >
                    {t('page.recommend.modelSquare.fineTune')}
                  </Button>
                  <Button
                    className='h-8 rounded-[4px] bg-[#165dff] px-4 text-[14px] font-medium hover:bg-[#165dff]/90'
                    onClick={handleExperienceNow}
                  >
                    {t('page.recommend.modelSquare.experienceNow')}
                  </Button>
                </>
              }
            />
          }
        >
          <div className='flex flex-col gap-6 pt-12'>
            <section className='space-y-4'>
              <div className='flex items-start gap-3'>
                <div className='relative flex size-12 items-center justify-center rounded-[8px] bg-[#EDF5FF] dark:bg-[#253252]'>
                  <img
                    src={ModelCardIcon}
                    alt='model-icon'
                    className='size-9 object-cover'
                  />
                </div>
                <div className='space-y-2'>
                  <h1 className='text-text-primary text-[24px] leading-[1.2] font-medium'>
                    {detail?.name || '-'}
                  </h1>
                  <div className='flex flex-wrap gap-2'>
                    <span className='rounded-[4px] bg-[#e5edfa] px-2 py-[3px] text-[12px] text-[#165dff] dark:bg-[#253252]'>
                      {getDictLabel(detail?.type, [modelTypeMap])}
                    </span>
                    {tagTexts.map((tag) => (
                      <span
                        key={tag}
                        className='dark:bg-layout text-text-primary rounded-[4px] bg-[#f1f2f9] px-2 py-[3px] text-[12px]'
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <p className='text-text-regular text-[14px] leading-6'>
                {toDisplayValue(detail?.description)}
              </p>

              <div className='text-text-regular flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px]'>
                <span>{getDictLabel(detail?.companyId, [companyMap])}</span>
                <span>{`${t('page.recommend.modelSquare.updatedAt')}：${formatDateText(detail?.updateTime)}`}</span>
                <span>{`${t('page.recommend.modelSquare.contextLength')}：${detail?.customConfig?.contextSize ? `${detail.customConfig.contextSize}k` : '-'}`}</span>
              </div>
            </section>

            <section className='bg-background space-y-4 rounded-[8px] border border-transparent p-4 shadow-[0px_2px_12px_0px_rgba(0,0,0,0.06)] dark:border-white/8 dark:shadow-none'>
              <Tabs
                value={activeTab}
                onValueChange={(value) =>
                  setActiveTab(value as ModelDetailTabValue)
                }
                className='w-full'
              >
                <div className='border-b1 mb-6 border-b'>
                  <TabsList className='flex h-auto items-center justify-start gap-8 bg-transparent p-0'>
                    <TabsTrigger
                      value={ModelDetailTabValue.ModelDetail}
                      className='text-text-regular translate-y-[1px] rounded-none border-b-2 border-transparent bg-transparent! px-0 py-2 text-[16px] data-[state=active]:border-[#165dff] data-[state=active]:font-medium data-[state=active]:text-[#165dff] data-[state=active]:shadow-none'
                    >
                      {t('page.recommend.modelSquare.modelDetailTab')}
                    </TabsTrigger>
                    <TabsTrigger
                      value={ModelDetailTabValue.ModelFile}
                      className='text-text-regular translate-y-[1px] rounded-none border-b-2 border-transparent bg-transparent! px-0 py-2 text-[16px] data-[state=active]:border-[#165dff] data-[state=active]:font-medium data-[state=active]:text-[#165dff] data-[state=active]:shadow-none'
                    >
                      {t('page.recommend.modelSquare.modelFileTab')}
                    </TabsTrigger>
                  </TabsList>
                </div>
              </Tabs>

              {activeTab === ModelDetailTabValue.ModelDetail && (
                <div className='space-y-8'>
                  <div className='grid grid-cols-1 gap-x-6 gap-y-4 text-[14px] md:grid-cols-2 xl:grid-cols-3'>
                    {modelInfoFields.map((item) => (
                      <div
                        key={item.label}
                        className='flex min-w-0 items-start'
                      >
                        <p className='text-text-regular shrink-0'>
                          {item.label}
                        </p>
                        <p className='text-text-primary min-w-0 flex-1 break-all'>
                          {item.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className='space-y-3'>
                    <h2 className='text-text-primary text-[16px] font-medium'>
                      {t('page.recommend.modelSquare.detailIntroTitle')}
                    </h2>
                    <div className='text-text-regular space-y-1 text-[14px] leading-6'>
                      {descriptionParagraphs.map((paragraph, index) => (
                        <p key={`${paragraph}-${index}`}>{paragraph}</p>
                      ))}
                    </div>
                  </div>

                  <div className='bg-layout space-y-4 rounded-[8px] p-4'>
                    <div className='flex items-center gap-2'>
                      <span className='h-4 w-[3px] bg-[#165dff]' />
                      <h3 className='text-text-primary text-[16px] font-medium'>
                        {t('page.recommend.modelSquare.benchmarkTitle')}
                      </h3>
                    </div>

                    <div className='space-y-3'>
                      <p className='text-text-regular text-[12px]'>
                        {t('page.recommend.modelSquare.benchmarkScore')}
                      </p>
                      {benchmarkLoading && (
                        <div className='bg-background text-text-regular flex h-[260px] items-center justify-center rounded-[6px] text-[14px]'>
                          {t('common.loading')}
                        </div>
                      )}
                      {!benchmarkLoading && !benchmarkChartData.length && (
                        <div className='bg-background text-text-regular flex h-[260px] items-center justify-center rounded-[6px] text-[14px]'>
                          {t('page.recommend.modelSquare.benchmarkNoData')}
                        </div>
                      )}
                      {!benchmarkLoading && benchmarkChartData.length > 0 && (
                        <div className='h-[260px] rounded-[6px] p-2'>
                          <ResponsiveContainer width='100%' height='100%'>
                            <BarChart
                              data={benchmarkChartData}
                              margin={{
                                top: 16,
                                right: 12,
                                left: -12,
                                bottom: 44,
                              }}
                            >
                              <CartesianGrid
                                vertical={false}
                                stroke={benchmarkChartColors.grid}
                                strokeDasharray='3 3'
                              />
                              <XAxis
                                dataKey='label'
                                axisLine={false}
                                tickLine={false}
                                interval={0}
                                angle={-15}
                                textAnchor='end'
                                height={56}
                                tick={{
                                  fontSize: 12,
                                  fill: benchmarkChartColors.tick,
                                }}
                              />
                              <YAxis
                                axisLine={false}
                                tickLine={false}
                                allowDecimals={false}
                                tick={{
                                  fontSize: 12,
                                  fill: benchmarkChartColors.tick,
                                }}
                                domain={[0, 'auto']}
                              />
                              <Tooltip
                                contentStyle={{
                                  borderRadius: '8px',
                                  border: `1px solid ${benchmarkChartColors.tooltipBorder}`,
                                  backgroundColor:
                                    benchmarkChartColors.tooltipBg,
                                }}
                                formatter={(value: number | string) => [
                                  value,
                                  t(
                                    'page.recommend.modelSquare.benchmarkScore'
                                  ),
                                ]}
                              />
                              <Bar
                                dataKey='value'
                                fill={BENCHMARK_BAR_COLOR}
                                maxBarSize={36}
                                radius={[2, 2, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === ModelDetailTabValue.ModelFile && (
                <div>
                  <TableCom
                    columns={[
                      {
                        key: 'filename',
                        dataIndex: 'filename',
                        title: t('page.recommend.modelSquare.modelFileTab'),
                        render: (val: string, record: any) => (
                          <button
                            type='button'
                            className='cursor-pointer text-left text-[#165dff] hover:underline'
                            onClick={() =>
                              void handleFileNameClick(
                                record as ModelFileDetailVO
                              )
                            }
                          >
                            {val || '-'}
                          </button>
                        ),
                      },
                      {
                        key: 'byteSize',
                        dataIndex: 'byteSize',
                        title: t('page.recommend.modelSquare.fileSize'),
                        render: (val: number) => formatFileSize(val),
                      },
                      {
                        key: 'uploadTime',
                        dataIndex: 'uploadTime',
                        title: t('page.recommend.modelSquare.uploadTime'),
                        render: (val: string) => formatDateText(val),
                      },
                    ]}
                    data={detail?.modelFileDetail || []}
                    pagination={false as any}
                    emptyText={
                      <div className='text-text-regular py-10 text-center text-[14px]'>
                        {t('page.recommend.modelSquare.noModelFile')}
                      </div>
                    }
                  />
                </div>
              )}
            </section>
          </div>

          <DialogComp
            title={previewFile?.filename || ''}
            open={previewOpen}
            setOpen={setPreviewOpen}
            footer={false}
            className='w-[800px] max-w-[90vw]'
            boxClassName='p-0'
          >
            {previewLoading ? (
              <div className='text-text-regular flex h-[400px] items-center justify-center text-[14px]'>
                {t('common.loading')}
              </div>
            ) : getFileType(previewFile?.filename) === 'md' ? (
              <div className='p-6'>
                <MarkdownRender
                  content={previewContent}
                  className='max-w-full'
                />
              </div>
            ) : (
              <SyntaxHighlighter
                language={
                  getFileType(previewFile?.filename) === 'json'
                    ? 'json'
                    : 'plain'
                }
                style={codeTheme}
                showLineNumbers
                customStyle={{
                  margin: 0,
                  borderRadius: '0 0 12px 12px',
                  fontSize: 13,
                  minHeight: 400,
                  maxHeight: '65vh',
                }}
              >
                {previewContent}
              </SyntaxHighlighter>
            )}
          </DialogComp>

          <Loading loading={loading} />
        </ViewLayout>
      </div>
    </div>
  )
}
