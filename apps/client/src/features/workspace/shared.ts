import type { WorkspaceConversation } from './types'

export const WORKSPACE_CONVERSATION_EVENT = 'workspace:conversation-change'

export type WorkspaceConversationEventDetail = {
  conversationId: string | null
  source: 'workspace' | 'sidebar' | 'agent'
  reason?: 'select' | 'new' | 'list'
}

const canUseWindow = () => typeof window !== 'undefined'

const workspaceConversationInfoCache = new Map<string, WorkspaceConversation>()

export const cacheWorkspaceConversationInfo = (
  conversation: WorkspaceConversation
) => {
  if (!conversation.conversationId) return
  workspaceConversationInfoCache.set(conversation.conversationId, conversation)
}

export const takeWorkspaceConversationInfo = (
  conversationId: string
): WorkspaceConversation | null => {
  const cached = workspaceConversationInfoCache.get(conversationId) || null
  if (cached) {
    workspaceConversationInfoCache.delete(conversationId)
  }
  return cached
}

// 从当前 URL 读取 workspace 会话 ID（dialogId）。
export const getWorkspaceActiveConversationId = () => {
  if (!canUseWindow()) return null
  const raw = new URLSearchParams(window.location.search).get('dialogId')
  const value = raw?.trim()
  return value || null
}

// 广播会话变更事件，不再写入本地存储。
export const setWorkspaceActiveConversationId = (
  conversationId: string | null,
  source: WorkspaceConversationEventDetail['source'],
  reason: WorkspaceConversationEventDetail['reason'] = 'select',
  broadcast = false
) => {
  if (!canUseWindow()) return
  if (!broadcast) return
  window.dispatchEvent(
    new CustomEvent<WorkspaceConversationEventDetail>(
      WORKSPACE_CONVERSATION_EVENT,
      {
        detail: {
          conversationId,
          source,
          reason,
        },
      }
    )
  )
}
