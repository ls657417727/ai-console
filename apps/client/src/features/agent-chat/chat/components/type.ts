import type { ReactNode } from 'react'
import type { ChatMessagePayload } from '../chat-message-types'
import type { AttachmentRef, StandardMessage } from '../types'

export type MessageItemProps = {
  message: StandardMessage
  flowLogo?: string
  hideChart?: boolean
}

export type MessageBubbleProps = {
  role: 'user' | 'assistant' | 'system'
  category?: string
  children: ReactNode
}

export type MessageContentProps = {
  role: 'user' | 'assistant' | 'system'
  text: string
}

export type MessageMetaProps = {
  thought?: string
  reasoning?: string
}

export type MessageChooseType = 'choose' | 'input'

export type MessageChooseValue = string | number

export type MessageChooseProps = {
  message: StandardMessage
  type?: MessageChooseType
  hideChart?: boolean
}

export type MessageThinkingProps = {
  text: string
  pending?: boolean
}

export type FileListProps = {
  files: AttachmentRef[]
  alignRight?: boolean
}

export type DispatchOutputMessageEventParams = {
  payload: ChatMessagePayload
  message: StandardMessage
  value: MessageChooseValue
}
