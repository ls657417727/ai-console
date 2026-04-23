import {
  extractChartFromEvent,
  normalizeChatChart,
  type ChatChartPayload,
  type ChatChartTableRow,
} from '@/components/chat-chart'
import type {
  DashboardDatabaseInfo,
  DashboardQueryResult,
  DashboardSqlListItem,
} from '@/servers'
import type {
  DashboardEditSqlPannelSelectorOption,
  DashboardEditSqlPannelTreeNode,
  DashboardEditSqlPannelTableData,
  DashboardEditSqlPannelChartData,
  DashboardEditSqlPannelItem,
} from './dashboard'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const getStringValue = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number') return String(value)
  }
  return ''
}

const getNumberValue = (source: Record<string, unknown>, keys: string[]) => {
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'number' && Number.isFinite(value)) return value
    if (typeof value === 'string' && value.trim() && !Number.isNaN(Number(value))) {
      return Number(value)
    }
  }
  return undefined
}

const toChatChartCellValue = (value: unknown): ChatChartTableRow[string] => {
  if (value === null || typeof value === 'undefined') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') return value
  return String(value)
}

const normalizeDashboardQueryRows = (
  columns: string[] = [],
  rows: unknown[] = []
): Array<Record<string, unknown>> =>
  rows
    .map((row) => {
      if (isRecord(row)) return row
      if (!Array.isArray(row)) return null
      return columns.reduce<Record<string, unknown>>((result, column, index) => {
        result[column] = row[index]
        return result
      }, {})
    })
    .filter((row): row is Record<string, unknown> => Boolean(row))

const normalizeChatChartRows = (
  columns: string[] = [],
  rows: Array<Record<string, unknown>> = []
): ChatChartTableRow[] =>
  rows.map((row) =>
    columns.reduce<ChatChartTableRow>((result, column) => {
      result[column] = toChatChartCellValue(row[column])
      return result
    }, {})
  )

const orderChartColumns = (
  columns: string[],
  chartConfig?: {
    xField?: string
    yField?: string
  }
) => {
  const ordered = [
    chartConfig?.xField,
    chartConfig?.yField,
    ...columns,
  ].filter((column): column is string => Boolean(column))

  return [...new Set(ordered)].filter((column) => columns.includes(column))
}

const normalizeChartType = (type?: string) =>
  type === 'bar' || type === 'line' || type === 'pie' ? type : 'line'

const getDashboardQueryChartConfig = (result: DashboardQueryResult) => {
  const chartConfig = (result as unknown as Record<string, unknown>).chartConfig
  if (!isRecord(chartConfig)) return undefined
  return {
    type: typeof chartConfig.type === 'string' ? chartConfig.type : undefined,
    xField: typeof chartConfig.xField === 'string' ? chartConfig.xField : undefined,
    yField: typeof chartConfig.yField === 'string' ? chartConfig.yField : undefined,
  }
}

const normalizeArrayData = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value
  if (!isRecord(value)) return []
  const list = value.list || value.records || value.items || value.data
  return Array.isArray(list) ? list : []
}

export const normalizeDashboardChatMessageOptions = (
  messages: unknown = []
): DashboardEditSqlPannelSelectorOption[] => {
  const options: DashboardEditSqlPannelSelectorOption[] = []

  normalizeArrayData(messages).forEach((message, index) => {
    const record = isRecord(message) ? message : {}
    const messageId = getNumberValue(record, [
      'messageId',
      'message_id',
      'chatMessageId',
      'chat_message_id',
      'id',
    ])
    if (typeof messageId !== 'number') return
    const label =
      getStringValue(record, ['title', 'question', 'content', 'message', 'text']) ||
      `消息 ${index + 1}`

    options.push({
      label,
      value: String(messageId),
      messageId,
    })
  })

  return options
}

export const normalizeDashboardSqlPanels = (
  sqlList: DashboardSqlListItem[] = []
): DashboardEditSqlPannelItem[] =>
  sqlList.map((panel, index) => ({
    ...panel,
    panelId:
      typeof (panel as DashboardEditSqlPannelItem).recordId === 'number'
        ? `record-${(panel as DashboardEditSqlPannelItem).recordId}`
        : `message-${panel.messageId || 'unknown'}-${index}`,
  }))

export const getDashboardSqlPanelId = (
  panel?: DashboardEditSqlPannelItem
) => {
  if (panel?.panelId) return panel.panelId
  if (typeof panel?.recordId === 'number') return String(panel.recordId)
  if (typeof panel?.messageId === 'number') return String(panel.messageId)
  return ''
}

export const getDashboardSqlPanelSql = (
  panel?: DashboardEditSqlPannelItem
) => panel?.sql || panel?.editedSql || panel?.executedSql || panel?.originalSql || ''

export const getDashboardSqlPanelTitle = (
  panel?: DashboardEditSqlPannelItem,
  index?: number
) => {
  if (!panel) return ''
  if(panel.title) return panel.title || '-'
  if (typeof index === 'number') return `SQL ${index + 1}`
  return panel.createdTime || `SQL ${panel.recordId}`
}

export const getDashboardSqlPanelChartPayload = (
  panel?: DashboardSqlListItem
): ChatChartPayload | undefined => {
  return extractChartFromEvent(panel) || undefined
}

export const getDashboardSqlPanelTable = (
  panel?: DashboardSqlListItem
): DashboardEditSqlPannelTableData | undefined => {
  const payload = getDashboardSqlPanelChartPayload(panel)
  const model = normalizeChatChart(payload)

  if (!model?.tableRows.length) return undefined

  return {
    columns: model.tableColumns.map((column) => column.key),
    rows: model.tableRows,
    total: model.tableRows.length,
  }
}

export const normalizeDashboardQueryResultPanel = (
  panel: DashboardEditSqlPannelItem,
  result: DashboardQueryResult
): DashboardEditSqlPannelItem => {
  const columns = Array.isArray(result.columns) ? result.columns : []
  const rows = normalizeDashboardQueryRows(columns, result.rows || [])
  const chartConfig = getDashboardQueryChartConfig(result)
  const orderedColumns = orderChartColumns(columns, chartConfig)
  const chatRows = normalizeChatChartRows(orderedColumns, rows)
  const visualization = extractChartFromEvent(result)
  const chartPayload: ChatChartPayload | undefined = visualization || (
    orderedColumns.length && chatRows.length
      ? {
        key: `record-${result.recordId}`,
        title: getDashboardSqlPanelTitle(panel),
        render_type: 'echarts',
        chart_type: normalizeChartType(
          typeof chartConfig?.type === 'string' ? chartConfig.type : undefined
        ),
        sql: result.sql,
        columns: orderedColumns,
        rows: chatRows,
        tabs: {
          sql: {
            text: result.sql,
          },
          data: {
            columns: orderedColumns.map((column) => ({
              key: column,
              title: column,
            })),
            rows: chatRows,
            total: result.rowCount,
          },
        },
      }
      : undefined
  )

  return {
    ...panel,
    recordId: result.recordId || panel.recordId,
    sql: result.sql || panel.sql,
    rowCount: result.rowCount,
    visualization: chartPayload,
  }
}

// normalizeDashboardDatabaseTree: 将数据库、表、字段接口结构转换成编辑 SQL 左侧树。
export const normalizeDashboardDatabaseTree = (
  databases: DashboardDatabaseInfo[] = []
): DashboardEditSqlPannelTreeNode[] =>
  databases.map((database, databaseIndex) => {
    const databaseRecord = database as unknown as Record<string, unknown>
    const databaseKey =
      getStringValue(databaseRecord, ['id', 'name']) || String(databaseIndex)
    const databaseLabel = database.name || databaseKey
    const tables = Array.isArray(database.tables) ? database.tables : []

    return {
      id: `db-${databaseKey}`,
      label: databaseLabel,
      type: 'database',
      children: tables.map((table, tableIndex) => {
        const tableRecord = isRecord(table) ? table : {}
        const tableKey =
          getStringValue(tableRecord, ['id', 'name', 'tableName', 'table_name', 'title']) ||
          String(tableIndex)
        const tableLabel =
          getStringValue(tableRecord, ['name', 'tableName', 'table_name', 'title']) ||
          tableKey
        const fields = Array.isArray(tableRecord.fields) ? tableRecord.fields : []

        return {
          id: `table-${databaseKey}-${tableKey}`,
          label: tableLabel,
          type: 'table',
          children: fields.map((field, fieldIndex) => {
            const fieldRecord = isRecord(field) ? field : {}
            const fieldKey =
              getStringValue(fieldRecord, [
                'id',
                'name',
                'fieldName',
                'field_name',
                'columnName',
                'column_name',
                'title',
              ]) || String(fieldIndex)
            const fieldLabel =
              getStringValue(fieldRecord, [
                'name',
                'fieldName',
                'field_name',
                'columnName',
                'column_name',
                'title',
              ]) || fieldKey

            return {
              id: `field-${databaseKey}-${tableKey}-${fieldKey}`,
              label: fieldLabel,
              type: 'field',
            }
          }),
        }
      }),
    }
  })

export const findDefaultExpandedIds = (
  nodes: DashboardEditSqlPannelTreeNode[] = []
): string[] =>
  nodes.filter((node) => node.children?.length).map((node) => node.id)

export const filterTreeNodes = (
  nodes: DashboardEditSqlPannelTreeNode[],
  keyword: string
): DashboardEditSqlPannelTreeNode[] => {
  const normalizedKeyword = keyword.trim().toLowerCase()
  if (!normalizedKeyword) return nodes

  return nodes
    .map((node) => {
      const children = filterTreeNodes(node.children || [], normalizedKeyword)
      const matched = node.label.toLowerCase().includes(normalizedKeyword)
      if (!matched && !children.length) return null
      const nextNode: DashboardEditSqlPannelTreeNode = {
        ...node,
        children,
      }
      return nextNode
    })
    .filter(
      (
        node
      ): node is DashboardEditSqlPannelTreeNode =>
        node !== null
    )
}

export const resolveTableColumns = (table?: DashboardEditSqlPannelTableData) => {
  if (!table) return []
  if (table.columns?.length) return table.columns
  return Object.keys(table.rows[0] || {})
}

export const toChartNumber = (value: unknown) => {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && value.trim() && !Number.isNaN(Number(value))) {
    return Number(value)
  }
  return 0
}

export const buildFallbackChart = (
  panel?: DashboardEditSqlPannelItem
): DashboardEditSqlPannelChartData | undefined => {
  const table = getDashboardSqlPanelTable(panel)
  if (!table?.rows?.length) return undefined
  const columns = resolveTableColumns(table)
  if (columns.length < 2) return undefined

  const numericColumn = columns.find((column) =>
    table.rows.some((row) => typeof row[column] === 'number')
  )
  if (!numericColumn) return undefined

  return {
    type: 'bar',
    xField: columns[0],
    yField: numericColumn,
    data: table.rows,
    color: '#1E78FF',
    legendLabel: 'value',
  }
}
