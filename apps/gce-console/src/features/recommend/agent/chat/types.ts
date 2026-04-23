import type {
  ChatSearchResultItem,
  ChatMessageFile,
  ChatMessageType,
  InputFormSchema,
} from '@/features/space/build/flow/FlowChat/chat-type'
import type { ChatChartPayload } from '@/components/chat-chart'

export type AttachmentRef = {
  name: string
  path?: string
  url?: string
  type?: string
  id?: string
  file_id?: string
  raw?: ChatMessageFile
}

export type MessageMetaOrderItem = 'reasoning' | 'searchResults'

export type StandardMessage = {
  id: string
  role: 'user' | 'assistant' | 'system'
  text: string
  category: string
  files: AttachmentRef[]
  thought?: string
  reasoning?: string
  searchResults?: ChatSearchResultItem[]
  metaOrder?: MessageMetaOrderItem[]
  chart?: ChatChartPayload | null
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

export type {
  ChatMessageType,
  InputFormSchema,
  ChatMessageFile,
  ChatSearchResultItem,
}
