export const PUBLIC_CHAT_ROUTE_PATTERNS: ReadonlyArray<RegExp> = [
  /^\/chat\/(1|2|3)\/\d+\/?$/,
]

export const PUBLIC_ROUTE_PATTERNS: ReadonlyArray<RegExp> = [
  /^\/sign-in\/?$/,
  ...PUBLIC_CHAT_ROUTE_PATTERNS,
]
