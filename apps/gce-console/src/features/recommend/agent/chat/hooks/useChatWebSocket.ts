import { useCallback, useEffect, useRef, useState } from 'react'

type UseChatWebSocketOptions = {
  wsUrl: string
  appendChatId?: boolean
  onMessage: (data: unknown) => void
  onOpen?: () => void
  onClose?: () => void
  onError?: () => void
}

export const useChatWebSocket = ({
  wsUrl,
  appendChatId = false,
  onMessage,
  onOpen,
  onClose,
  onError,
}: UseChatWebSocketOptions) => {
  const wsRef = useRef<WebSocket | null>(null)
  const openPromiseRef = useRef<Promise<void> | null>(null)
  const openResolveRef = useRef<(() => void) | null>(null)
  const openRejectRef = useRef<((reason?: unknown) => void) | null>(null)
  const [readyState, setReadyState] = useState<number>(WebSocket.CLOSED)

  const buildUrl = useCallback((chatId?: string) => {
    if (!appendChatId || !chatId) return wsUrl
    const hasQuery = wsUrl.includes('?')
    return `${wsUrl}${hasQuery ? '&' : '?'}chat_id=${chatId}`
  }, [appendChatId, wsUrl])

  const connect = useCallback((chatId?: string) => {
    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN) return Promise.resolve()
      if (wsRef.current.readyState === WebSocket.CONNECTING) {
        if (openPromiseRef.current) return openPromiseRef.current
        openPromiseRef.current = new Promise<void>((resolve, reject) => {
          openResolveRef.current = resolve
          openRejectRef.current = reject
        })
        return openPromiseRef.current
      }
    }
    const isSecure = window.location.protocol === 'https:'
    const protocol = isSecure ? 'wss' : 'ws'
    const url = buildUrl(chatId)

    openPromiseRef.current = new Promise<void>((resolve, reject) => {
      openResolveRef.current = resolve
      openRejectRef.current = reject
      try {
        const ws = new WebSocket(`${protocol}://${url}`)
        wsRef.current = ws
        setReadyState(ws.readyState)
        ws.onopen = () => {
          setReadyState(ws.readyState)
          onOpen?.()
          openResolveRef.current?.()
          openPromiseRef.current = null
        }
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data)
            onMessage(data)
          } catch {
            onMessage(event.data)
          }
        }
        ws.onclose = () => {
          wsRef.current = null
          setReadyState(WebSocket.CLOSED)
          openRejectRef.current?.()
          openPromiseRef.current = null
          onClose?.()
        }
        ws.onerror = () => {
          wsRef.current = null
          setReadyState(WebSocket.CLOSED)
          openRejectRef.current?.()
          openPromiseRef.current = null
          onError?.()
        }
      } catch (error) {
        openRejectRef.current?.(error)
        openPromiseRef.current = null
      }
    })

    return openPromiseRef.current
  }, [buildUrl, onClose, onError, onMessage, onOpen])

  const send = useCallback((payload: Record<string, unknown>) => {
    if (!wsRef.current) return false
    if (wsRef.current.readyState !== WebSocket.OPEN) return false
    wsRef.current.send(JSON.stringify(payload))
    return true
  }, [])

  const close = useCallback(() => {
    if (!wsRef.current) return
    wsRef.current.close()
    wsRef.current = null
    setReadyState(WebSocket.CLOSED)
  }, [])

  useEffect(() => () => close(), [close])

  return {
    connect,
    send,
    close,
    readyState,
  }
}
