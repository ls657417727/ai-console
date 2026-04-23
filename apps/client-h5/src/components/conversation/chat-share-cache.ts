import type { HomeMessage } from '@/pages/home/types'

export type ChatShareSnapshot = {
  conversationId: string
  flowId: number
  messages: HomeMessage[]
  currentPage: number
  hasMore: boolean
  updatedAt: number
}

const chatShareSnapshotCache = new Map<string, ChatShareSnapshot>()

const getChatShareSnapshotKey = (conversationId: string, flowId: number) =>
  `${conversationId}::${flowId}`

const cloneMessage = (message: HomeMessage): HomeMessage => ({
  ...message,
  attachments: message.attachments?.map((attachment) => ({ ...attachment })),
})

export const setChatShareSnapshot = ({
  conversationId,
  flowId,
  messages,
  currentPage = 1,
  hasMore = true,
}: {
  conversationId: string
  flowId: number
  messages: HomeMessage[]
  currentPage?: number
  hasMore?: boolean
}) => {
  if (!conversationId) return

  chatShareSnapshotCache.set(getChatShareSnapshotKey(conversationId, flowId), {
    conversationId,
    flowId,
    messages: messages.filter((item) => !item.pending).map(cloneMessage),
    currentPage: Math.max(1, currentPage),
    hasMore: Boolean(hasMore),
    updatedAt: Date.now(),
  })
}

export const getChatShareSnapshot = (
  conversationId: string,
  flowId: number
) => {
  const snapshot = chatShareSnapshotCache.get(
    getChatShareSnapshotKey(conversationId, flowId)
  )
  if (!snapshot) return null

  return {
    conversationId: snapshot.conversationId,
    flowId: snapshot.flowId,
    messages: snapshot.messages.map(cloneMessage),
    currentPage: snapshot.currentPage,
    hasMore: snapshot.hasMore,
    updatedAt: snapshot.updatedAt,
  } satisfies ChatShareSnapshot
}

export const deleteChatShareSnapshot = (
  conversationId: string,
  flowId: number
) => {
  if (!conversationId) return
  chatShareSnapshotCache.delete(getChatShareSnapshotKey(conversationId, flowId))
}

export const clearChatShareSnapshot = () => {
  chatShareSnapshotCache.clear()
}
