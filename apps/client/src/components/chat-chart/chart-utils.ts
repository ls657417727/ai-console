import type {
  ChatChartColumn,
  ChatChartDashboardWidget,
  ChatChartItem,
  ChatChartPayload,
  ChatChartTableData,
  ChatChartTableRow,
  ChatChartViewType,
  NormalizedChartTableColumn,
  NormalizedChatChart,
  NormalizedChatChartContent,
  NormalizedChatChartDownload,
  NormalizedDashboardChartWidget,
  NormalizedDashboardMetricWidget,
  NormalizedDashboardTableWidget,
  NormalizedDashboardTextWidget,
  NormalizedChatChartItem,
  NormalizedChatChartMeasure,
} from './types'

const SUPPORTED_VIEW_TYPES: ChatChartViewType[] = ['bar', 'line', 'pie']
const DEFAULT_DASHBOARD_COLUMNS = 12
const DEFAULT_DASHBOARD_GAP = 16

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)

const isSupportedViewType = (value: unknown): value is ChatChartViewType =>
  typeof value === 'string' &&
  SUPPORTED_VIEW_TYPES.includes(value as ChatChartViewType)

const normalizeString = (value: unknown): string =>
  typeof value === 'string' ? value.trim() : ''

const normalizePositiveNumber = (value: unknown): number | null => {
  if (typeof value === 'number') {
    return Number.isFinite(value) && value > 0 ? value : null
  }
  if (typeof value === 'string') {
    const normalized = value.trim()
    if (!normalized) return null
    const parsed = Number(normalized)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null
  }
  return null
}

const parseMaybeJsonRecord = (
  value: unknown
): Record<string, unknown> | null => {
  if (isRecord(value)) return value
  if (typeof value !== 'string') return null
  const normalized = value.trim()
  if (!normalized) return null
  try {
    const parsed = JSON.parse(normalized) as unknown
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

const toNumericValue = (value: unknown): number | null => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === 'string') {
    const normalized = value.trim().replace(/,/g, '')
    if (!normalized) return null
    const parsed = Number(normalized)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

const toCellValue = (value: unknown): string | number | null => {
  if (value === null || typeof value === 'undefined') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') return value
  return String(value)
}

const parseOptions = (
  options: ChatChartPayload['options']
): Record<string, unknown> | null => {
  if (isRecord(options)) return options
  if (typeof options !== 'string') return null
  const normalized = options.trim()
  if (!normalized) return null
  try {
    const parsed = JSON.parse(normalized) as unknown
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

const normalizeRowsWithColumns = (
  columns: string[],
  rows: unknown[]
): { columns: string[]; rows: ChatChartTableRow[] } | null => {
  if (!columns.length || !rows.length) return null
  const normalizedRows = rows
    .map((row) => {
      if (!isRecord(row)) return null
      const nextRow: ChatChartTableRow = {}
      columns.forEach((column) => {
        nextRow[column] = toCellValue(row[column])
      })
      return nextRow
    })
    .filter((row): row is ChatChartTableRow => Boolean(row))

  if (!normalizedRows.length) return null
  return {
    columns,
    rows: normalizedRows,
  }
}

const extractColumnsFromRows = (
  rows: Array<Record<string, unknown>>
): string[] => {
  const seen = new Set<string>()
  rows.forEach((row) => {
    Object.keys(row).forEach((key) => {
      if (!seen.has(key)) seen.add(key)
    })
  })
  return [...seen]
}

const normalizeTopLevelDataset = (
  payload: ChatChartItem
): { columns: string[]; rows: ChatChartTableRow[] } | null => {
  if (payload.dataset?.rows?.length) {
    const columns = Array.isArray(payload.dataset.columns)
      ? payload.dataset.columns.filter(Boolean)
      : extractColumnsFromRows(payload.dataset.rows)
    return normalizeRowsWithColumns(columns, payload.dataset.rows)
  }

  if (Array.isArray(payload.rows) && payload.rows.length) {
    const columns = Array.isArray(payload.columns)
      ? payload.columns.filter(Boolean)
      : extractColumnsFromRows(payload.rows)
    return normalizeRowsWithColumns(columns, payload.rows)
  }

  return null
}

const normalizeOptionsDataset = (
  options: Record<string, unknown>
): { columns: string[]; rows: ChatChartTableRow[] } | null => {
  const dataset = options.dataset
  if (!isRecord(dataset)) return null
  const source = dataset.source
  if (!Array.isArray(source) || source.length === 0) return null

  if (source.every((item) => isRecord(item))) {
    const rows = source as Array<Record<string, unknown>>
    const columns = extractColumnsFromRows(rows)
    return normalizeRowsWithColumns(columns, rows)
  }

  if (source.every((item) => Array.isArray(item))) {
    const rows = source as unknown[][]
    const header = rows[0]
    if (!Array.isArray(header) || header.length === 0) return null
    const columns = header.map((item, index) => {
      const text = normalizeString(item)
      return text || `column_${index + 1}`
    })
    const dataRows = rows.slice(1).map((row) => {
      const nextRow: ChatChartTableRow = {}
      columns.forEach((column, index) => {
        nextRow[column] = toCellValue(row[index])
      })
      return nextRow
    })
    return dataRows.length
      ? {
          columns,
          rows: dataRows,
        }
      : null
  }

  return null
}

const normalizeAxisSeriesData = (
  options: Record<string, unknown>
): { columns: string[]; rows: ChatChartTableRow[] } | null => {
  const rawXAxis = Array.isArray(options.xAxis)
    ? options.xAxis[0]
    : options.xAxis
  const xAxis = isRecord(rawXAxis) ? rawXAxis : null
  const categories = Array.isArray(xAxis?.data)
    ? xAxis.data.map((item) => normalizeString(item) || String(item))
    : []
  const rawSeries = Array.isArray(options.series)
    ? options.series
    : isRecord(options.series)
      ? [options.series]
      : []

  const series = rawSeries.filter((item): item is Record<string, unknown> =>
    isRecord(item)
  )
  if (!series.length) return null

  const nonPieSeries = series.filter((item) => item.type !== 'pie')
  if (!nonPieSeries.length) return null

  const rowCount =
    categories.length ||
    Math.max(
      ...nonPieSeries.map((item) =>
        Array.isArray(item.data) ? item.data.length : 0
      ),
      0
    )
  if (!rowCount) return null

  const categoryLabel = normalizeString(xAxis?.name) || 'category'
  const columns = [categoryLabel]
  const rows: ChatChartTableRow[] = Array.from(
    { length: rowCount },
    (_, index) => ({
      [categoryLabel]: categories[index] || String(index + 1),
    })
  )

  nonPieSeries.forEach((item, index) => {
    const label = normalizeString(item.name) || `series_${index + 1}`
    columns.push(label)
    const data = Array.isArray(item.data) ? item.data : []
    rows.forEach((row, rowIndex) => {
      row[label] = toCellValue(data[rowIndex])
    })
  })

  return { columns, rows }
}

const normalizePieSeriesData = (
  options: Record<string, unknown>
): { columns: string[]; rows: ChatChartTableRow[] } | null => {
  const rawSeries = Array.isArray(options.series)
    ? options.series
    : isRecord(options.series)
      ? [options.series]
      : []

  const pieSeries = rawSeries.find(
    (item) => isRecord(item) && item.type === 'pie' && Array.isArray(item.data)
  ) as Record<string, unknown> | undefined

  if (!pieSeries || !Array.isArray(pieSeries.data) || !pieSeries.data.length) {
    return null
  }

  const rows = pieSeries.data
    .map((item, index) => {
      if (isRecord(item)) {
        return {
          name: toCellValue(item.name) ?? `item_${index + 1}`,
          value: toCellValue(item.value),
        } satisfies ChatChartTableRow
      }
      return {
        name: `item_${index + 1}`,
        value: toCellValue(item),
      } satisfies ChatChartTableRow
    })
    .filter((row) => toNumericValue(row.value) !== null)

  if (!rows.length) return null
  return {
    columns: ['name', 'value'],
    rows,
  }
}

const normalizeTableDataFromChart = (
  payload: ChatChartItem,
  options: Record<string, unknown>
): { columns: string[]; rows: ChatChartTableRow[] } | null => {
  return (
    normalizeTopLevelDataset(payload) ||
    normalizeOptionsDataset(options) ||
    normalizeAxisSeriesData(options) ||
    normalizePieSeriesData(options)
  )
}

const normalizeMeasures = (
  columns: string[],
  rows: ChatChartTableRow[]
): {
  categoryKey: string
  categories: string[]
  measures: NormalizedChatChartMeasure[]
} | null => {
  if (!columns.length || !rows.length) return null

  if (columns.length === 1) {
    const measureKey = columns[0]
    const values = rows.map((row) => toNumericValue(row[measureKey]))
    if (values.every((value) => value === null)) return null

    return {
      categoryKey: '__index',
      categories: rows.map((_, index) => String(index + 1)),
      measures: [
        {
          key: measureKey,
          label: measureKey,
          values: values.map((value) => value ?? 0),
        },
      ],
    }
  }

  const [categoryKey, ...candidateMeasureKeys] = columns
  const measures = candidateMeasureKeys
    .map((key) => {
      const values = rows.map((row) => toNumericValue(row[key]))
      if (values.every((value) => value === null)) return null
      return {
        key,
        label: key,
        values: values.map((value) => value ?? 0),
      } satisfies NormalizedChatChartMeasure
    })
    .filter((measure): measure is NormalizedChatChartMeasure =>
      Boolean(measure)
    )

  if (!measures.length) return null

  return {
    categoryKey,
    categories: rows.map((row, index) => {
      const value = row[categoryKey]
      if (typeof value === 'number') return String(value)
      if (typeof value === 'string' && value.trim()) return value
      return String(index + 1)
    }),
    measures,
  }
}

const resolveDefaultView = (
  payload: ChatChartItem,
  options: Record<string, unknown>
): ChatChartViewType => {
  if (isSupportedViewType(payload.chart_type)) return payload.chart_type

  const series = Array.isArray(options.series)
    ? options.series
    : isRecord(options.series)
      ? [options.series]
      : []
  for (const item of series) {
    if (!isRecord(item)) continue
    if (isSupportedViewType(item.type)) return item.type
  }

  return 'line'
}

const normalizeChartContent = (
  payload: ChatChartItem | null | undefined,
  fallbackTableData?: { columns: string[]; rows: ChatChartTableRow[] } | null
): NormalizedChatChartContent | null => {
  if (!payload) return null

  const renderType = normalizeString(payload.render_type)
  if (renderType && renderType !== 'echarts') return null

  const options = parseOptions(payload.options) || {}
  const tableData =
    normalizeTableDataFromChart(payload, options) || fallbackTableData
  if (!tableData) return null

  const measureData = normalizeMeasures(tableData.columns, tableData.rows)
  if (!measureData) return null

  return {
    defaultView: resolveDefaultView(payload, options),
    title: normalizeString(payload.title),
    description: normalizeString(payload.description),
    categoryKey: measureData.categoryKey,
    categoryLabel: measureData.categoryKey,
    categories: measureData.categories,
    measures: measureData.measures,
    sourceOptions: options,
  }
}

const normalizeDataColumns = (
  columns: ChatChartColumn[] | null | undefined,
  rows: ChatChartTableRow[]
): NormalizedChartTableColumn[] => {
  if (Array.isArray(columns) && columns.length > 0) {
    return columns
      .map((column, index) => {
        if (typeof column === 'string') {
          const key = column.trim()
          if (!key) return null
          return { key, title: key }
        }
        const key = normalizeString(column?.key) || `column_${index + 1}`
        const title = normalizeString(column?.title) || key
        return { key, title }
      })
      .filter((column): column is NormalizedChartTableColumn => Boolean(column))
  }

  const inferredColumns = extractColumnsFromRows(rows)
  return inferredColumns.map((key) => ({ key, title: key }))
}

const normalizeTableBlock = (
  source: ChatChartTableData | Record<string, unknown> | null | undefined
): {
  columns: NormalizedChartTableColumn[]
  rows: ChatChartTableRow[]
} | null => {
  if (!isRecord(source)) return null

  const rows = Array.isArray(source.rows)
    ? source.rows.filter((item): item is ChatChartTableRow => isRecord(item))
    : []
  if (!rows.length) return null

  return {
    columns: normalizeDataColumns(
      Array.isArray(source.columns) ? source.columns : null,
      rows
    ),
    rows,
  }
}

const normalizePayloadDataTab = (
  payload: ChatChartPayload
): {
  columns: NormalizedChartTableColumn[]
  rows: ChatChartTableRow[]
} | null => {
  return normalizeTableBlock(payload.tabs?.data)
}

const toChartTableData = (
  dataTab: {
    columns: NormalizedChartTableColumn[]
    rows: ChatChartTableRow[]
  } | null
): { columns: string[]; rows: ChatChartTableRow[] } | null => {
  if (!dataTab) return null

  return {
    columns: dataTab.columns.map((column) => column.key),
    rows: dataTab.rows,
  }
}

const normalizeDataTab = (
  payload: ChatChartPayload,
  selectedChartPayload: ChatChartItem | null
): {
  columns: NormalizedChartTableColumn[]
  rows: ChatChartTableRow[]
} => {
  const payloadDataTab = normalizePayloadDataTab(payload)
  if (payloadDataTab) {
    return payloadDataTab
  }

  if (selectedChartPayload) {
    const tableData = normalizeTableDataFromChart(
      selectedChartPayload,
      parseOptions(selectedChartPayload.options) || {}
    )
    if (tableData) {
      return {
        columns: tableData.columns.map((key) => ({ key, title: key })),
        rows: tableData.rows,
      }
    }
  }

  return {
    columns: [],
    rows: [],
  }
}

const resolveChartMode = (
  payload: ChatChartPayload
): NormalizedChatChart['mode'] => {
  if (normalizeString(payload.type) === 'dashboard') return 'dashboard'
  return Array.isArray(payload.widgets) && payload.widgets.length > 0
    ? 'dashboard'
    : 'query_result'
}

const normalizeDashboardLayout = (
  payload: ChatChartPayload
): {
  columns: number
  gap: number
} => {
  const layout = isRecord(payload.layout) ? payload.layout : null
  const columns = Math.max(
    1,
    Math.round(
      normalizePositiveNumber(layout?.columns) || DEFAULT_DASHBOARD_COLUMNS
    )
  )
  const gap = normalizePositiveNumber(layout?.gap) || DEFAULT_DASHBOARD_GAP

  return {
    columns,
    gap,
  }
}

const normalizeDashboardSpan = (value: unknown, columns: number): number => {
  const span = normalizePositiveNumber(value)
  if (!span) return columns
  return Math.max(1, Math.min(columns, Math.round(span)))
}

const normalizeDashboardValue = (value: unknown): string => {
  const cellValue = toCellValue(value)
  if (cellValue === null) return '--'
  return String(cellValue)
}

const normalizeDashboardText = (widget: ChatChartDashboardWidget): string => {
  return (
    normalizeString(widget.text) ||
    normalizeString(widget.content) ||
    normalizeString(widget.description)
  )
}

const normalizeDashboardWidgetTable = (
  widget: ChatChartDashboardWidget,
  fallbackTable: {
    columns: NormalizedChartTableColumn[]
    rows: ChatChartTableRow[]
  } | null
): {
  columns: NormalizedChartTableColumn[]
  rows: ChatChartTableRow[]
} | null => {
  return (
    normalizeTableBlock(widget.table) ||
    normalizeTableBlock(widget.data) ||
    normalizeTableBlock(widget) ||
    fallbackTable
  )
}

const normalizeDashboardChartPayloads = (
  payload: ChatChartPayload
): ChatChartItem[] => {
  if (!Array.isArray(payload.widgets)) return []

  return payload.widgets
    .filter((item): item is Record<string, unknown> => isRecord(item))
    .map((widget) => {
      if (
        normalizeString(widget.widget_type) !== 'chart' ||
        !isRecord(widget.chart)
      ) {
        return null
      }

      const chart = widget.chart as ChatChartItem
      const nextChart: ChatChartItem = {
        ...chart,
      }
      const key = normalizeString(chart.key) || normalizeString(widget.id)
      const title =
        normalizeString(chart.title) || normalizeString(widget.title)
      const description =
        normalizeString(chart.description) ||
        normalizeString(widget.description)

      if (key) nextChart.key = key
      if (title) nextChart.title = title
      if (description) nextChart.description = description

      return nextChart
    })
    .filter((item): item is ChatChartItem => Boolean(item))
}

const normalizeDashboardWidgets = (
  payload: ChatChartPayload,
  layoutColumns: number,
  fallbackTable: {
    columns: NormalizedChartTableColumn[]
    rows: ChatChartTableRow[]
  } | null
): NormalizedChatChart['dashboardWidgets'] => {
  if (!Array.isArray(payload.widgets)) return []

  const fallbackChartTable = toChartTableData(fallbackTable)

  return payload.widgets
    .filter((item): item is ChatChartDashboardWidget => isRecord(item))
    .map((widget, index) => {
      const widgetType = normalizeString(widget.widget_type)
      const id = normalizeString(widget.id) || `widget_${index + 1}`
      const title = normalizeString(widget.title)
      const description = normalizeString(widget.description)
      const span = normalizeDashboardSpan(widget.span, layoutColumns)

      if (widgetType === 'metric') {
        return {
          id,
          widgetType: 'metric',
          title,
          description,
          span,
          value: normalizeDashboardValue(widget.value),
        } satisfies NormalizedDashboardMetricWidget
      }

      if (widgetType === 'chart' && isRecord(widget.chart)) {
        const chartPayload: ChatChartItem = {
          ...(widget.chart as ChatChartItem),
        }

        if (!normalizeString(chartPayload.key)) {
          chartPayload.key = id
        }
        if (!normalizeString(chartPayload.title) && title) {
          chartPayload.title = title
        }
        if (!normalizeString(chartPayload.description) && description) {
          chartPayload.description = description
        }

        const chart = normalizeChartContent(chartPayload, fallbackChartTable)
        if (!chart) return null

        return {
          id,
          widgetType: 'chart',
          title: title || chart.title,
          description: description || chart.description,
          span,
          chart,
        } satisfies NormalizedDashboardChartWidget
      }

      if (widgetType === 'table') {
        const table = normalizeDashboardWidgetTable(widget, fallbackTable)
        if (!table) return null

        return {
          id,
          widgetType: 'table',
          title,
          description,
          span,
          columns: table.columns,
          rows: table.rows,
        } satisfies NormalizedDashboardTableWidget
      }

      if (widgetType === 'text') {
        const text = normalizeDashboardText(widget)
        if (!text) return null

        return {
          id,
          widgetType: 'text',
          title,
          description,
          span,
          text,
        } satisfies NormalizedDashboardTextWidget
      }

      return null
    })
    .filter(
      (
        item
      ): item is
        | NormalizedDashboardMetricWidget
        | NormalizedDashboardChartWidget
        | NormalizedDashboardTableWidget
        | NormalizedDashboardTextWidget => Boolean(item)
    )
}

const normalizeChartItems = (
  payload: ChatChartPayload
): {
  selectorMode: string
  chartItems: NormalizedChatChartItem[]
  selectedChartKey: string
  selectedChartPayload: ChatChartItem | null
} => {
  const chartTab = isRecord(payload.tabs?.chart) ? payload.tabs?.chart : null
  const selector = isRecord(chartTab?.selector) ? chartTab.selector : null
  const rawCharts = Array.isArray(chartTab?.charts)
    ? chartTab.charts.filter((item): item is ChatChartItem => isRecord(item))
    : []
  const dashboardCharts = normalizeDashboardChartPayloads(payload)
  const selectorOptions = Array.isArray(selector?.options)
    ? selector.options.filter((item): item is Record<string, unknown> =>
        isRecord(item)
      )
    : []
  const fallbackTableData = toChartTableData(normalizePayloadDataTab(payload))

  const chartPayloads =
    rawCharts.length > 0
      ? rawCharts
      : dashboardCharts.length > 0
        ? dashboardCharts
        : fallbackTableData
          ? [payload]
        : payload.tabs
          ? []
          : [payload]

  const normalizedItems = chartPayloads.map((item, index) => {
    const selectorOption = selectorOptions[index]
    const key =
      normalizeString(item.key) ||
      normalizeString(selectorOption?.key) ||
      `chart_${index + 1}`
    const chart = normalizeChartContent(item, fallbackTableData)
    const label =
      normalizeString(selectorOption?.label) ||
      chart?.title ||
      normalizeString(item.title) ||
      normalizeString(item.chart_type) ||
      key
    return {
      key,
      label,
      chart,
    } satisfies NormalizedChatChartItem
  })

  const selectedChartKey =
    normalizeString(selector?.selected_chart_key) ||
    normalizeString(selectorOptions[0]?.key) ||
    normalizedItems[0]?.key ||
    ''

  const selectedItem =
    normalizedItems.find((item) => item.key === selectedChartKey) ||
    normalizedItems[0] ||
    null

  const selectedChartPayload = selectedItem
    ? chartPayloads[
        normalizedItems.findIndex((item) => item.key === selectedItem.key)
      ]
    : null

  return {
    selectorMode: normalizeString(selector?.mode),
    chartItems: normalizedItems,
    selectedChartKey: selectedItem?.key || '',
    selectedChartPayload,
  }
}

const normalizeDownloads = (
  payload: ChatChartPayload
): NormalizedChatChartDownload[] => {
  const rawDownloads = Array.isArray(payload.downloads)
    ? payload.downloads
    : Array.isArray(payload.tabs?.downloads)
      ? payload.tabs.downloads
      : []
  if (!rawDownloads.length) return []
  return rawDownloads
    .map((item, index) => {
      if (!isRecord(item)) return null
      const url = normalizeString(item.url)
      if (!url) return null
      const key = normalizeString(item.key) || `download_${index + 1}`
      const label = normalizeString(item.label) || key
      return { key, label, url }
    })
    .filter((item): item is NormalizedChatChartDownload => Boolean(item))
}

const resolveActiveTab = (
  payload: ChatChartPayload,
  hasChart: boolean,
  hasSql: boolean,
  hasData: boolean
): 'chart' | 'sql' | 'data' => {
  const requested = normalizeString(payload.active_tab)
  if (requested === 'chart' && hasChart) return 'chart'
  if (requested === 'sql' && hasSql) return 'sql'
  if (requested === 'data' && hasData) return 'data'
  if (hasChart) return 'chart'
  if (hasSql) return 'sql'
  return 'data'
}

export const extractChartFromEvent = (
  event: unknown
): ChatChartPayload | null => {
  if (!isRecord(event)) return null

  if (isRecord(event.visualization)) {
    return event.visualization as ChatChartPayload
  }

  if (
    isRecord(event.output_schema) &&
    isRecord(event.output_schema.visualization)
  ) {
    return event.output_schema.visualization as ChatChartPayload
  }

  const extra = parseMaybeJsonRecord(event.extra)
  if (isRecord(extra?.visualization)) {
    return extra.visualization as ChatChartPayload
  }

  if (isRecord(event.output_schema)) {
    const outputExtra = parseMaybeJsonRecord(event.output_schema.extra)
    if (isRecord(outputExtra?.visualization)) {
      return outputExtra.visualization as ChatChartPayload
    }
  }

  if (isRecord(event.chart)) {
    return event.chart as ChatChartPayload
  }

  if (isRecord(event.output_schema) && isRecord(event.output_schema.chart)) {
    return event.output_schema.chart as ChatChartPayload
  }

  if (isRecord(event.data)) {
    return extractChartFromEvent(event.data)
  }

  return null
}

export const normalizeChatChart = (
  payload: ChatChartPayload | null | undefined
): NormalizedChatChart | null => {
  if (!payload) return null

  const mode = resolveChartMode(payload)
  const { columns: layoutColumns, gap: layoutGap } =
    normalizeDashboardLayout(payload)
  const { selectorMode, chartItems, selectedChartKey, selectedChartPayload } =
    normalizeChartItems(payload)
  const sqlTab = isRecord(payload.tabs?.sql) ? payload.tabs?.sql : null
  const sql = normalizeString(sqlTab?.text) || normalizeString(payload.sql)
  const sqlDialect = normalizeString(sqlTab?.dialect)
  const dataTab = normalizeDataTab(payload, selectedChartPayload)
  const downloads = normalizeDownloads(payload)
  const dashboardWidgets = normalizeDashboardWidgets(
    payload,
    layoutColumns,
    dataTab.rows.length > 0 ? dataTab : null
  )

  const hasChart = chartItems.some((item) => Boolean(item.chart))
  const hasSql = Boolean(sql)
  const hasData = dataTab.rows.length > 0
  const hasDashboard = dashboardWidgets.length > 0

  if (!hasChart && !hasSql && !hasData && !hasDashboard) return null

  return {
    mode,
    title: normalizeString(payload.title),
    summary: normalizeString(payload.summary),
    layoutColumns,
    layoutGap,
    activeTab: resolveActiveTab(payload, hasChart, hasSql, hasData),
    selectorMode,
    chartItems,
    selectedChartKey,
    sql,
    sqlDialect,
    tableColumns: dataTab.columns,
    tableRows: dataTab.rows,
    downloads,
    dashboardWidgets,
  }
}

const buildPieSeriesData = (
  model: NormalizedChatChartContent
): Array<{ name: string; value: number }> => {
  if (model.measures.length === 1) {
    const measure = model.measures[0]
    return model.categories.map((name, index) => ({
      name,
      value: measure.values[index] ?? 0,
    }))
  }

  return model.measures.map((measure) => ({
    name: measure.label,
    value: measure.values.reduce((total, value) => total + value, 0),
  }))
}

export const buildChartOption = (
  model: NormalizedChatChartContent,
  viewType: ChatChartViewType
): Record<string, unknown> => {
  if (viewType === 'pie') {
    return {
      title: model.title ? { text: model.title } : undefined,
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [
        {
          name: model.title || model.categoryLabel,
          type: 'pie',
          radius: '68%',
          center: ['50%', '46%'],
          data: buildPieSeriesData(model),
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.18)',
            },
          },
        },
      ],
    }
  }

  return {
    title: model.title ? { text: model.title } : undefined,
    tooltip: { trigger: 'axis' },
    legend: { data: model.measures.map((item) => item.label) },
    grid: {
      left: 24,
      right: 16,
      top: model.title ? 48 : 24,
      bottom: 24,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: model.categories,
    },
    yAxis: {
      type: 'value',
    },
    series: model.measures.map((measure) => ({
      name: measure.label,
      type: viewType,
      data: measure.values,
      smooth: viewType === 'line',
    })),
  }
}
