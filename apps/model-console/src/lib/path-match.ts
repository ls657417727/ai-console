const normalizePath = (path: string): string => {
  const withLeading = path.startsWith('/') ? path : `/${path}`
  const withoutTrailing = withLeading.replace(/\/+$/, '')
  return withoutTrailing || '/'
}

const normalizeWildcardPath = (path: string): string => {
  const trimmed = path.trim()
  if (trimmed.endsWith('/*')) {
    const base = normalizePath(trimmed.slice(0, -2))
    return base === '/' ? '/*' : `${base}/*`
  }
  return normalizePath(trimmed)
}

const matchAllowedPath = (currentPath: string, allowedPath: string): boolean => {
  const normalizedCurrent = normalizePath(currentPath)
  const normalizedAllowed = normalizeWildcardPath(allowedPath)

  if (normalizedAllowed.endsWith('/*')) {
    const base = normalizedAllowed.slice(0, -2)
    if (!base || base === '/') return true
    return normalizedCurrent === base || normalizedCurrent.startsWith(`${base}/`)
  }

  return normalizedCurrent === normalizedAllowed
}

const isAllowedPath = (currentPath: string, allowedPaths?: string[]): boolean => {
  if (!allowedPaths?.length) return false
  return allowedPaths.some((allowedPath) => matchAllowedPath(currentPath, allowedPath))
}

export { isAllowedPath, matchAllowedPath, normalizePath }
