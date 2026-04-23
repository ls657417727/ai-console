export type ChatChartViewType = 'bar' | 'line' | 'pie'

export type ChatChartCellValue = string | number | null

export type ChatChartTableRow = Record<string, ChatChartCellValue>

export type ChatChartDataset = {
  columns?: string[]
  rows?: ChatChartTableRow[]
}

export type ChatChartSelectorOption = {
  key?: string
  label?: string
}

export type ChatChartSelector = {
  mode?: string
  selected_chart_key?: string
  options?: ChatChartSelectorOption[]
}

export type ChatChartColumn =
  | string
  | {
      key?: string
      title?: string
    }

export type ChatChartDownload = {
  key?: string
  label?: string
  url?: string
}

export type ChatChartTableData = {
  columns?: ChatChartColumn[] | null
  rows?: ChatChartTableRow[] | null
}

export type ChatChartLayout = {
  columns?: number | null
  gap?: number | null
}

export type ChatChartItem = {
  key?: string
  render_type?: string
  chart_type?: string
  title?: string
  description?: string
  options?: Record<string, unknown> | string | null
  dataset?: ChatChartDataset | null
  columns?: string[]
  rows?: ChatChartTableRow[]
  sql?: string | null
}

export type ChatChartDashboardWidget = {
  id?: string
  widget_type?: string
  title?: string
  description?: string
  span?: number | null
  value?: ChatChartCellValue
  text?: string | null
  content?: string | null
  chart?: ChatChartItem | null
  table?: ChatChartTableData | null
  data?: ChatChartTableData | null
  columns?: ChatChartColumn[] | null
  rows?: ChatChartTableRow[] | null
}

export type ChatChartPayload = ChatChartItem & {
  type?: string
  title?: string
  summary?: string
  layout?: ChatChartLayout | null
  widgets?: ChatChartDashboardWidget[] | null
  active_tab?: string
  tabs?: {
    chart?: {
      selector?: ChatChartSelector | null
      charts?: ChatChartItem[] | null
    } | null
    sql?: {
      text?: string | null
      dialect?: string | null
    } | null
    data?: {
      columns?: ChatChartColumn[] | null
      rows?: ChatChartTableRow[] | null
      total?: number | null
    } | null
    downloads?: ChatChartDownload[] | null
  } | null
  downloads?: ChatChartDownload[] | null
}

export type NormalizedChatChartMeasure = {
  key: string
  label: string
  values: number[]
}

export type NormalizedChartTableColumn = {
  key: string
  title: string
}

export type NormalizedChatChartContent = {
  defaultView: ChatChartViewType
  title: string
  description: string
  categoryKey: string
  categoryLabel: string
  categories: string[]
  measures: NormalizedChatChartMeasure[]
  sourceOptions: Record<string, unknown>
}

export type NormalizedChatChartItem = {
  key: string
  label: string
  chart: NormalizedChatChartContent | null
}

export type NormalizedChatChartDownload = {
  key: string
  label: string
  url: string
}

export type NormalizedDashboardWidgetBase = {
  id: string
  title: string
  description: string
  span: number
}

export type NormalizedDashboardMetricWidget = NormalizedDashboardWidgetBase & {
  widgetType: 'metric'
  value: string
}

export type NormalizedDashboardChartWidget = NormalizedDashboardWidgetBase & {
  widgetType: 'chart'
  chart: NormalizedChatChartContent
}

export type NormalizedDashboardTableWidget = NormalizedDashboardWidgetBase & {
  widgetType: 'table'
  columns: NormalizedChartTableColumn[]
  rows: ChatChartTableRow[]
}

export type NormalizedDashboardTextWidget = NormalizedDashboardWidgetBase & {
  widgetType: 'text'
  text: string
}

export type NormalizedDashboardWidget =
  | NormalizedDashboardMetricWidget
  | NormalizedDashboardChartWidget
  | NormalizedDashboardTableWidget
  | NormalizedDashboardTextWidget

export type NormalizedChatChart = {
  mode: 'query_result' | 'dashboard'
  title: string
  summary: string
  layoutColumns: number
  layoutGap: number
  activeTab: 'chart' | 'sql' | 'data'
  selectorMode: string
  chartItems: NormalizedChatChartItem[]
  selectedChartKey: string
  sql: string
  sqlDialect: string
  tableColumns: NormalizedChartTableColumn[]
  tableRows: ChatChartTableRow[]
  downloads: NormalizedChatChartDownload[]
  dashboardWidgets: NormalizedDashboardWidget[]
}
