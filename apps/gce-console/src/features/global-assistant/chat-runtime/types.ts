import type { ChatMessageFile } from '@/features/space/build/flow/FlowChat/chat-type'
import type { ChatChartPayload } from '@/components/chat-chart'

/**
 * 全局助手对话运行时类型定义。
 * 该文件只承载类型，不包含任何状态或副作用逻辑。
 */

export type ChatRole = 'user' | 'assistant' | 'system'

export type WsAssistantMessage = {
  category?: string
  type?: string
  chat_id?: string | null
  message?: unknown
  message_id?: string | number | null
  receiver?: { is_self?: boolean } | null
  extra?: string
  intermediate_steps?: string
  files?: ChatMessageFile[]
  chart?: ChatChartPayload | null
  [key: string]: unknown
}

export type GlobalAssistantMessage = {
  id: string
  role: ChatRole
  text: string
  category: string
  thought?: string
  reasoning?: string
  files?: ChatMessageFile[]
  chart?: ChatChartPayload | null
  end?: boolean
  createdAt: number
  messageId?: number
}

export type SessionMode = 'fresh' | 'history'

export type InputLockState = {
  locked: boolean
  reason: string
}

export type StopState = {
  show: boolean
  disable: boolean
}

export type HistoryTimeRange = {
  start: number
  end: number
}

export type UseGlobalAssistantChatParams = {
  wsUrl: string
  assistantId: number
  assistantName: string
  assistantDescription?: string
  enableHistory?: boolean
  includeChatId?: boolean
}
