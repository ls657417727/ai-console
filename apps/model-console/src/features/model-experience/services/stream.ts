import appConfig from '@/config/app'
import { i18n } from '@/i18n'
import type { ChatCompleteDTO } from '@/servers/api/atai-agent-training/ataiAgentTraining.schemas'
import { getApiBaseURL } from '@/lib/base-ur'
import {
  connectSseStream,
  extractDeltaText,
  isRecord,
  readNumber,
  readString,
} from '@/lib/sse'
import { getToken } from '@/lib/token'

function buildStreamUrl() {
  const baseURL = getApiBaseURL() || ''
  return new URL(
    `${baseURL}/atai-agent-training/api/chat/complete`,
    window.location.origin
  ).toString()
}

function readPayloadString(payload: Record<string, unknown>, keys: string[]) {
  const direct = readString(payload, keys)
  if (direct) return direct

  const data = payload.data
  if (isRecord(data)) {
    return readString(data, keys)
  }

  return undefined
}

function readContentChunk(payload: Record<string, unknown>) {
  return readPayloadString(payload, ['content', 'text', 'message'])
}

export type ModelExperienceStreamMeta = {
  sessionId?: string
  requestId?: string
  remoteConversationId?: string
  messageId?: string
}

function resolveRemoteConversationId(
  payload: Record<string, unknown>,
  sessionId?: string
) {
  const explicitRemoteConversationId = readPayloadString(payload, [
    'remoteConversationId',
    'remote_conversation_id',
  ])

  if (explicitRemoteConversationId) {
    return explicitRemoteConversationId
  }

  const conversationId = readPayloadString(payload, [
    'conversationId',
    'conversation_id',
    'chatId',
    'chat_id',
  ])

  if (conversationId && conversationId !== sessionId) {
    return conversationId
  }

  return undefined
}

function mergeStreamMeta(
  currentMeta: ModelExperienceStreamMeta,
  payload: Record<string, unknown>
) {
  return {
    sessionId:
      readPayloadString(payload, ['sessionId', 'session_id']) ||
      currentMeta.sessionId,
    requestId:
      readPayloadString(payload, ['requestId', 'request_id']) ||
      currentMeta.requestId,
    remoteConversationId:
      resolveRemoteConversationId(payload, currentMeta.sessionId) ||
      currentMeta.remoteConversationId,
    messageId:
      readPayloadString(payload, ['messageId', 'message_id']) ||
      currentMeta.messageId,
  }
}

export type ModelExperienceStreamResult = {
  assistantText: string
  reasoningText: string
  finalPayload?: Record<string, unknown>
  aborted: boolean
  meta: ModelExperienceStreamMeta
}

export async function streamModelExperience({
  payload,
  signal,
  onMessageDelta,
  onReasoningDelta,
  onMeta,
}: {
  payload: ChatCompleteDTO
  signal?: AbortSignal
  onMessageDelta?: (chunk: string, payload?: Record<string, unknown>) => void
  onReasoningDelta?: (chunk: string, payload?: Record<string, unknown>) => void
  onMeta?: (
    meta: ModelExperienceStreamMeta,
    payload?: Record<string, unknown>
  ) => void
}) {
  const token = getToken()
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
    'app-id': 'app-0003',
  }
  if (token) {
    headers[appConfig.localStorage.tokenKey] = token
  }

  const controller = new AbortController()
  let assistantText = ''
  let reasoningText = ''
  let streamFinished = false
  let receivedBusinessPayload = false
  let streamError: Error | undefined
  let finalPayload: Record<string, unknown> | undefined
  let meta: ModelExperienceStreamMeta = {
    sessionId: payload.conversationId,
  }

  const abort = () => controller.abort()
  if (signal) {
    if (signal.aborted) {
      abort()
    } else {
      signal.addEventListener('abort', abort, { once: true })
    }
  }

  try {
    await connectSseStream({
      url: buildStreamUrl(),
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
      async onOpen(response) {
        if (!response.ok) {
          throw new Error(
            i18n.t('page.modelExperience.toast.streamConnectFailed')
          )
        }
      },
      onMessage(event) {
        if (!event.data) return
        let payload: unknown
        try {
          payload = JSON.parse(event.data)
        } catch {
          return
        }
        if (!isRecord(payload)) return

        const nextMeta = mergeStreamMeta(meta, payload)
        if (
          nextMeta.requestId !== meta.requestId ||
          nextMeta.remoteConversationId !== meta.remoteConversationId ||
          nextMeta.messageId !== meta.messageId ||
          nextMeta.sessionId !== meta.sessionId
        ) {
          meta = nextMeta
          onMeta?.(meta, payload)
        }

        const statusCode = readNumber(payload, ['statusCode', 'status_code'])
        if (typeof statusCode === 'number' && statusCode >= 400) {
          streamFinished = true
          streamError = new Error(
            readString(payload, ['message', 'detail']) ||
              i18n.t('page.modelExperience.toast.streamResponseAbnormal')
          )
          throw streamError
        }

        if (payload.final === true) {
          finalPayload = payload
          streamFinished = true
          if (
            !meta.requestId ||
            !meta.messageId ||
            !meta.remoteConversationId
          ) {
            meta = mergeStreamMeta(meta, payload)
            onMeta?.(meta, payload)
          }
          controller.abort()
          return
        }

        // 处理 contentType 类型的消息（错误或系统消息）
        const contentType = readString(payload, ['contentType', 'content_type'])
        if (contentType === 'error') {
          const errorMessage =
            readString(payload, ['content', 'message']) ||
            i18n.t('page.modelExperience.toast.streamResponseAbnormal')
          streamFinished = true
          streamError = new Error(errorMessage)
          throw streamError
        }

        if (contentType === 'system') {
          // 系统消息结束
          streamFinished = true
          controller.abort()
          return
        }

        if (contentType === 'thinking') {
          receivedBusinessPayload = true
          const reasoningChunk =
            extractDeltaText(payload, 'think') || readContentChunk(payload)
          if (reasoningChunk) {
            reasoningText += reasoningChunk
            onReasoningDelta?.(reasoningChunk, payload)
          }
          return
        }

        if (contentType === 'data') {
          receivedBusinessPayload = true
          const messageChunk =
            extractDeltaText(payload, 'text') || readContentChunk(payload)
          if (messageChunk) {
            assistantText += messageChunk
            onMessageDelta?.(messageChunk, payload)
          }
          return
        }

        const eventType = readString(payload, ['event'])
        if (eventType === 'on_message_delta') {
          receivedBusinessPayload = true
          const messageChunk = extractDeltaText(payload, 'text')
          if (messageChunk) {
            assistantText += messageChunk
            onMessageDelta?.(messageChunk, payload)
          }
          const reasoningChunk = extractDeltaText(payload, 'think')
          if (reasoningChunk) {
            reasoningText += reasoningChunk
            onReasoningDelta?.(reasoningChunk, payload)
          }
          return
        }

        if (eventType === 'on_reasoning_delta') {
          receivedBusinessPayload = true
          const reasoningChunk = extractDeltaText(payload, 'think')
          if (reasoningChunk) {
            reasoningText += reasoningChunk
            onReasoningDelta?.(reasoningChunk, payload)
          }
        }
      },
      onClose() {
        if (!streamFinished && !controller.signal.aborted) {
          if (receivedBusinessPayload) {
            streamFinished = true
            return
          }
          throw new Error(
            i18n.t('page.modelExperience.toast.streamClosedUnexpectedly')
          )
        }
      },
      onError(error) {
        if (controller.signal.aborted) return
        streamError =
          error instanceof Error
            ? error
            : new Error(i18n.t('page.modelExperience.toast.streamFailed'))
      },
    })
  } catch (error) {
    const abortError =
      (error instanceof Error && error.name === 'AbortError') ||
      (isRecord(error) && readString(error, ['name']) === 'AbortError')

    if (!abortError) {
      throw (
        streamError ??
        (error instanceof Error
          ? error
          : new Error(i18n.t('page.modelExperience.toast.streamFailed')))
      )
    }

    if (!streamFinished && !signal?.aborted) {
      throw (
        streamError ??
        new Error(i18n.t('page.modelExperience.toast.streamInterrupted'))
      )
    }
  } finally {
    if (signal) {
      signal.removeEventListener('abort', abort)
    }
  }

  return {
    assistantText,
    reasoningText,
    finalPayload,
    aborted: !streamFinished,
    meta,
  } satisfies ModelExperienceStreamResult
}
