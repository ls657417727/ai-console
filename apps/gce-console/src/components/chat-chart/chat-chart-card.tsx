import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@gce/ui'
import { DownloadIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CodeBlock } from '@/components/markdown/code-block'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { findChartSvgElement, getSvgExportSize } from './chart-export'
import { normalizeChatChart } from './chart-utils'
import type {
  ChatChartPayload,
  ChatChartViewType,
  NormalizedChartTableColumn,
  NormalizedChatChart,
  NormalizedChatChartContent,
  NormalizedDashboardChartWidget,
  NormalizedDashboardMetricWidget,
  NormalizedDashboardTableWidget,
  NormalizedDashboardTextWidget,
} from './types'

type ChatChartCardProps = {
  chart: ChatChartPayload | null | undefined
}

type ChartTableRow = Record<string, string | number | null> & {
  __rowKey: string
}

const VIEW_TYPE_OPTIONS: ChatChartViewType[] = ['bar', 'line', 'pie']
const CHART_COLORS = [
  '#2563EB',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#14B8A6',
]
const DASHBOARD_SPAN_CLASS_MAP: Record<number, string> = {
  1: 'md:col-span-1',
  2: 'md:col-span-2',
  3: 'md:col-span-3',
  4: 'md:col-span-4',
  5: 'md:col-span-5',
  6: 'md:col-span-6',
  7: 'md:col-span-7',
  8: 'md:col-span-8',
  9: 'md:col-span-9',
  10: 'md:col-span-10',
  11: 'md:col-span-11',
  12: 'md:col-span-12',
}

const formatSqlForDisplay = (sql: string): string => {
  const normalized = sql.replace(/\s+/g, ' ').trim()
  if (!normalized) return ''

  const replacements: Array<[RegExp, string]> = [
    [/\bSELECT\b/gi, 'SELECT'],
    [/\bFROM\b/gi, '\nFROM'],
    [/\bWHERE\b/gi, '\nWHERE'],
    [/\bGROUP\s+BY\b/gi, '\nGROUP BY'],
    [/\bORDER\s+BY\b/gi, '\nORDER BY'],
    [/\bHAVING\b/gi, '\nHAVING'],
    [/\bLIMIT\b/gi, '\nLIMIT'],
    [/\bOFFSET\b/gi, '\nOFFSET'],
    [/\bINNER\s+JOIN\b/gi, '\nINNER JOIN'],
    [/\bLEFT\s+JOIN\b/gi, '\nLEFT JOIN'],
    [/\bRIGHT\s+JOIN\b/gi, '\nRIGHT JOIN'],
    [/\bFULL\s+JOIN\b/gi, '\nFULL JOIN'],
    [/\bJOIN\b/gi, '\nJOIN'],
    [/\bUNION\s+ALL\b/gi, '\nUNION ALL'],
    [/\bUNION\b/gi, '\nUNION'],
    [/\bVALUES\b/gi, '\nVALUES'],
    [/\bSET\b/gi, '\nSET'],
    [/\bAND\b/gi, '\n  AND'],
    [/\bOR\b/gi, '\n  OR'],
  ]

  const formatted = replacements.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    normalized
  )

  return formatted.replace(/^\n+/, '').trim()
}

const buildCartesianData = (chart: NormalizedChatChartContent) =>
  chart.categories.map((category, index) => {
    const row: Record<string, string | number> = {
      [chart.categoryKey]: category,
    }
    chart.measures.forEach((measure) => {
      row[measure.key] = measure.values[index] ?? 0
    })
    return row
  })

const buildPieData = (chart: NormalizedChatChartContent) => {
  if (chart.measures.length === 1) {
    const measure = chart.measures[0]
    return chart.categories.map((name, index) => ({
      name,
      value: measure.values[index] ?? 0,
    }))
  }

  return chart.measures.map((measure) => ({
    name: measure.label,
    value: measure.values.reduce((total, value) => total + value, 0),
  }))
}

const exportSvgAsPng = (root: HTMLElement | null, fileName: string) => {
  if (!root) return
  const svgElement = findChartSvgElement(root)
  if (!svgElement) return

  const clonedSvg = svgElement.cloneNode(true) as SVGElement
  const sourceElements = [
    svgElement,
    ...Array.from(svgElement.querySelectorAll('*')),
  ]
  const clonedElements = [
    clonedSvg,
    ...Array.from(clonedSvg.querySelectorAll('*')),
  ]

  clonedElements.forEach((element, index) => {
    const sourceElement = sourceElements[index]
    if (!sourceElement) return
    const computedStyle = window.getComputedStyle(sourceElement)
    const styleString = Array.from(computedStyle)
      .map((key) => `${key}:${computedStyle.getPropertyValue(key)}`)
      .join(';')
    element.setAttribute('style', styleString)
  })

  const { width, height } = getSvgExportSize(svgElement)
  clonedSvg.setAttribute('width', width.toString())
  clonedSvg.setAttribute('height', height.toString())
  clonedSvg.setAttribute(
    'viewBox',
    svgElement.getAttribute('viewBox') || `0 0 ${width} ${height}`
  )
  clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

  const canvas = document.createElement('canvas')
  const scale = 2
  canvas.width = width * scale
  canvas.height = height * scale
  const context = canvas.getContext('2d')
  if (!context) return

  context.scale(scale, scale)
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)

  const svgData = new XMLSerializer().serializeToString(clonedSvg)
  const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}`
  const image = new Image()
  image.onload = () => {
    context.drawImage(image, 0, 0)
    canvas.toBlob((blob) => {
      if (!blob) return
      const link = document.createElement('a')
      link.download = `${fileName}.png`
      link.href = URL.createObjectURL(blob)
      link.click()
      URL.revokeObjectURL(link.href)
    })
  }
  image.src = svgDataUrl
}

const buildTableRows = (rows: Array<Record<string, string | number | null>>) =>
  rows.map((row, index) => ({
    __rowKey: `${index}`,
    ...row,
  }))

const buildTableColumns = (
  columns: NormalizedChartTableColumn[]
): TableColumn<ChartTableRow>[] =>
  columns.map((column) => ({
    key: column.key,
    title: column.title,
    dataIndex: column.key as keyof ChartTableRow,
    minWidth: column.key === '__rowKey' ? 0 : 120,
    render: (value) =>
      value === null || typeof value === 'undefined' || value === ''
        ? '-'
        : String(value),
  }))

const getDashboardSpanClass = (span: number, columns: number): string => {
  const normalizedColumns = Math.max(columns, 1)
  const scaledSpan = Math.max(
    1,
    Math.min(12, Math.round((span / normalizedColumns) * 12))
  )

  return DASHBOARD_SPAN_CLASS_MAP[scaledSpan] || DASHBOARD_SPAN_CLASS_MAP[12]
}

function ChartPanel({
  chart,
  viewType,
  chartHostRef,
}: {
  chart: NormalizedChatChartContent
  viewType: ChatChartViewType
  chartHostRef: React.RefObject<HTMLDivElement | null>
}) {
  const cartesianData = useMemo(() => buildCartesianData(chart), [chart])
  const pieData = useMemo(() => buildPieData(chart), [chart])

  if (viewType === 'pie') {
    return (
      <div ref={chartHostRef} className='h-[360px] w-full outline-none [&_*:focus]:outline-none'>
        <ResponsiveContainer width='100%' height='100%'>
          <PieChart>
            <Tooltip />
            <Legend />
            <Pie
              data={pieData}
              dataKey='value'
              nameKey='name'
              innerRadius={60}
              outerRadius={110}
              paddingAngle={2}
            >
              {pieData.map((item, index) => (
                <Cell
                  key={`${item.name}-${index}`}
                  fill={CHART_COLORS[index % CHART_COLORS.length]}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
    )
  }

  const ChartComponent = viewType === 'line' ? LineChart : BarChart

  return (
    <div ref={chartHostRef} className='h-[360px] w-full outline-none [&_*:focus]:outline-none'>
      <ResponsiveContainer width='100%' height='100%'>
        <ChartComponent
          data={cartesianData}
          margin={{ top: 20, right: 16, left: 8, bottom: 8 }}
        >
          <CartesianGrid
            strokeDasharray='3 3'
            vertical={false}
            stroke='#E5E7EB'
          />
          <XAxis
            dataKey={chart.categoryKey}
            tick={{ fontSize: 12, fill: '#6B7280' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 12, fill: '#6B7280' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip />
          <Legend />
          {chart.measures.map((measure, index) =>
            viewType === 'line' ? (
              <Line
                key={measure.key}
                type='monotone'
                dataKey={measure.key}
                name={measure.label}
                stroke={CHART_COLORS[index % CHART_COLORS.length]}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            ) : (
              <Bar
                key={measure.key}
                dataKey={measure.key}
                name={measure.label}
                fill={CHART_COLORS[index % CHART_COLORS.length]}
                radius={[6, 6, 0, 0]}
              />
            )
          )}
        </ChartComponent>
      </ResponsiveContainer>
    </div>
  )
}

function QueryResultChartSection({
  model,
  selectedChartKey,
  onSelectChartKey,
}: {
  model: NormalizedChatChart
  selectedChartKey: string
  onSelectChartKey: (value: string) => void
}) {
  const { t } = useTranslation('flow')
  const chartHostRef = useRef<HTMLDivElement | null>(null)
  const [viewType, setViewType] = useState<ChatChartViewType>('line')

  const selectedChartItem = useMemo(
    () =>
      model.chartItems.find((item) => item.key === selectedChartKey) ||
      model.chartItems[0] ||
      null,
    [model.chartItems, selectedChartKey]
  )
  const selectedChart = selectedChartItem?.chart ?? null
  const useVisualizationSelector = model.chartItems.length > 1

  useEffect(() => {
    if (!selectedChart) return
    setViewType(selectedChart.defaultView)
  }, [selectedChart])

  const handleExportPng = () => {
    exportSvgAsPng(
      chartHostRef.current,
      selectedChart?.title || t('chatChart.fileName')
    )
  }

  const handleDownloadLink = (url: string) => {
    const link = document.createElement('a')
    link.href = url
    link.target = '_blank'
    link.rel = 'noreferrer'
    link.click()
  }

  if (!selectedChart) return null

  return (
    <div className='mx-4 overflow-hidden rounded-2xl bg-[#F6F8FA] dark:bg-white/5'>
      <div className='flex items-center justify-between gap-3 px-4 pb-2 pt-4'>
        <div className='flex items-center gap-3'>
          <div className='flex items-center gap-2'>
            <div className='h-[14px] w-[3px] rounded-full bg-[#165DFF]'></div>
            <span className='text-[15px] font-medium text-[#22262B] dark:text-white'>
              {model.title || '自动推荐'}
            </span>
          </div>
          {useVisualizationSelector ? (
            <Select
              value={selectedChartKey}
              onValueChange={(value) => onSelectChartKey(value)}
            >
              <SelectTrigger className='h-8 w-32 bg-white dark:border-white/10 dark:bg-transparent'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {model.chartItems.map((item) => (
                  <SelectItem key={item.key} value={item.key}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Select
              value={viewType}
              onValueChange={(value) => setViewType(value as ChatChartViewType)}
            >
              <SelectTrigger className='h-8 w-32 bg-white dark:border-white/10 dark:bg-transparent'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VIEW_TYPE_OPTIONS.map((item) => (
                  <SelectItem key={item} value={item}>
                    {t(`chatChart.views.${item}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className='flex items-center gap-2'>
          {model.downloads.length > 0 ? (
            model.downloads.map((item) => (
              <Button
                key={item.key}
                variant='outline'
                size='sm'
                className='h-8 border-[#E1E3EF] bg-white text-[#5F6873] dark:border-white/10 dark:bg-transparent dark:text-white/60'
                onClick={() => handleDownloadLink(item.url)}
              >
                {item.label}
              </Button>
            ))
          ) : (
            <Button
              variant='outline'
              size='icon'
              className='h-8 w-8 border-[#E1E3EF] bg-white text-[#5F6873] hover:bg-gray-50 dark:border-white/10 dark:bg-transparent dark:text-white/60'
              onClick={handleExportPng}
              aria-label={t('chatChart.download')}
            >
              <DownloadIcon size={14} />
            </Button>
          )}
        </div>
      </div>

      <div className='px-4 pb-4 pt-2'>
        <ChartPanel
          chart={selectedChart}
          viewType={viewType}
          chartHostRef={chartHostRef}
        />
      </div>
    </div>
  )
}

function DashboardChartWidgetCard({
  widget,
}: {
  widget: NormalizedDashboardChartWidget
}) {
  const { t } = useTranslation('flow')
  const chartHostRef = useRef<HTMLDivElement | null>(null)
  const [viewType, setViewType] = useState<ChatChartViewType>(
    widget.chart.defaultView
  )

  useEffect(() => {
    setViewType(widget.chart.defaultView)
  }, [widget.chart.defaultView, widget.id])

  const handleExportPng = () => {
    exportSvgAsPng(
      chartHostRef.current,
      widget.title || t('chatChart.fileName')
    )
  }

  return (
    <div className='rounded-2xl border border-black/6 bg-white/90 shadow-sm dark:border-white/10 dark:bg-[#26282d]'>
      <div className='flex flex-wrap items-start justify-between gap-3 border-b border-black/6 px-4 py-3 dark:border-white/10'>
        <div className='space-y-1'>
          {widget.title ? (
            <h4 className='text-[15px] font-semibold text-[#111827] dark:text-white'>
              {widget.title}
            </h4>
          ) : null}
          {widget.description ? (
            <p className='text-[13px] leading-5 text-[#667085] dark:text-white/60'>
              {widget.description}
            </p>
          ) : null}
        </div>

        <div className='flex items-center gap-2'>
          <Select
            value={viewType}
            onValueChange={(value) => setViewType(value as ChatChartViewType)}
          >
            <SelectTrigger className='w-32'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VIEW_TYPE_OPTIONS.map((item) => (
                <SelectItem key={item} value={item}>
                  {t(`chatChart.views.${item}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant='ghost'
            size='icon'
            onClick={handleExportPng}
            aria-label={t('chatChart.download')}
          >
            <DownloadIcon size={16} />
          </Button>
        </div>
      </div>

      <div className='px-4 py-4'>
        <ChartPanel
          chart={widget.chart}
          viewType={viewType}
          chartHostRef={chartHostRef}
        />
      </div>
    </div>
  )
}

function DashboardMetricWidgetCard({
  widget,
}: {
  widget: NormalizedDashboardMetricWidget
}) {
  return (
    <div className='flex h-full flex-col justify-between rounded-2xl border border-black/6 bg-white/90 px-4 py-4 shadow-sm dark:border-white/10 dark:bg-[#26282d]'>
      <div className='space-y-1'>
        {widget.title ? (
          <h4 className='text-[14px] font-medium text-[#667085] dark:text-white/60'>
            {widget.title}
          </h4>
        ) : null}
        {widget.description ? (
          <p className='text-[12px] leading-5 text-[#98A2B3] dark:text-white/45'>
            {widget.description}
          </p>
        ) : null}
      </div>

      <div className='mt-6 text-[32px] leading-none font-semibold text-[#111827] dark:text-white'>
        {widget.value}
      </div>
    </div>
  )
}

function DashboardTableWidgetCard({
  widget,
}: {
  widget: NormalizedDashboardTableWidget
}) {
  const tableRows = useMemo(() => buildTableRows(widget.rows), [widget.rows])
  const tableColumns = useMemo(
    () => buildTableColumns(widget.columns),
    [widget.columns]
  )

  return (
    <div className='rounded-2xl border border-black/6 bg-white/90 shadow-sm dark:border-white/10 dark:bg-[#26282d]'>
      {(widget.title || widget.description) && (
        <div className='border-b border-black/6 px-4 py-3 dark:border-white/10'>
          {widget.title ? (
            <h4 className='text-[15px] font-semibold text-[#111827] dark:text-white'>
              {widget.title}
            </h4>
          ) : null}
          {widget.description ? (
            <p className='mt-1 text-[13px] leading-5 text-[#667085] dark:text-white/60'>
              {widget.description}
            </p>
          ) : null}
        </div>
      )}

      <div className='h-[320px] px-4 py-4'>
        <Table<ChartTableRow>
          data={tableRows}
          columns={tableColumns}
          boxClassName='h-full'
        />
      </div>
    </div>
  )
}

function DashboardTextWidgetCard({
  widget,
}: {
  widget: NormalizedDashboardTextWidget
}) {
  return (
    <div className='rounded-2xl border border-black/6 bg-white/90 px-4 py-4 shadow-sm dark:border-white/10 dark:bg-[#26282d]'>
      {widget.title ? (
        <h4 className='text-[15px] font-semibold text-[#111827] dark:text-white'>
          {widget.title}
        </h4>
      ) : null}
      {widget.description ? (
        <p className='mt-1 text-[13px] leading-5 text-[#667085] dark:text-white/60'>
          {widget.description}
        </p>
      ) : null}
      <p className='mt-4 text-[14px] leading-6 whitespace-pre-wrap text-[#344054] dark:text-white/80'>
        {widget.text}
      </p>
    </div>
  )
}

function QueryResultView({
  model,
  activeTab,
  onTabChange,
  selectedChartKey,
  onSelectChartKey,
}: {
  model: NormalizedChatChart
  activeTab: 'chart' | 'sql' | 'data'
  onTabChange: (value: 'chart' | 'sql' | 'data') => void
  selectedChartKey: string
  onSelectChartKey: (value: string) => void
}) {
  const { t } = useTranslation('flow')
  const hasChartTab = model.chartItems.some((item) => Boolean(item.chart))
  const hasSqlTab = Boolean(model.sql)
  const hasDataTab = Boolean(model.tableRows.length)
  const tableRows = useMemo(
    () => buildTableRows(model.tableRows),
    [model.tableRows]
  )
  const tableColumns = useMemo(
    () => buildTableColumns(model.tableColumns),
    [model.tableColumns]
  )
  const formattedSql = useMemo(
    () => formatSqlForDisplay(model.sql || ''),
    [model.sql]
  )

  return (
    <div className='flex flex-col pb-4 overflow-hidden rounded-[8px] bg-[linear-gradient(180deg,rgba(255,255,255,0.80)_0%,#FFF_100%)] dark:bg-[#26282d]'>
      <Tabs
        value={activeTab}
        onValueChange={(value) =>
          onTabChange(value as 'chart' | 'sql' | 'data')
        }
        className='w-full'
      >
        <div className='mb-4 px-4'>
          <TabsList className='h-auto justify-start rounded-none bg-transparent p-0'>
            {hasChartTab ? (
              <TabsTrigger
                value='chart'
                className='mr-8 rounded-none border-b-[2px] border-transparent bg-transparent px-0 pb-3 pt-4 text-[16px] text-[#5F6873] shadow-none hover:text-[#165DFF] data-[state=active]:border-[#165DFF] data-[state=active]:bg-transparent data-[state=active]:text-[#165DFF] data-[state=active]:shadow-none dark:bg-transparent dark:text-white/60 dark:hover:text-white dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#6EA8FF]'
              >
                {t('chatChart.tabs.chart')}
              </TabsTrigger>
            ) : null}
            {hasSqlTab ? (
              <TabsTrigger
                value='sql'
                className='mr-8 rounded-none border-b-[2px] border-transparent bg-transparent px-0 pb-3 pt-4 text-[16px] text-[#5F6873] shadow-none hover:text-[#165DFF] data-[state=active]:border-[#165DFF] data-[state=active]:bg-transparent data-[state=active]:text-[#165DFF] data-[state=active]:shadow-none dark:bg-transparent dark:text-white/60 dark:hover:text-white dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#6EA8FF]'
              >
                {t('chatChart.tabs.sql')}
              </TabsTrigger>
            ) : null}
            {hasDataTab ? (
              <TabsTrigger
                value='data'
                className='mr-8 rounded-none border-b-[2px] border-transparent bg-transparent px-0 pb-3 pt-4 text-[16px] text-[#5F6873] shadow-none hover:text-[#165DFF] data-[state=active]:border-[#165DFF] data-[state=active]:bg-transparent data-[state=active]:text-[#165DFF] data-[state=active]:shadow-none dark:bg-transparent dark:text-white/60 dark:hover:text-white dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#6EA8FF]'
              >
                {t('chatChart.tabs.data')}
              </TabsTrigger>
            ) : null}
          </TabsList>
        </div>

        {hasChartTab ? (
          <TabsContent value='chart' className='m-0'>
            <QueryResultChartSection
              model={model}
              selectedChartKey={selectedChartKey}
              onSelectChartKey={onSelectChartKey}
            />
          </TabsContent>
        ) : null}

        {hasSqlTab ? (
          <TabsContent value='sql' className='m-0 px-4'>
            <div className='p-4'>
              <CodeBlock
                language='sql'
                value={formattedSql}
                wrapLongLines={false}
              />
            </div>
          </TabsContent>
        ) : null}

        {hasDataTab ? (
          <TabsContent value='data' className='m-0 px-4'>
            <div className='h-[360px] p-4'>
              <Table<ChartTableRow>
                data={tableRows}
                columns={tableColumns}
                boxClassName='h-full'
              />
            </div>
          </TabsContent>
        ) : null}

      </Tabs>
      {model.summary ? (
        <div className='mt-4 px-4 text-[14px] leading-6 text-[#5F6873] dark:text-white/70'>
          {model.summary}
        </div>
      ) : null}
    </div>
  )
}

function DashboardView({
  model,
  activeTab,
  onTabChange,
}: {
  model: NormalizedChatChart
  activeTab: 'chart' | 'sql' | 'data'
  onTabChange: (value: 'chart' | 'sql' | 'data') => void
}) {
  const { t } = useTranslation('flow')
  const hasSqlTab = Boolean(model.sql)
  const hasDataTab = Boolean(model.tableRows.length)
  const shouldShowTabsOnly = hasSqlTab || hasDataTab
  const hasHeader = Boolean(
    model.title || model.summary || model.downloads.length
  )
  const tableRows = useMemo(
    () => buildTableRows(model.tableRows),
    [model.tableRows]
  )
  const tableColumns = useMemo(
    () => buildTableColumns(model.tableColumns),
    [model.tableColumns]
  )
  const formattedSql = useMemo(
    () => formatSqlForDisplay(model.sql || ''),
    [model.sql]
  )

  const handleDownloadLink = (url: string) => {
    const link = document.createElement('a')
    link.href = url
    link.target = '_blank'
    link.rel = 'noreferrer'
    link.click()
  }

  return (
    <div className='space-y-4'>
      {!shouldShowTabsOnly || hasHeader ? (
        <div className='overflow-hidden rounded-2xl border border-black/6 bg-white/80 shadow-sm dark:border-white/10 dark:bg-[#26282d]'>
          {hasHeader ? (
            <div className='border-b border-black/6 px-4 py-4 dark:border-white/10'>
              <div className='flex flex-wrap items-start justify-between gap-3'>
                {/* <div className='space-y-1'>
                  {model.title ? (
                    <h3 className='text-[18px] font-semibold text-[#111827] dark:text-white'>
                      {model.title}
                    </h3>
                  ) : null}
                  {model.summary ? (
                    <p className='text-[14px] leading-6 text-[#667085] dark:text-white/60'>
                      {model.summary}
                    </p>
                  ) : null}
                </div> */}

                {model.downloads.length > 0 ? (
                  <div className='flex flex-wrap items-center gap-2'>
                    {model.downloads.map((item) => (
                      <Button
                        key={item.key}
                        variant='ghost'
                        size='sm'
                        onClick={() => handleDownloadLink(item.url)}
                      >
                        {item.label}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {!shouldShowTabsOnly ? (
            <div
              className='grid grid-cols-1 p-4 md:grid-cols-12'
              style={{ gap: `${model.layoutGap}px` }}
            >
              {model.dashboardWidgets.map((widget) => (
                <div
                  key={widget.id}
                  className={getDashboardSpanClass(
                    widget.span,
                    model.layoutColumns
                  )}
                >
                  {widget.widgetType === 'chart' ? (
                    <DashboardChartWidgetCard widget={widget} />
                  ) : null}
                  {widget.widgetType === 'metric' ? (
                    <DashboardMetricWidgetCard widget={widget} />
                  ) : null}
                  {widget.widgetType === 'table' ? (
                    <DashboardTableWidgetCard widget={widget} />
                  ) : null}
                  {widget.widgetType === 'text' ? (
                    <DashboardTextWidgetCard widget={widget} />
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}

      {hasSqlTab || hasDataTab ? (
        <div className='overflow-hidden rounded-2xl border border-black/6 bg-white/80 shadow-sm dark:border-white/10 dark:bg-[#26282d]'>
          <Tabs
            value={activeTab}
            onValueChange={(value) =>
              onTabChange(value as 'chart' | 'sql' | 'data')
            }
            className='w-full'
          >
            <div className='border-b border-black/6 px-4 dark:border-white/10'>
              <TabsList className='h-auto justify-start rounded-none bg-transparent p-0'>
                {hasSqlTab ? (
                  <TabsTrigger
                    value='sql'
                    className='mr-8 rounded-none border-b-[2px] border-transparent bg-transparent px-0 pb-3 pt-4 text-[16px] font-medium text-[#667085] shadow-none hover:text-[#165DFF] data-[state=active]:border-[#165DFF] data-[state=active]:bg-transparent data-[state=active]:text-[#165DFF] data-[state=active]:shadow-none dark:bg-transparent dark:text-white/60 dark:hover:text-white dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#6EA8FF]'
                  >
                    {t('chatChart.tabs.sql')}
                  </TabsTrigger>
                ) : null}
                {hasDataTab ? (
                  <TabsTrigger
                    value='data'
                    className='mr-8 rounded-none border-b-[2px] border-transparent bg-transparent px-0 pb-3 pt-4 text-[16px] font-medium text-[#667085] shadow-none hover:text-[#165DFF] data-[state=active]:border-[#165DFF] data-[state=active]:bg-transparent data-[state=active]:text-[#165DFF] data-[state=active]:shadow-none dark:bg-transparent dark:text-white/60 dark:hover:text-white dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#6EA8FF]'
                  >
                    {t('chatChart.tabs.data')}
                  </TabsTrigger>
                ) : null}
              </TabsList>
            </div>

            {hasSqlTab ? (
              <TabsContent value='sql' className='m-0 px-3 py-3'>
                <CodeBlock
                  language='sql'
                  value={formattedSql}
                  wrapLongLines={false}
                />
              </TabsContent>
            ) : null}

            {hasDataTab ? (
              <TabsContent value='data' className='m-0 px-3 py-3'>
                <div className='h-[360px]'>
                  <Table<ChartTableRow>
                    data={tableRows}
                    columns={tableColumns}
                    boxClassName='h-full'
                  />
                </div>
              </TabsContent>
            ) : null}
          </Tabs>
        </div>
      ) : null}
    </div>
  )
}

export default function ChatChartCard({ chart }: ChatChartCardProps) {
  const model = useMemo(() => normalizeChatChart(chart ?? null), [chart])
  const [activeTab, setActiveTab] = useState<'chart' | 'sql' | 'data'>('chart')
  const [selectedChartKey, setSelectedChartKey] = useState('')

  useEffect(() => {
    if (!model) return

    if (model.mode === 'dashboard') {
      const nextActiveTab =
        (model.activeTab === 'sql' && model.sql) ||
        (model.activeTab === 'data' && model.tableRows.length > 0)
          ? model.activeTab
          : model.sql
            ? 'sql'
            : 'data'
      setActiveTab(nextActiveTab)
      setSelectedChartKey(model.selectedChartKey)
      return
    }

    setActiveTab(model.activeTab)
    setSelectedChartKey(model.selectedChartKey)
  }, [model])

  if (!model) return null

  return model.mode === 'dashboard' ? (
    <DashboardView
      model={model}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    />
  ) : (
    <QueryResultView
      model={model}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      selectedChartKey={selectedChartKey}
      onSelectChartKey={setSelectedChartKey}
    />
  )
}
