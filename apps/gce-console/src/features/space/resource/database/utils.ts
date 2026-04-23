import type { GetSpaceDatabaseDetail } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

const CACHE_PREFIX = 'database-detail-'

const getCacheKey = (id: string | number) => `${CACHE_PREFIX}${id}`

const isBrowser = typeof window !== 'undefined'

export const cacheDatabaseDetail = (
  database?: GetSpaceDatabaseDetail | null
) => {
  if (!isBrowser || !database?.db_id) return
  try {
    sessionStorage.setItem(
      getCacheKey(database.db_id),
      JSON.stringify(database)
    )
  } catch {
    // ignore storage errors
  }
}

export const readCachedDatabaseDetail = (id?: string | number) => {
  if (!isBrowser || !id) return undefined
  const cache = sessionStorage.getItem(getCacheKey(id))
  if (!cache) return undefined
  try {
    return JSON.parse(cache) as GetSpaceDatabaseDetail
  } catch {
    return undefined
  }
}

export const clearCachedDatabaseDetail = (id?: string | number) => {
  if (!isBrowser || !id) return
  try {
    sessionStorage.removeItem(getCacheKey(id))
  } catch {
    // ignore storage errors
  }
}
