import { fetchEventSource } from '@microsoft/fetch-event-source'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function readString(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'string' && value) return value
  }
  return undefined
}

export function readNumber(source: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'number') return value
  }
  return undefined
}

export function extractDeltaText(
  payload: Record<string, unknown>,
  field: 'text' | 'think'
) {
  const direct = readString(payload, [field])
  if (direct) return direct
  const data = payload.data
  if (isRecord(data)) {
    return readString(data, [field])
  }
  return undefined
}

export async function connectSseStream({
  url,
  method,
  headers,
  body,
  signal,
  onOpen,
  onMessage,
  onClose,
  onError,
}: {
  url: string
  method?: 'GET' | 'POST'
  headers?: Record<string, string>
  body?: BodyInit | null
  signal: AbortSignal
  onOpen?: (response: Response) => Promise<void>
  onMessage: (event: { data: string }) => void
  onClose?: () => void
  onError?: (error: unknown) => void
}) {
  await fetchEventSource(url, {
    method: method || 'GET',
    headers,
    body,
    signal,
    credentials: 'include',
    openWhenHidden: true,
    onopen: onOpen,
    onmessage: onMessage,
    onclose: onClose,
    onerror(error) {
      onError?.(error)
      throw error
    },
  })
}
