import type { DashboardSqlListItem } from '@/servers'

export type DashboardEditSqlPannelLayoutMode = 'vertical' | 'horizontal'

export type DashboardEditSqlPannelSelectorOption = {
  label: string
  value: string
  messageId?: number
}

export type DashboardEditSqlPannelTreeNode = {
  id: string
  label: string
  type?: 'database' | 'table' | 'field'
  children?: DashboardEditSqlPannelTreeNode[]
}

export type DashboardEditSqlPannelTableData = {
  columns?: string[]
  rows: Array<Record<string, unknown>>
  pageSize?: number
  total?: number
}

export type DashboardEditSqlPannelChartData = {
  type?: 'line' | 'bar' | 'area'
  data: Array<Record<string, unknown>>
  xField?: string
  yField?: string
  color?: string
  areaColor?: string
  unit?: string
  legendLabel?: string
}

export type DashboardEditSqlPannelItem = DashboardSqlListItem & {
  panelId?: string
  recordId?: number
  originalSql?: string
  editedSql?: string
  executedSql?: string
  rowCount?: number
  status?: number
  createdTime?: string
}

export type DashboardEditSqlPannelDataSource = {
  selectorOptions?: DashboardEditSqlPannelSelectorOption[]
  selectorValue?: string
  databaseTree?: DashboardEditSqlPannelTreeNode[]
  selectedNodeId?: string
  panels?: DashboardEditSqlPannelItem[]
  footerText?: string
}

export type DashboardEditSqlPannelProps = {
  className?: string
  flowId?: number
  dialogId?: string
  refreshKey?: number
  dataSource?: DashboardEditSqlPannelDataSource
  loading?: boolean
  activePanelId?: string
  defaultActivePanelId?: string
  onActivePanelChange?: (
    activePanelId: string,
    panel: DashboardEditSqlPannelItem
  ) => void
  selectorValue?: string
  defaultSelectorValue?: string
  onSelectorValueChange?: (value: string) => void
  selectedNodeId?: string
  defaultSelectedNodeId?: string
  onSelectedNodeChange?: (nodeId: string) => void
  layoutMode?: DashboardEditSqlPannelLayoutMode
  defaultLayoutMode?: DashboardEditSqlPannelLayoutMode
  onLayoutModeChange?: (mode: DashboardEditSqlPannelLayoutMode) => void
  onSqlChange?: (sql: string, panel: DashboardEditSqlPannelItem) => void
  runLoading?: boolean
  saveLoading?: boolean
  readOnlySql?: boolean
  dashboardRowChart?: boolean
  footerText?: string
}
