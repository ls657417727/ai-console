import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { fetchWorkspaceConversations } from '../api'
import {
  setWorkspaceActiveConversationId,
  type WorkspaceConversationEventDetail,
} from '../shared'
import type { WorkspaceConversation } from '../types'
import { getImageUrlById } from '@/lib/utils'

/** flowId 不为 0 视为智能体会话 */
export const isAgentConversation = (conversation: WorkspaceConversation) =>
  conversation.flowId !== 0

/**
 * 解析会话列表里的 flowLogo(fileId)，返回可直接用于 img.src 的 URL 映射
 * key: flowLogo(fileId)
 * value: image URL
 */
export const useAgentConversationLogoMap = (
  conversations: WorkspaceConversation[]
) => {
  const [agentLogoMap, setAgentLogoMap] = useState<Record<string, string>>({})

  useEffect(() => {
    const logoIds = Array.from(
      new Set(
        conversations
          .filter(isAgentConversation)
          .map((item) => item.flowLogo?.trim())
          .filter((item): item is string => Boolean(item))
      )
    )
    if (!logoIds.length) return

    let cancelled = false
    void Promise.all(
      logoIds.map(async (id) => {
        const url = await getImageUrlById(id)
        return [id, url] as const
      })
    ).then((pairs) => {
      if (cancelled) return
      setAgentLogoMap((prev) => {
        let changed = false
        const next = { ...prev }
        for (const [id, url] of pairs) {
          if (!url || prev[id] === url) continue
          next[id] = url
          changed = true
        }
        return changed ? next : prev
      })
    })

    return () => {
      cancelled = true
    }
  }, [conversations])

  return agentLogoMap
}

type UseWorkspaceConversationListOptions = {
  pageSize: number
  flowId?: number
}

// useWorkspaceConversationList: 封装 use Workspace Conversation List 相关的状态与副作用逻辑。
export const useWorkspaceConversationList = ({
  pageSize,
  flowId,
}: UseWorkspaceConversationListOptions) => {
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [conversations, setConversations] = useState<WorkspaceConversation[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(true)

  const reloadConversations = useCallback(async () => {
    setLoading(true)
    try {
      const list = await fetchWorkspaceConversations({
        page: 1,
        limit: pageSize,
        flowId,
      })
      setConversations(list)
      setPage(1)
      setHasMore(list.length >= pageSize)
      return list
    } finally {
      setLoading(false)
    }
  }, [flowId, pageSize])

  const loadMoreConversations = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return []
    const nextPage = page + 1

    setLoadingMore(true)
    try {
      const list = await fetchWorkspaceConversations({
        page: nextPage,
        limit: pageSize,
        flowId,
      })

      setConversations((prev) => {
        const seen = new Set(prev.map((item) => item.conversationId))
        const nextItems = list.filter((item) => !seen.has(item.conversationId))
        return [...prev, ...nextItems]
      })
      setPage(nextPage)
      setHasMore(list.length >= pageSize)
      return list
    } finally {
      setLoadingMore(false)
    }
  }, [flowId, hasMore, loading, loadingMore, page, pageSize])

  return {
    loading,
    loadingMore,
    conversations,
    setConversations,
    page,
    hasMore,
    reloadConversations,
    loadMoreConversations,
  }
}

type UseWorkspaceConversationNavigationOptions = {
  source?: WorkspaceConversationEventDetail['source']
  reason?: WorkspaceConversationEventDetail['reason']
}

// useWorkspaceConversationNavigation: 封装 use Workspace Conversation Navigation 相关的状态与副作用逻辑。
export const useWorkspaceConversationNavigation = ({
  source = 'sidebar',
  reason = 'select',
}: UseWorkspaceConversationNavigationOptions = {}) => {
  const navigate = useNavigate()

  return useCallback(
    (
      conversation: WorkspaceConversation,
      nextReason: WorkspaceConversationEventDetail['reason'] = reason
    ) => {
      const conversationId = conversation.conversationId
      if (!conversationId) return
      if (nextReason && nextReason !== 'select') {
        setWorkspaceActiveConversationId(conversationId, source, nextReason, true)
      }

      if (isAgentConversation(conversation)) {
        if (typeof window !== 'undefined') {
          void navigate({
            to: '/agent-chat',
            search: {
              dialogId: conversationId,
              agentId: conversation.flowId,
              type: conversation.flowType,
            },
            replace: false,
          })
        }
        return
      }

      void navigate({
        to: '/workspace',
        search: {
          dialogId: conversationId,
        },
        replace: false,
      })
    },
    [navigate, reason, source]
  )
}
