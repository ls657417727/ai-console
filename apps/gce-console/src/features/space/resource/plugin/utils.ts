import type { ModelToolsTypeResponse } from '@/servers'

const CACHE_PREFIX = 'plugin-detail-'

const getCacheKey = (id: string | number) => `${CACHE_PREFIX}${id}`

const isBrowser = typeof window !== 'undefined'

export const cachePluginDetail = (plugin?: ModelToolsTypeResponse | null) => {
  if (!isBrowser || !plugin?.id) return
  try {
    sessionStorage.setItem(getCacheKey(plugin.id), JSON.stringify(plugin))
  } catch {
    // ignore storage errors
  }
}

export const readCachedPluginDetail = (id?: string | number) => {
  if (!isBrowser || !id) return undefined
  const cache = sessionStorage.getItem(getCacheKey(id))
  if (!cache) return undefined
  try {
    return JSON.parse(cache) as ModelToolsTypeResponse
  } catch {
    return undefined
  }
}

export const clearCachedPluginDetail = (id?: string | number) => {
  if (!isBrowser || !id) return
  try {
    sessionStorage.removeItem(getCacheKey(id))
  } catch {
    // ignore storage errors
  }
}
