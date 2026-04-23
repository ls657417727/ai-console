/**
 * Cookie utility functions using manual document.cookie approach.
 */

const DEFAULT_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

export interface CookieOptions {
  maxAge?: number
  path?: string
  domain?: string
  sameSite?: "Strict" | "Lax" | "None"
  secure?: boolean
}

const buildCookieString = (
  name: string,
  value: string,
  options: CookieOptions,
): string => {
  const parts = [`${name}=${encodeURIComponent(value)}`]
  parts.push(`path=${options.path || "/"}`)

  if (typeof options.maxAge === "number") {
    parts.push(`max-age=${options.maxAge}`)
  }
  if (options.domain) {
    parts.push(`domain=${options.domain}`)
  }
  if (options.sameSite) {
    parts.push(`samesite=${options.sameSite}`)
  }
  if (options.secure) {
    parts.push("secure")
  }

  return parts.join("; ")
}

export function getCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined

  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) {
    const cookieValue = parts.pop()?.split(";").shift()
    return cookieValue ? decodeURIComponent(cookieValue) : undefined
  }
  return undefined
}

export function setCookie(
  name: string,
  value: string,
  maxAgeOrOptions: number | CookieOptions = DEFAULT_MAX_AGE,
): void {
  if (typeof document === "undefined") return

  const options =
    typeof maxAgeOrOptions === "number"
      ? ({ maxAge: maxAgeOrOptions } as CookieOptions)
      : maxAgeOrOptions
  document.cookie = buildCookieString(name, value, options)
}

export function removeCookie(
  name: string,
  options?: Omit<CookieOptions, "maxAge">,
): void {
  if (typeof document === "undefined") return

  document.cookie = buildCookieString(name, "", {
    ...options,
    maxAge: 0,
  })
}
