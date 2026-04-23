import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Button,
  cn,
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
import { Download, DownloadIcon } from 'lucide-react'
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
import TableBlock from '@/components/markdown/table-block'
import { findChartSvgElement, getSvgExportSize } from './chart-export'
import { normalizeChatChart } from './chart-utils'
import { formatSqlForDisplay } from './sql-utils'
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
import SectionTitle from '@gce/ui/custom/section-title'

type ChatChartCardProps = {
  chart: ChatChartPayload | null | undefined
  hideDetails?: boolean
  hideTabBar?: boolean
  dashboardRowChart?: boolean
}

type ChartTableRow = Record<string, string | number | null>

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
const CHAT_CHART_SURFACE_CLASS =
  'mt-4 overflow-hidden rounded-[8px]'
const CHAT_CHART_WIDGET_CLASS =
  'overflow-hidden rounded-lg  bg-white shadow-[0_6px_18px_rgba(15,23,42,0.04)] dark:border-white/10 dark:bg-[#262a31] dark:shadow-none'
const CHAT_CHART_TITLE_CLASS =
  'text-[15px] font-semibold leading-6 text-[#111827] dark:text-white  truncate '
const CHAT_CHART_DESCRIPTION_CLASS =
  'mt-1 text-[13px] leading-5 text-[#667085] dark:text-white/60  truncate '
const CHAT_CHART_TAB_CLASS =
  'mr-7 rounded-none border-b-[2px] border-transparent bg-transparent px-0 pt-3 pb-2 text-[14px] font-medium text-[#667085] shadow-none data-[state=active]:border-[#2F6BFF] data-[state=active]:bg-transparent data-[state=active]:text-[#2F6BFF] data-[state=active]:shadow-none dark:bg-transparent dark:text-white/60 dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-[#6EA8FF]'
const CHART_PANEL_CLASS =
  'h-[300px] w-full sm:h-[340px] [&_.recharts-surface:focus]:outline-none [&_.recharts-surface:focus-visible]:outline-none [&_canvas:focus]:outline-none [&_canvas:focus-visible]:outline-none [&_svg:focus]:outline-none [&_svg:focus-visible]:outline-none'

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

const formatTableCellValue = (value: unknown) =>
  value === null || typeof value === 'undefined' || value === ''
    ? '-'
    : String(value)

function ChartTableBlock({
  columns,
  rows,
  className,
  title = ''
}: {
  columns: NormalizedChartTableColumn[]
  rows: ChartTableRow[]
  className?: string
  title?: string
}) {
  const tableBlockRef = useRef<any>(null)
  const { t } = useTranslation()
  const handleExport = () => {
    tableBlockRef.current?.handleExport?.()
  }
  return (
    <div className={cn('', className)}>
      {title && <div className='flex items-center justify-between gap-3 border-b border-[#EEF1F6] px-4 py-3 dark:border-white/10'>
        <SectionTitle title={title} className={cn(CHAT_CHART_TITLE_CLASS, 'mb-0!')} />
        <Button
          variant='ghost'
          size='icon'
          onClick={handleExport}
          aria-label={t('chatChart.download')}
            className="code-block-modal-button"
        >
          <DownloadIcon size={16} />
        </Button>
      </div>}

      <TableBlock ref={tableBlockRef} hideDownload={Boolean(title)} title={title || ''} className='w-full border-separate border-spacing-0 text-sm'>
        <thead className=' mt-3'>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                className='border-b border-[#E5EAF3] px-4! py-2.5 text-left text-[13px] font-medium text-[#344054] dark:border-white/10 dark:text-white/80'
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={`row-${rowIndex}`}
              className='odd:bg-white even:bg-[#F8FAFD] dark:odd:bg-transparent dark:even:bg-white/5'
            >
              {columns.map((column) => (
                <td
                  key={`${rowIndex}-${column.key}`}
                  className='max-w-[320px] border-b border-[#EEF1F6] px-4! py-2.5 align-top text-[13px] leading-5 text-[#475467] dark:border-white/10 dark:text-white/70'
                >
                  {formatTableCellValue(row[column.key])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </TableBlock>
    </div>
  )
}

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
      <div ref={chartHostRef} className={CHART_PANEL_CLASS}>
        <ResponsiveContainer width='100%' height='100%'>
          <PieChart>
            <Tooltip
              contentStyle={{
                borderRadius: 8,
                borderColor: '#E5EAF3',
                boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
              }}
            />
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
    <div ref={chartHostRef} className={CHART_PANEL_CLASS}>
      <ResponsiveContainer width='100%' height='100%'>
        <ChartComponent
          data={cartesianData}
          margin={{ top: 20, right: 16, left: 8, bottom: 8 }}
        >
          <CartesianGrid
            strokeDasharray='3 3'
            vertical={false}
            stroke='#E7ECF3'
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
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              borderColor: '#E5EAF3',
              boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
            }}
          />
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
  const { t } = useTranslation()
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
    <>
      <div className='flex items-center justify-between gap-3 border-b border-[#EEF1F6] px-4 py-3 dark:border-white/10'>
        <div className='flex items-center gap-2'>
          {useVisualizationSelector ? (
            <Select
              value={selectedChartKey}
              onValueChange={(value) => onSelectChartKey(value)}
            >
              <SelectTrigger className='w-52'>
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
              <SelectTrigger className='w-44'>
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
                variant='ghost'
                size='sm'
                onClick={() => handleDownloadLink(item.url)}
              >
                {item.label}
              </Button>
            ))
          ) : (
            <Button
              variant='ghost'
              size='icon'
              onClick={handleExportPng}
              aria-label={t('chatChart.download')}
              className="code-block-modal-button"
            >
              <DownloadIcon size={16} />
            </Button>
          )}
        </div>
      </div>

      <div className='px-4 py-4'>
        <ChartPanel
          chart={selectedChart}
          viewType={viewType}
          chartHostRef={chartHostRef}
        />
      </div>
    </>
  )
}

function DashboardChartWidgetCard({
  widget,
}: {
  widget: NormalizedDashboardChartWidget
}) {
  const { t } = useTranslation()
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
    <div className={CHAT_CHART_WIDGET_CLASS}>
      <div className='flex items-center justify-between gap-3 border-b border-[#EEF1F6] px-4 py-3 dark:border-white/10'>
        <div className='space-y-1 flex-1 overflow-hidden'>
          {widget.title ? (
            <SectionTitle className={cn(CHAT_CHART_TITLE_CLASS, 'mb-0!')}>{widget.title}</SectionTitle>
          ) : null}
          {widget.description ? (
            <p className={CHAT_CHART_DESCRIPTION_CLASS}>{widget.description}</p>
          ) : null}
        </div>

        <div className='flex items-center gap-2'>
          <Select
            value={viewType}
            onValueChange={(value) => setViewType(value as ChatChartViewType)}
          >
            <SelectTrigger className='w-26'>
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
              className="code-block-modal-button"
          >
            <DownloadIcon size={16} />
          </Button>
        </div>
      </div>

      <div className='px-4 py-3'>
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
    <div
      className={`${CHAT_CHART_WIDGET_CLASS} flex h-full flex-col justify-between px-4 py-4`}
    >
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

      <div className='mt-5 text-[30px] leading-none font-semibold tracking-tight text-[#111827] dark:text-white'>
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
  return (
    <div className={CHAT_CHART_WIDGET_CLASS}>
      {/* {(widget.title || widget.description) && (
        <div className='border-b border-[#EEF1F6] px-4 py-3 dark:border-white/10'>
          {widget.title ? <h4 className={CHAT_CHART_TITLE_CLASS}>{widget.title}</h4> : null}
          {widget.description ? <p className={CHAT_CHART_DESCRIPTION_CLASS}>{widget.description}</p> : null}
        </div>
      )} */}

      <ChartTableBlock
        columns={widget.columns}
        rows={widget.rows}
        title={widget.title || ''}
        className='max-h-[320px]'
      />
    </div>
  )
}

function DashboardTextWidgetCard({
  widget,
}: {
  widget: NormalizedDashboardTextWidget
}) {
  return (
    <div className={`${CHAT_CHART_WIDGET_CLASS} px-4 py-4`}>
      {widget.title ? (
        <h4 className={CHAT_CHART_TITLE_CLASS}>{widget.title}</h4>
      ) : null}
      {widget.description ? (
        <p className={CHAT_CHART_DESCRIPTION_CLASS}>{widget.description}</p>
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
  hideDetails,
  hideTabBar,
}: {
  model: NormalizedChatChart
  activeTab: 'chart' | 'sql' | 'data'
  onTabChange: (value: 'chart' | 'sql' | 'data') => void
  selectedChartKey: string
  onSelectChartKey: (value: string) => void
  hideDetails?: boolean
  hideTabBar?: boolean
}) {
  const { t } = useTranslation()
  const hasChartTab = model.chartItems.some((item) => Boolean(item.chart))
  const hasSqlTab = !hideDetails && Boolean(model.sql)
  const hasDataTab = !hideDetails && Boolean(model.tableRows.length)
  const formattedSql = useMemo(
    () => formatSqlForDisplay(model.sql || ''),
    [model.sql]
  )
  return (
    <div className={cn(CHAT_CHART_SURFACE_CLASS, CHAT_CHART_WIDGET_CLASS)}>
      {/* {hasHeader ? (
        <div className='border-b border-[#EEF1F6] px-4 py-3 dark:border-white/10'>
          {model.title ? (
            <h3 className='text-[16px] leading-6 font-semibold text-[#111827] dark:text-white'>
              {model.title}
            </h3>
          ) : null}
          {model.summary ? (
            <p className='mt-1 text-[13px] leading-5 text-[#667085] dark:text-white/60'>
              {model.summary}
            </p>
          ) : null}
        </div>
      ) : null}
      */}

      {hideTabBar ? (
        hasChartTab ? (
          <QueryResultChartSection
            model={model}
            selectedChartKey={selectedChartKey}
            onSelectChartKey={onSelectChartKey}
          />
        ) : null
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={(value) =>
            onTabChange(value as 'chart' | 'sql' | 'data')
          }
          className='w-full'
        >
          <div className='px-4'>
            <TabsList className='h-auto justify-start rounded-none bg-transparent dark:bg-transparent p-0'>
              {hasChartTab ? (
                <TabsTrigger value='chart' className={CHAT_CHART_TAB_CLASS}>
                  {t('chatChart.tabs.chart')}
                </TabsTrigger>
              ) : null}
              {hasSqlTab ? (
                <TabsTrigger value='sql' className={CHAT_CHART_TAB_CLASS}>
                  {t('chatChart.tabs.sql')}
                </TabsTrigger>
              ) : null}
              {hasDataTab ? (
                <TabsTrigger value='data' className={CHAT_CHART_TAB_CLASS}>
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
            <TabsContent value='sql' className='m-0 px-3 py-3'>
              <CodeBlock
                language='sql'
                value={formattedSql}
              // wrapLongLines={false}
              />
            </TabsContent>
          ) : null}

          {hasDataTab ? (
            <TabsContent value='data' className='m-0 px-3 py-3'>
              <ChartTableBlock
                columns={model.tableColumns}
                rows={model.tableRows}
                title={model?.title || ''}
                className='max-h-[360px] w-full'
              />
            </TabsContent>
          ) : null}
        </Tabs>
      )}
    </div>
  )
}

function DashboardView({
  model,
  activeTab,
  onTabChange,
  hideDetails,
  dashboardRowChart = false
}: {
  model: NormalizedChatChart
  activeTab: 'chart' | 'sql' | 'data'
  onTabChange: (value: 'chart' | 'sql' | 'data') => void
  hideDetails?: boolean
  dashboardRowChart?: boolean;
}) {
  const { t } = useTranslation()
  const hasSqlTab = Boolean(model.sql)
  const hasDataTab = Boolean(model.tableRows.length)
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
      <div className={CHAT_CHART_SURFACE_CLASS}>
        {/* {hasHeader ? (
          <div className='border-b border-[#EEF1F6] px-4 py-3 dark:border-white/10'>
            <div className='flex flex-wrap items-start justify-between gap-3'>
              <div className='min-w-0 flex-1'>
                {model.title ? (
                  <h3 className='text-[16px] leading-6 font-semibold text-[#111827] dark:text-white'>
                    {model.title}
                  </h3>
                ) : null}
                {model.summary ? (
                  <p className='mt-1 text-[13px] leading-5 text-[#667085] dark:text-white/60'>
                    {model.summary}
                  </p>
                ) : null}
              </div>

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
        */}

        <div
          className={cn('grid grid-cols-1 md:grid-cols-12', dashboardRowChart && 'md:grid-cols-1')}
          style={{ gap: `${model.layoutGap}px` }}
        >
          {model.dashboardWidgets.map((widget) => (
            <div
              key={widget.id}
              className={cn(getDashboardSpanClass(
                widget.span,
                model.layoutColumns
              ), dashboardRowChart ? 'md:col-span-24' : '')}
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
      </div>

      {!hideDetails && (hasSqlTab || hasDataTab) ? (
        <div className={CHAT_CHART_SURFACE_CLASS}>
          <Tabs
            value={activeTab}
            onValueChange={(value) =>
              onTabChange(value as 'chart' | 'sql' | 'data')
            }
            className='w-full'
          >
            <div className='px-4'>
              <TabsList className='h-auto justify-start rounded-none bg-transparent p-0'>
                {hasSqlTab ? (
                  <TabsTrigger value='sql' className={CHAT_CHART_TAB_CLASS}>
                    {t('chatChart.tabs.sql')}
                  </TabsTrigger>
                ) : null}
                {hasDataTab ? (
                  <TabsTrigger value='data' className={CHAT_CHART_TAB_CLASS}>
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
                // wrapLongLines={false}
                />
              </TabsContent>
            ) : null}

            {hasDataTab ? (
              <TabsContent value='data' className='m-0 px-3 py-3'>
                <ChartTableBlock
                  columns={model.tableColumns}
                  rows={model.tableRows}
                  title={model?.title || ''}
                  className='max-h-[360px]'
                />
              </TabsContent>
            ) : null}
          </Tabs>
        </div>
      ) : null}
    </div>
  )
}

export default function ChatChartCard({
  chart,
  hideDetails = false,
  hideTabBar = false,
  dashboardRowChart = false,
}: ChatChartCardProps) {
  const model = useMemo(() => normalizeChatChart(chart ?? null), [chart])
  const [activeTab, setActiveTab] = useState<'chart' | 'sql' | 'data'>('chart')
  const [selectedChartKey, setSelectedChartKey] = useState('')

  useEffect(() => {
    if (!model) return

    if (model.mode === 'dashboard') {
      setActiveTab(model.sql ? 'sql' : 'data')
      setSelectedChartKey(model.selectedChartKey)
      return
    }

    setActiveTab(model.activeTab)
    setSelectedChartKey(model.selectedChartKey)
  }, [model, hideTabBar])

  if (!model) return null
  return model.mode === 'dashboard' ? (
    <DashboardView
      model={model}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      hideDetails={hideDetails}
      dashboardRowChart={dashboardRowChart}
    />
  ) : (
    <QueryResultView
      model={model}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      selectedChartKey={selectedChartKey}
      onSelectChartKey={setSelectedChartKey}
      hideDetails={hideDetails}
      hideTabBar={hideTabBar}
    />
  )
}
