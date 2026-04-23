import { useCallback, useEffect, useRef, useState } from 'react'

export type ChatWebSocketStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error'

type UseChatWebSocketOptions<TMessage> = {
  wsUrl?: string | null
  autoConnect?: boolean
  reconnect?: boolean
  reconnectAttempts?: number
  reconnectDelay?: number
  reconnectDelayMax?: number
  reconnectWindowMs?: number
  reconnectMaxInWindow?: number
  onMessage?: (data: TMessage) => void
  onOpen?: () => void
  onClose?: (event: CloseEvent) => void
  onError?: (event: Event) => void
}

const normalizeWsUrl = (rawUrl: string) => {
  if (/^wss?:\/\//i.test(rawUrl)) return rawUrl
  if (/^https?:\/\//i.test(rawUrl)) {
    return rawUrl.replace(/^http/i, 'ws')
  }
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${protocol}://${rawUrl}`
}

export const useChatWebSocket = <TMessage extends Record<string, unknown>>(
  options: UseChatWebSocketOptions<TMessage>
) => {
  const {
    wsUrl,
    autoConnect = true,
    reconnect = false,
    reconnectAttempts = 3,
    reconnectDelay = 800,
    reconnectDelayMax = 5000,
    reconnectWindowMs = 30000,
    reconnectMaxInWindow = reconnectAttempts + 1,
    onMessage,
    onOpen,
    onClose,
    onError,
  } = options
  const [status, setStatus] = useState<ChatWebSocketStatus>('idle')
  const [lastMessage, setLastMessage] = useState<TMessage | null>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const lastAutoConnectRef = useRef<string | null>(null)
  const openPromiseRef = useRef<Promise<boolean> | null>(null)
  const openResolverRef = useRef<((value: boolean) => void) | null>(null)
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reconnectAttemptRef = useRef(0)
  const closedByUserRef = useRef(false)
  const stableOpenTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const stableOpenAtRef = useRef<number | null>(null)
  const reconnectHistoryRef = useRef<number[]>([])
  const reconnectBlockedRef = useRef(false)
  const onMessageRef = useRef(onMessage)
  const onOpenRef = useRef(onOpen)
  const onCloseRef = useRef(onClose)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onMessageRef.current = onMessage
  }, [onMessage])

  useEffect(() => {
    onOpenRef.current = onOpen
  }, [onOpen])

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    onErrorRef.current = onError
  }, [onError])

  const createOpenPromise = () => {
    if (!openPromiseRef.current) {
      openPromiseRef.current = new Promise<boolean>((resolve) => {
        openResolverRef.current = resolve
      })
    }
    return openPromiseRef.current
  }

  const resolveOpenPromise = useCallback((value: boolean) => {
    openResolverRef.current?.(value)
    openResolverRef.current = null
    openPromiseRef.current = null
  }, [])

  const clearReconnectWindow = useCallback(() => {
    reconnectHistoryRef.current = []
    reconnectBlockedRef.current = false
  }, [])

  const pruneReconnectHistory = useCallback(() => {
    if (!reconnectWindowMs) return
    const now = Date.now()
    const windowStart = now - reconnectWindowMs
    const next = reconnectHistoryRef.current.filter((ts) => ts >= windowStart)
    reconnectHistoryRef.current = next
    if (reconnectBlockedRef.current && next.length <= reconnectMaxInWindow) {
      reconnectBlockedRef.current = false
    }
  }, [reconnectMaxInWindow, reconnectWindowMs])

  const recordReconnectAttempt = useCallback(() => {
    if (!reconnectWindowMs || reconnectMaxInWindow <= 0) return true
    const now = Date.now()
    const windowStart = now - reconnectWindowMs
    const next = reconnectHistoryRef.current.filter((ts) => ts >= windowStart)
    next.push(now)
    reconnectHistoryRef.current = next
    if (next.length > reconnectMaxInWindow) {
      reconnectBlockedRef.current = true
      return false
    }
    return true
  }, [reconnectMaxInWindow, reconnectWindowMs])

  const connect = useCallback(() => {
    if (!wsUrl) return
    pruneReconnectHistory()
    if (reconnectBlockedRef.current) {
      setStatus('error')
      resolveOpenPromise(false)
      return
    }
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    )
      return
    if (!recordReconnectAttempt()) {
      setStatus('error')
      resolveOpenPromise(false)
      return
    }
    closedByUserRef.current = false
    setStatus('connecting')
    createOpenPromise()
    const ws = new WebSocket(normalizeWsUrl(wsUrl))
    wsRef.current = ws

    ws.onopen = () => {
      setStatus('open')
      stableOpenAtRef.current = Date.now()
      if (stableOpenTimerRef.current) {
        clearTimeout(stableOpenTimerRef.current)
      }
      // Only reset attempts after the connection stays open for a short period.
      stableOpenTimerRef.current = setTimeout(() => {
        reconnectAttemptRef.current = 0
        clearReconnectWindow()
        stableOpenTimerRef.current = null
      }, 1500)
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current)
        reconnectTimerRef.current = null
      }
      resolveOpenPromise(true)
      onOpenRef.current?.()
    }
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as TMessage
        setLastMessage(data)
        onMessageRef.current?.(data)
      } catch {
        // ignore malformed payload
      }
    }
    ws.onclose = (event) => {
      setStatus('closed')
      wsRef.current = null
      if (stableOpenTimerRef.current) {
        clearTimeout(stableOpenTimerRef.current)
        stableOpenTimerRef.current = null
      }
      stableOpenAtRef.current = null
      resolveOpenPromise(false)
      if (reconnect && !closedByUserRef.current) {
        const nextAttempt = reconnectAttemptRef.current + 1
        if (nextAttempt <= reconnectAttempts && !reconnectTimerRef.current) {
          reconnectAttemptRef.current = nextAttempt
          const delay = Math.min(
            reconnectDelay * Math.pow(2, nextAttempt - 1),
            reconnectDelayMax
          )
          reconnectTimerRef.current = setTimeout(() => {
            reconnectTimerRef.current = null
            connect()
          }, delay)
        }
      }
      onCloseRef.current?.(event)
    }
    ws.onerror = (event) => {
      setStatus('error')
      wsRef.current = null
      if (stableOpenTimerRef.current) {
        clearTimeout(stableOpenTimerRef.current)
        stableOpenTimerRef.current = null
      }
      stableOpenAtRef.current = null
      resolveOpenPromise(false)
      if (reconnect && !closedByUserRef.current) {
        const nextAttempt = reconnectAttemptRef.current + 1
        if (nextAttempt <= reconnectAttempts && !reconnectTimerRef.current) {
          reconnectAttemptRef.current = nextAttempt
          const delay = Math.min(
            reconnectDelay * Math.pow(2, nextAttempt - 1),
            reconnectDelayMax
          )
          reconnectTimerRef.current = setTimeout(() => {
            reconnectTimerRef.current = null
            connect()
          }, delay)
        }
      }
      onErrorRef.current?.(event)
    }
  }, [
    reconnect,
    reconnectAttempts,
    reconnectDelay,
    reconnectDelayMax,
    clearReconnectWindow,
    pruneReconnectHistory,
    recordReconnectAttempt,
    resolveOpenPromise,
    wsUrl,
  ])

  const close = useCallback(() => {
    closedByUserRef.current = true
    reconnectAttemptRef.current = 0
    clearReconnectWindow()
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
    wsRef.current?.close()
    wsRef.current = null
  }, [clearReconnectWindow])

  const sendJson = useCallback((payload: Record<string, unknown>) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return false
    wsRef.current.send(JSON.stringify(payload))
    return true
  }, [])

  const ensureOpen = useCallback(
    async (timeoutMs = 2000) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) return true
      if (!wsUrl) return false
      if (
        wsRef.current?.readyState === WebSocket.CONNECTING ||
        wsRef.current?.readyState === WebSocket.OPEN
      ) {
        createOpenPromise()
      } else {
        connect()
      }
      const promise = createOpenPromise()
      return await Promise.race([
        promise,
        new Promise<boolean>((resolve) => {
          setTimeout(() => resolve(false), timeoutMs)
        }),
      ])
    },
    [connect, wsUrl]
  )

  useEffect(() => {
    if (!autoConnect) return
    if (!wsUrl) return
    if (lastAutoConnectRef.current === wsUrl) return
    clearReconnectWindow()
    reconnectAttemptRef.current = 0
    lastAutoConnectRef.current = wsUrl
    connect()
    return () => close()
  }, [autoConnect, clearReconnectWindow, close, connect, wsUrl])

  return {
    status,
    lastMessage,
    connect,
    close,
    sendJson,
    ensureOpen,
  }
}
