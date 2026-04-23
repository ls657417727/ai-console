import { useToast } from '@/hooks/use-toast'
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
  const activeUrlRef = useRef('')
  const [readyState, setReadyState] = useState<number>(WebSocket.CLOSED)
  const { message } = useToast()
  const buildUrl = useCallback(
    (chatId?: string) => {
      if (!appendChatId || !chatId) return wsUrl
      const hasQuery = wsUrl.includes('?')
      return `${wsUrl}${hasQuery ? '&' : '?'}chat_id=${chatId}`
    },
    [appendChatId, wsUrl]
  )

  const connect = useCallback(
    (chatId?: string) => {
      const isSecure = window.location.protocol === 'https:'
      const protocol = isSecure ? 'wss' : 'ws'
      const url = buildUrl(chatId)
      const nextUrl = `${protocol}://${url}`

      if (wsRef.current) {
        const isSameUrl = activeUrlRef.current === nextUrl
        if (isSameUrl && wsRef.current.readyState === WebSocket.OPEN)
          return Promise.resolve()
        if (isSameUrl && wsRef.current.readyState === WebSocket.CONNECTING) {
          return openPromiseRef.current ?? Promise.resolve()
        }
        const previousWs = wsRef.current
        wsRef.current = null
        openPromiseRef.current = null
        activeUrlRef.current = ''
        previousWs.close()
      }

      const openPromise = new Promise<void>((resolve, reject) => {
        let opened = false
        try {
          const ws = new WebSocket(nextUrl)
          wsRef.current = ws
          activeUrlRef.current = nextUrl
          setReadyState(ws.readyState)
          ws.onopen = () => {
            if (wsRef.current !== ws) return
            opened = true
            setReadyState(ws.readyState)
            onOpen?.()
            resolve()
            if (openPromiseRef.current === openPromise) {
              openPromiseRef.current = null
            }
          }
          ws.onmessage = (event) => {
            if (wsRef.current !== ws) return
            try {
              const data = JSON.parse(event.data)
              onMessage(data)
            } catch {
              onMessage(event.data)
            }
          }
          ws.onclose = () => {

            if (wsRef.current !== ws) return

            wsRef.current = null
            activeUrlRef.current = ''
            setReadyState(WebSocket.CLOSED)
            if (!opened) {
              reject(new Error('WebSocket closed before open'))
            }
            if (openPromiseRef.current === openPromise) {
              openPromiseRef.current = null
            }
            onClose?.()
          }
          ws.onerror = () => {
            if (wsRef.current !== ws) return
            wsRef.current = null
            activeUrlRef.current = ''
            setReadyState(WebSocket.CLOSED)
            if (!opened) {
              reject(new Error('WebSocket error before open'))
            }
            if (openPromiseRef.current === openPromise) {
              openPromiseRef.current = null
            }
            onError?.()
            message({
              variant: 'error',
              title: '网络或服务器错误，连接失败',
            })
          }
        } catch (error) {
          reject(error)
          if (openPromiseRef.current === openPromise) {
            openPromiseRef.current = null
          }
        }
      })

      openPromiseRef.current = openPromise
      return openPromise
    },
    [buildUrl, message, onClose, onError, onMessage, onOpen]
  )

  const send = useCallback((payload: Record<string, unknown>) => {
    if (!wsRef.current) return
    if (wsRef.current.readyState !== WebSocket.OPEN) return
    wsRef.current.send(JSON.stringify(payload))
  }, [])

  const close = useCallback(() => {
    const ws = wsRef.current
    wsRef.current = null
    openPromiseRef.current = null
    activeUrlRef.current = ''
    setReadyState(WebSocket.CLOSED)
    if (!ws) return
    ws.close()
  }, [])

  useEffect(() => () => close(), [close])

  return {
    connect,
    send,
    close,
    readyState,
  }
}
