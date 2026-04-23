import type { DatabaseOpenSettingsFilters } from '../types'

export const filterDatabaseOpenSettingsViews = <
  T extends { name: string; description: string; tableName?: string; openQuery: boolean },
>(
  views: T[],
  filters: DatabaseOpenSettingsFilters
) => {
  const keyword = filters.keyword.trim().toLowerCase()

  return views.filter((view) => {
    const matchesKeyword =
      !keyword ||
      `${view.name}${view.description}${view.tableName ?? ''}`
        .toLowerCase()
        .includes(keyword)
    const matchesStatus =
      filters.status === 'all' ||
      (filters.status === 'open' ? view.openQuery : !view.openQuery)

    return matchesKeyword && matchesStatus
  })
}
