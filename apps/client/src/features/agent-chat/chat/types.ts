import type { ChatChartPayload } from '@/components/chat-chart'
import type {
  ChatMessageFile,
  ChatMessageType,
  InputFormSchema,
} from './chat-message-types'

export type AttachmentRef = {
  name: string
  path?: string
  url?: string
  type?: string
  raw?: ChatMessageFile
}

export type AiDataScene = 'dashboard' | 'excel' | 'database'

export type StandardMessage = {
  id: string
  role: 'user' | 'assistant' | 'system'
  text: string
  category: string
  files: AttachmentRef[]
  thought?: string
  reasoning?: string
  chart?: ChatChartPayload | null
  hasOptions?: boolean
  createdAt?: string
  isEnd?: boolean
  raw: ChatMessageType
}

export type StepItem = {
  id: string
  name: string
  status: 'pending' | 'running' | 'success' | 'error'
  detail?: string
  time?: string
}

export type ChatRuntimeState = {
  inputLocked: boolean
  inputReason: string
  guideQuestions: string[]
}

export type { ChatMessageType, InputFormSchema, ChatMessageFile }
