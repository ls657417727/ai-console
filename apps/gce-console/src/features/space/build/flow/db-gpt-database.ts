import type { AssistantDatabaseItem } from '../assistant/assistant-database'

export type DbGptDatabaseResourceType = 'space_table' | 'external_view'

export type DbGptDatabaseResourceItem = {
  key: number
  resource_type: DbGptDatabaseResourceType
}

export type DbGptDatabaseSelectorValue = {
  value: DbGptDatabaseResourceItem[]
}

export const EMPTY_DBGPT_DATABASE_SELECTOR_VALUE: DbGptDatabaseSelectorValue = {
  value: [],
}

const isDbGptResourceType = (
  value: unknown
): value is DbGptDatabaseResourceType =>
  value === 'space_table' || value === 'external_view'

const normalizeResourceItem = (
  value: unknown
): DbGptDatabaseResourceItem | null => {
  if (!value || typeof value !== 'object') return null

  const item = value as {
    key?: unknown
    resource_type?: unknown
  }
  const key = Number(item.key)
  if (!Number.isFinite(key) || !isDbGptResourceType(item.resource_type)) {
    return null
  }

  return {
    key,
    resource_type: item.resource_type,
  }
}

export const normalizeDbGptDatabaseSelectorValue = (
  value: unknown
): DbGptDatabaseSelectorValue => {
  if (!value || typeof value !== 'object') {
    return EMPTY_DBGPT_DATABASE_SELECTOR_VALUE
  }

  const selector = value as { value?: unknown }
  if (!Array.isArray(selector.value)) {
    return EMPTY_DBGPT_DATABASE_SELECTOR_VALUE
  }

  return {
    value: selector.value
      .map((item) => normalizeResourceItem(item))
      .filter((item): item is DbGptDatabaseResourceItem => item !== null),
  }
}

export const createDbGptDatabaseSelectorValue = (
  items: AssistantDatabaseItem[]
): DbGptDatabaseSelectorValue => {
  const seen = new Set<string>()

  return {
    value: items.reduce<DbGptDatabaseResourceItem[]>((result, item) => {
      const key = Number(item.id)
      if (!Number.isFinite(key)) return result

      const resource_type: DbGptDatabaseResourceType =
        item.resourceType === 'view' ? 'external_view' : 'space_table'
      const identity = `${resource_type}:${key}`
      if (seen.has(identity)) return result
      seen.add(identity)

      result.push({ key, resource_type })
      return result
    }, []),
  }
}

export const toAssistantDatabaseItems = (
  value: unknown
): AssistantDatabaseItem[] => {
  const selector = normalizeDbGptDatabaseSelectorValue(value)

  return selector.value.map((item) => ({
    id: item.key,
    name: String(item.key),
    resourceType: item.resource_type === 'external_view' ? 'view' : 'table',
  }))
}
