import {
  PUBLIC_CHAT_ROUTE_PATTERNS,
  PUBLIC_ROUTE_PATTERNS,
} from '@/config/public'

const matchAnyPattern = (pathname: string, patterns: ReadonlyArray<RegExp>) =>
  patterns.some((pattern) => pattern.test(pathname))

export const isPublicChatRoute = (pathname: string) =>
  matchAnyPattern(pathname, PUBLIC_CHAT_ROUTE_PATTERNS)

export const getCurrentPathname = () =>
  typeof window === 'undefined' ? '' : window.location.pathname

export const shouldSkipLoginRedirect = (pathname: string) =>
  matchAnyPattern(pathname, PUBLIC_ROUTE_PATTERNS)
