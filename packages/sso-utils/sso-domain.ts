const isIpAddress = (host: string): boolean => {
  if (!host) return false
  // IPv4
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true
  // IPv6
  if (host.includes(":")) return true
  return false
}

const isHostOnlyEnv = (host: string): boolean => {
  if (!host) return true
  return host === "localhost" || isIpAddress(host)
}

const safeParseHost = (rawUrl?: string): string | undefined => {
  if (!rawUrl) return undefined
  try {
    return new URL(rawUrl).hostname
  } catch {
    return undefined
  }
}

const getCommonSuffix = (a: string, b: string): string[] => {
  const aParts = a.split(".").filter(Boolean)
  const bParts = b.split(".").filter(Boolean)

  const suffix: string[] = []
  let aIdx = aParts.length - 1
  let bIdx = bParts.length - 1

  while (aIdx >= 0 && bIdx >= 0 && aParts[aIdx] === bParts[bIdx]) {
    suffix.unshift(aParts[aIdx])
    aIdx -= 1
    bIdx -= 1
  }

  return suffix
}

export const getSharedCookieDomain = (
  ataiDomain?: string,
  clientDomain?: string,
  clientH5Domain?: string,
): string | undefined => {
  const ataiHost = safeParseHost(ataiDomain)
  const clientHost = safeParseHost(clientDomain)
  const clientH5Host = safeParseHost(clientH5Domain)

  if (!ataiHost || isHostOnlyEnv(ataiHost)) return undefined

  const candidateHosts = [clientHost, clientH5Host].filter(
    (host): host is string => Boolean(host) && !isHostOnlyEnv(host || '')
  )

  for (const host of candidateHosts) {
    const suffix = getCommonSuffix(ataiHost, host)
    if (suffix.length >= 2) {
      return `.${suffix.join(".")}`
    }
  }

  return undefined
}

export const isCrossOriginTarget = (
  targetUrl: string,
  currentOrigin: string,
): boolean => {
  if (!targetUrl || !currentOrigin) return false
  try {
    const resolved = new URL(targetUrl, currentOrigin)
    return resolved.origin !== currentOrigin
  } catch {
    return false
  }
}
