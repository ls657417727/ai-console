export type DatabaseOpenSettingsStatus = 'all' | 'open' | 'closed'

export interface DatabaseOpenSettingsViewItem {
  id: string
  tableId: number
  name: string
  description: string
  tableName: string
  openQuery: boolean
}

export interface DatabaseOpenSettingsFilters {
  keyword: string
  status: DatabaseOpenSettingsStatus
}
