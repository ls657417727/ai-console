import {
  getCookie,
  removeCookie,
  setCookie,
  type CookieOptions,
} from "./cookies"
import { getSharedCookieDomain, isCrossOriginTarget } from "./sso-domain"

const DEFAULT_TOKEN_KEY = "token"
const DEFAULT_BRIDGE_COOKIE_KEY = "__sso_bridge_token__"
const DEFAULT_BRIDGE_TOKEN_TTL_SECONDS = 30

export type NavigateMode = "self" | "replace" | "open"

export interface SsoBridgeConfig {
  ataiDomain?: string
  clientDomain?: string
  clientH5Domain?:string
  tokenKey?: string
  bridgeCookieKey?: string
  bridgeCookieTtlSeconds?: number
}

const canUseLocalStorage = () =>
  typeof window !== "undefined" && typeof window.localStorage !== "undefined"

const getTokenKey = (config?: SsoBridgeConfig): string =>
  config?.tokenKey || DEFAULT_TOKEN_KEY

const getBridgeCookieKey = (config?: SsoBridgeConfig): string =>
  config?.bridgeCookieKey || DEFAULT_BRIDGE_COOKIE_KEY

const getTokenFromStorage = (tokenKey: string): string | undefined => {
  const storageToken = canUseLocalStorage()
    ? localStorage.getItem(tokenKey) || undefined
    : undefined
  if (storageToken) return storageToken
  return getCookie(tokenKey) || undefined
}

const setTokenToStorage = (token: string, tokenKey: string): void => {
  if (canUseLocalStorage()) {
    localStorage.setItem(tokenKey, token)
  }
  setCookie(tokenKey, token)
}

const getBridgeCookieOptions = (config?: SsoBridgeConfig): CookieOptions => {
  const maxAge =
    config?.bridgeCookieTtlSeconds ?? DEFAULT_BRIDGE_TOKEN_TTL_SECONDS
  const domain = getSharedCookieDomain(config?.ataiDomain, config?.clientDomain,config?.clientH5Domain)
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"

  return {
    maxAge,
    path: "/",
    domain,
    sameSite: "Lax",
    secure,
  }
}

const clearBridgeCookie = (config?: SsoBridgeConfig): void => {
  const options = getBridgeCookieOptions(config)
  removeCookie(getBridgeCookieKey(config), {
    path: options.path,
    domain: options.domain,
    sameSite: options.sameSite,
    secure: options.secure,
  })
}

export const prepareSsoBridgeToken = (
  targetUrl: string,
  config?: SsoBridgeConfig,
): void => {
  if (typeof window === "undefined" || !targetUrl) return
  if (!isCrossOriginTarget(targetUrl, window.location.origin)) return

  const token = getTokenFromStorage(getTokenKey(config))
  if (!token) return

  setCookie(
    getBridgeCookieKey(config),
    token,
    getBridgeCookieOptions(config),
  )
}

export const consumeSsoBridgeTokenOnBoot = (
  config?: SsoBridgeConfig,
): string | undefined => {
  const bridgeToken = getCookie(getBridgeCookieKey(config))
  if (!bridgeToken) return undefined

  const tokenKey = getTokenKey(config)
  const currentToken = getTokenFromStorage(tokenKey)
  if (!currentToken) {
    setTokenToStorage(bridgeToken, tokenKey)
  }

  clearBridgeCookie(config)
  return bridgeToken
}

export const navigateToAppWithSso = (
  targetUrl: string,
  mode: NavigateMode = "self",
  config?: SsoBridgeConfig,
): void => {
  if (!targetUrl) return

  prepareSsoBridgeToken(targetUrl, config)
  if (typeof window === "undefined") return

  if (mode === "open") {
    window.open(targetUrl)
    return
  }

  if (mode === "replace") {
    window.location.replace(targetUrl)
    return
  }

  window.location.href = targetUrl
}
