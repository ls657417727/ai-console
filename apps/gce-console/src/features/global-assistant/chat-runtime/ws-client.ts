/**
 * WebSocket 轻量工具。
 * 仅封装 URL 拼装、消息解析、发送与关闭，不维护 React 状态。
 */

export const buildRuntimeWsUrl = (wsUrl: string, runtimeChatId?: string) => {
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  if (!runtimeChatId) return `${protocol}://${wsUrl}`
  const separator = wsUrl.includes('?') ? '&' : '?'
  return `${protocol}://${wsUrl}${separator}chat_id=${encodeURIComponent(runtimeChatId)}`
}

export const parseWsPayload = (raw: unknown): unknown => {
  if (typeof raw !== 'string') return raw
  try {
    return JSON.parse(raw)
  } catch {
    return raw
  }
}

export const sendWsJson = (
  ws: WebSocket | null,
  payload: Record<string, unknown>
) => {
  if (!ws || ws.readyState !== WebSocket.OPEN) return false
  ws.send(JSON.stringify(payload))
  return true
}

export const closeWs = (ws: WebSocket | null) => {
  if (!ws) return
  ws.close()
}
