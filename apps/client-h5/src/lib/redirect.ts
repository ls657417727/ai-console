const DEFAULT_DENY_PATHS = [
  '/login',
  '/sign-in',
  '/sign-in-preview',
  '/401',
  '/403',
  '/404',
  '/500',
]

const normalizePath = (path: string): string => {
  const withLeading = path.startsWith('/') ? path : `/${path}`
  const withoutTrailing = withLeading.replace(/\/+$/, '')
  return withoutTrailing || '/'
}

const parseTarget = (rawTarget: string) => {
  try {
    const url = new URL(rawTarget, 'http://redirect-helper.local')
    return {
      pathname: url.pathname || '/',
      search: url.search || '',
    }
  } catch {
    const [path = '/', ...rest] = rawTarget.split('?')
    const search = rest.length ? `?${rest.join('?')}` : ''
    return { pathname: path, search }
  }
}

type SafeRedirectOptions = {
  denyList?: string[]
  fallback?: string
}

export const resolveSafeRedirect = (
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

  return `${normalizedPath}${search}`
}
