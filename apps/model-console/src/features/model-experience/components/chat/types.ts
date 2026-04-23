import type * as React from 'react'

export type ChatPlaygroundMessageStatus = 'default' | 'error'

export type ChatPlaygroundMode = {
  id: string
  title: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  active?: boolean
  disabled?: boolean
  onClick?: () => void
}

export type ChatPlaygroundHistoryItem = {
  id: string
  label: React.ReactNode
  active?: boolean
  disabled?: boolean
  meta?: React.ReactNode
  onClick?: () => void
}

export type ChatPlaygroundMessageAction = {
  id: string
  icon: React.ReactNode
  label?: React.ReactNode
  onClick?: () => void
  disabled?: boolean
  active?: boolean
}

export type ChatPlaygroundMessageFeedbackType = 'NONE' | 'LIKE' | 'DISLIKE'

export type ChatPlaygroundMessageMeta = {
  copyText?: string
  messageId?: string
  feedbackType?: ChatPlaygroundMessageFeedbackType
}

export type ChatPlaygroundMessage = {
  id: string
  role: 'assistant' | 'user' | 'panel' | 'event'
  title?: React.ReactNode
  content: React.ReactNode
  actions?: ChatPlaygroundMessageAction[]
  avatar?: React.ReactNode
  trailing?: React.ReactNode
  loading?: boolean
  animate?: boolean
  status?: ChatPlaygroundMessageStatus
  meta?: ChatPlaygroundMessageMeta
  collapsible?: boolean
  defaultCollapsed?: boolean
  autoCollapseOnComplete?: boolean
}

export type ChatPlaygroundComposerAction = {
  id: string
  label: React.ReactNode
  icon?: React.ReactNode
  active?: boolean
  disabled?: boolean
  onClick?: () => void
}

export type ChatPlaygroundClassNames = {
  root?: string
  body?: string
  history?: string
  content?: string
  header?: string
  messagesViewport?: string
  messagesInner?: string
  floatingActionContainer?: string
  composerWrapper?: string
  composerCard?: string
  composerTextarea?: string
  composerFooter?: string
}

export type ChatPlaygroundLayout = {
  historyWidth?: number | string
  headerHeight?: number | string
  composerMinHeight?: number | string
  bodyMinHeight?: number | string
  messageGap?: number | string
}

export interface ChatPlaygroundProps {
  title: React.ReactNode
  modes?: ChatPlaygroundMode[]
  historyTitle?: React.ReactNode
  createConversationLabel?: React.ReactNode
  historyItems: ChatPlaygroundHistoryItem[]
  onCreateConversation?: () => void
  headerLabel?: React.ReactNode
  modelName: React.ReactNode
  modelIcon?: React.ReactNode
  modelControl?: React.ReactNode
  onModelClick?: () => void
  headerTrailing?: React.ReactNode
  status?: React.ReactNode
  messages: ChatPlaygroundMessage[]
  hasMoreMessages?: boolean
  loadingMoreMessages?: boolean
  onLoadMoreMessages?: () => void
  floatingAction?: React.ReactNode
  prompt: string
  onPromptChange?: (value: string) => void
  onPromptKeyDown?: (event: React.KeyboardEvent<HTMLTextAreaElement>) => void
  onSend?: () => void
  promptPlaceholder?: string
  composerHint?: React.ReactNode
  composerActions?: ChatPlaygroundComposerAction[]
  attachmentLabel?: React.ReactNode
  onAttachmentClick?: () => void
  submitDisabled?: boolean
  sessionSwitching?: boolean
  modelSwitching?: boolean
  paramUpdating?: boolean
  renderMode?: (mode: ChatPlaygroundMode) => React.ReactNode
  renderHistoryItem?: (item: ChatPlaygroundHistoryItem) => React.ReactNode
  renderMessage?: (message: ChatPlaygroundMessage) => React.ReactNode
  messageRenderers?: Partial<
    Record<
      ChatPlaygroundMessage['role'],
      (message: ChatPlaygroundMessage) => React.ReactNode
    >
  >
  emptyState?: React.ReactNode
  contentBeforeMessages?: React.ReactNode
  contentAfterMessages?: React.ReactNode
  composerLeading?: React.ReactNode
  composerTrailing?: React.ReactNode
  composerSendAction?: React.ReactNode
  composerFooterStart?: React.ReactNode
  composerFooterEnd?: React.ReactNode
  className?: string
  classNames?: ChatPlaygroundClassNames
  layout?: ChatPlaygroundLayout
}
