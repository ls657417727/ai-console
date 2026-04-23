import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, Spinner, Textarea } from '@gce/ui'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import appConfig from '@/config/app'
import { getApiBaseURL } from '@/lib/base-ur'
import { getToken } from '@/lib/token'
import { useToast } from '@/hooks/use-toast'
import MarkdownRender from '@/components/markdown/markdown-render'
import SendIcon from '@/assets/imgs/send-icon.png'

type ChatMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  variant?: 'error'
  isThinking?: boolean
}

type PromptOptimizeDialogProps = {
  open: boolean
  setOpen: (open: boolean) => void
  prompt: string
  type?: number
  onApply?: (content: string) => void
}

const createMessageId = () => `${Date.now()}-${Math.random().toString(16).slice(2)}`

const extractChunkText = (raw: string) => {
  const text = raw.trim()
  if (!text || text === '[DONE]') return ''
  try {
    const parsed = JSON.parse(text)
    if (typeof parsed === 'string') return parsed
    const candidate =
      parsed?.data?.content ??
      parsed?.data?.message ??
      parsed?.data?.text ??
      parsed?.content ??
      parsed?.message ??
      parsed?.text ??
      parsed?.data
    if (typeof candidate === 'string') return candidate
    if (candidate === undefined || candidate === null) return text
    return typeof candidate === 'object' ? JSON.stringify(candidate) : String(candidate)
  } catch {
    return text
  }
}

export default function PromptOptimizeDialog({
  open,
  setOpen,
  prompt,
  type,
  onApply,
}: PromptOptimizeDialogProps) {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const autoDemand = t('space:prompt.optimize.autoDemand')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [finalPrompt, setFinalPrompt] = useState('')
  const controllerRef = useRef<AbortController | null>(null)
  const requestIdRef = useRef<string | null>(null)
  const assistantContentRef = useRef('')
  const assistantIdRef = useRef<string | null>(null)
  const hasErrorRef = useRef(false)
  const endRef = useRef<HTMLDivElement | null>(null)

  const disabled = streaming
  const hasPrompt = useMemo(() => !!prompt?.trim(), [prompt])

  const resetState = useCallback(() => {
    setMessages([])
    setInputValue('')
    setStreaming(false)
    setFinalPrompt('')
    hasErrorRef.current = false
    assistantIdRef.current = null
  }, [])

  const abortStream = useCallback(() => {
    if (controllerRef.current) {
      controllerRef.current.abort()
      controllerRef.current = null
    }
    requestIdRef.current = null
  }, [])

  useEffect(() => {
    if (!open) {
      abortStream()
      resetState()
      return
    }
    resetState()
  }, [abortStream, open, resetState])

  useEffect(() => {
    if (!open) return
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, open])

  const appendAssistantChunk = useCallback((assistantId: string, chunk: string) => {
    if (!chunk) return
    assistantContentRef.current += chunk
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === assistantId ? { ...msg, content: msg.content + chunk, isThinking: false } : msg
      )
    )
  }, [])

  const pushErrorMessage = useCallback((message: string) => {
    if (!message) return
    hasErrorRef.current = true
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === assistantIdRef.current ? { ...msg, isThinking: false } : msg
      )
    )
    setMessages((prev) => [
      ...prev,
      { id: createMessageId(), role: 'assistant', content: message, variant: 'error' },
    ])
  }, [])

  const extractErrorMessage = (raw?: string) => {
    if (!raw) return ''
    const trimmed = raw.trim()
    if (!trimmed) return ''
    if (/^Error code:\s*\d+/i.test(trimmed)) {
      return t('space:prompt.optimize.errorPrefix', { message: trimmed })
    }
    try {
      const parsed = JSON.parse(trimmed)
      const errorMessage =
        parsed?.error?.message ||
        parsed?.data?.error?.message ||
        parsed?.message ||
        parsed?.data?.message
      return errorMessage
        ? t('space:prompt.optimize.errorPrefix', { message: errorMessage })
        : ''
    } catch {
      return ''
    }
  }

  const parseSsePayload = (raw: string) => {
    const errorMessage = extractErrorMessage(raw)
    if (errorMessage) {
      return { error: errorMessage }
    }
    return { text: extractChunkText(raw) }
  }

  const streamOptimize = useCallback(
    async (demand: string) => {
      if (!hasPrompt) {
        toast.error(t('prompt.optimize.fillTemplateFirst'))
        return
      }
      const trimmedDemand = demand.trim()
      if (!trimmedDemand) {
        toast.error(t('prompt.optimize.inputDemand'))
        return
      }

      abortStream()
      const requestId = createMessageId()
      requestIdRef.current = requestId
      const controller = new AbortController()
      controllerRef.current = controller
      assistantContentRef.current = ''
      setFinalPrompt('')
      hasErrorRef.current = false

      const userId = createMessageId()
      const assistantId = createMessageId()
      assistantIdRef.current = assistantId
      setMessages((prev) => [
        ...prev,
        { id: userId, role: 'user', content: trimmedDemand },
        { id: assistantId, role: 'assistant', content: '', isThinking: true },
      ])

      setStreaming(true)

      try {
        const token = getToken()
        const response = await fetch(
          `${getApiBaseURL()}/atai-agent-platform/api/v1/promptTemplate/optimize`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'text/event-stream',
              'app-id': 'app-0001',
              ...(token ? { [appConfig.localStorage.tokenKey]: token } : {}),
            },
            credentials: 'include',
            body: JSON.stringify({
              demand: trimmedDemand,
              existingPrompt: prompt,
              type,
              optimizeType: 1,
            }),
            signal: controller.signal,
          }
        )

        const contentType = response.headers.get('content-type')?.toLowerCase() ?? ''
        if (!response.ok) {
          const errorText = await response.text()
          pushErrorMessage(
            extractErrorMessage(errorText) || t('space:prompt.optimize.requestFailed')
          )
          return
        }

        if (!contentType.includes('text/event-stream')) {
          const rawText = await response.text()
          const errorMessage = extractErrorMessage(rawText)
          if (errorMessage) {
            pushErrorMessage(errorMessage)
            return
          }
          appendAssistantChunk(assistantId, rawText)
          return
        }

        if (!response.body) {
          pushErrorMessage(t('space:prompt.optimize.requestFailed'))
          return
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        let streamDone = false
        let hasStreamData = false
        while (!streamDone) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const normalized = buffer.replace(/\r\n/g, '\n')
          const parts = normalized.split('\n\n')
          buffer = parts.pop() ?? ''

          for (const part of parts) {
            const lines = part.split('\n')
            const dataLines = lines
              .filter((line) => line.startsWith('data:'))
              .map((line) => line.slice(5).trimStart())
            const raw = dataLines.join('\n')
            if (!raw) continue
            if (raw.trim() === '[DONE]') {
              streamDone = true
              break
            }
            const payload = parseSsePayload(raw)
            if (payload.error) {
              pushErrorMessage(payload.error)
              streamDone = true
              break
            }
            if (payload.text) {
              appendAssistantChunk(assistantId, payload.text)
              hasStreamData = true
            }
          }
        }
        if (!hasStreamData) {
          const tail = buffer.trim()
          if (tail) {
            const errorMessage = extractErrorMessage(tail)
            if (errorMessage) {
              pushErrorMessage(errorMessage)
            } else {
              appendAssistantChunk(assistantId, tail)
            }
          }
        }
      } catch (error: any) {
        if (error?.name !== 'AbortError') {
          pushErrorMessage(t('space:prompt.optimize.tryLater'))
        }
      } finally {
        if (requestIdRef.current === requestId) {
          setStreaming(false)
          requestIdRef.current = null
          controllerRef.current = null
          if (assistantIdRef.current) {
            const currentId = assistantIdRef.current
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === currentId ? { ...msg, isThinking: false } : msg
              )
            )
            assistantIdRef.current = null
          }
          if (!hasErrorRef.current) {
            setFinalPrompt(assistantContentRef.current.trim())
          }
        }
      }
    },
    [abortStream, appendAssistantChunk, hasPrompt, prompt, pushErrorMessage, toast, type]
  )

  const handleSend = () => {
    if (disabled) return
    void streamOptimize(inputValue)
    setInputValue('')
  }

  const handleAutoOptimize = () => {
    if (disabled) return
    void streamOptimize(autoDemand)
  }

  const handleStop = () => {
    abortStream()
    setStreaming(false)
    if (assistantIdRef.current) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === assistantIdRef.current ? { ...msg, isThinking: false } : msg
        )
      )
      assistantIdRef.current = null
    }
    if (!hasErrorRef.current) {
      setFinalPrompt(assistantContentRef.current.trim())
    }
  }

  const handleAction = () => {
    if (streaming) {
      handleStop()
      return
    }
    handleSend()
  }

  const handleApply = () => {
    if (!finalPrompt.trim()) return
    onApply?.(finalPrompt.trim())
    setOpen(false)
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/20 pointer-events-auto"
      onClick={() => setOpen(false)}
    >
      <div
        className="relative w-[760px] max-h-[90vh] max-w-[92vw] rounded-[16px] bg-gradient-to-b from-[#F4F7FF] via-[#F9FAFF] to-[#F9FAFF] shadow-[0_24px_80px_rgba(15,23,42,0.22)] pointer-events-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-4 top-2 z-10 rounded-full p-2 text-text-regular transition hover:bg-black/5"
          onClick={() => setOpen(false)}
          aria-label={t('prompt.optimize.close')}
        >
          <X className="size-5" />
        </button>

        <div className="flex h-full flex-col">
          <div className="flex items-center gap-3 px-5 pt-5 pr-14">
            <div className="text-xs text-text-regular">
              {hasPrompt ? t('prompt.optimize.hintWithPrompt') : t('prompt.optimize.hintWithoutPrompt')}
            </div>
          </div>

          <div className="max-h-[400px] overflow-y-auto px-5 py-4 pt-4">
            {messages.length ? (
              <div className="flex flex-col gap-3 text-sm">
                {messages.map((msg) => {
                  if (msg.role === 'assistant' && !msg.isThinking && !msg.content) return null
                  if (msg.role === 'user' && !msg.content) return null

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-3 py-2 whitespace-pre-wrap break-words overflow-hidden ${msg.role === 'user'
                          ? 'bg-[#E9F0FF] text-text-primary border border-[#D7E3FF]'
                          : msg.variant === 'error'
                            ? 'bg-red-50 border border-red-200 text-red-600'
                            : 'bg-white border border-[#E8EBF2]'
                          }`}
                      >
                        {msg.role === 'assistant' && msg.isThinking ? (
                          <div className="flex items-center gap-2 text-xs text-text-regular">
                            <Spinner className="h-3 w-3" />
                            <span>{t('prompt.optimize.thinking')}</span>
                          </div>
                        ) : msg.role === 'assistant' && !msg.variant ? (
                          <MarkdownRender content={msg.content || ''} />
                        ) : (
                          msg.content
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : null}
            <div ref={endRef} />
          </div>
          <div className='flex items-center justify-between px-6 py-2'>
            {finalPrompt ? (
              <Button
                variant='ghost'
                size={'sm'}
                onClick={handleApply}
                className='text-[12px] text-primary'
              >
                {t('prompt.optimize.apply')}
              </Button>
            ) : <div></div>}
            <Button size="sm" onClick={handleAutoOptimize} disabled={disabled || !hasPrompt} className='text-[12px]'>
              {t('prompt.optimize.auto')}
            </Button>
          </div>
          <div className="px-5 pb-5">
            <div className="rounded-2xl border border-[#DFE3EC] bg-white px-4 py-3 shadow-sm">
              <Textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t('prompt.optimize.demandPlaceholder')}
                className="min-h-[0px] resize-none border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
                disabled={disabled}
              />
              <div className="mt-2 flex items-center justify-end">
                {!streaming ? (
                  <button
                    type="button"
                    className={`flex items-center justify-center size-8 rounded-full text-white hover:shadow-lg transition-all duration-200 disabled:opacity-60 disabled:hover:cursor-not-allowed ${!inputValue.trim() || !hasPrompt ? 'opacity-90 cursor-not-allowed bg-primary/70' : 'bg-primary hover:bg-primary/90'}`}
                    disabled={!inputValue.trim() || !hasPrompt}
                    onClick={handleAction}
                  >
                    <img src={SendIcon} alt="" />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="flex items-center justify-center size-8 rounded-full text-white hover:shadow-lg transition-all duration-200 bg-black/90 hover:bg-black"
                    onClick={handleAction}
                  >
                    <div className='size-[10px] rounded-[2px] bg-background'></div>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
