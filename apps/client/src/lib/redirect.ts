import { isAllowedPath, normalizePath } from './path-match'

const DEFAULT_DENY_PATHS = ['/sign-in', '/401', '/403', '/404', '/500']

const parseTarget = (rawTarget: string) => {
  try {
    // Works for absolute urls and relative paths
    const url = new URL(rawTarget, 'http://redirect-helper.local')
    return {
      pathname: url.pathname || '/',
      search: url.search || '',
    }
  } catch {
    // Fallback for malformed strings
    const [path = '/', ...rest] = rawTarget.split('?')
    const search = rest.length ? `?${rest.join('?')}` : ''
    return { pathname: path, search }
  }
}

type SafeRedirectOptions = {
  allowedPaths?: string[]
  denyList?: string[]
  fallback?: string
}

/**
 * Normalize redirect targets and drop error/auth pages to prevent bad loops.
 */
export const getSafeRedirectTarget = (
  rawTarget?: string | null,
  options: SafeRedirectOptions = {}
) => {
  const fallbackPath = normalizePath(options.fallback ?? '/')
  if (!rawTarget) return fallbackPath

  const { pathname, search } = parseTarget(rawTarget)
  const normalizedPath = normalizePath(pathname || '/')

  const denyList = new Set(
    [...DEFAULT_DENY_PATHS, ...(options.denyList ?? [])].map(normalizePath)
  )

  if (denyList.has(normalizedPath)) {
    return fallbackPath
  }

  if (options.allowedPaths?.length) {
    if (!isAllowedPath(normalizedPath, options.allowedPaths)) {
      const firstAllowed = options.allowedPaths[0]
      return firstAllowed ? normalizePath(firstAllowed) : fallbackPath
    }
  }

  return `${normalizedPath}${search}`
}
