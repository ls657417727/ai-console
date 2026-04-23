import { useEffect } from 'react'
import { useSearch } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import AgentChatView from './agent-chat-view'
import { useAgentChat } from './hooks/use-agent-chat'

const toNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

export default function AgentChat() {
  const { t } = useTranslation()
  const search = useSearch({ strict: false }) as {
    agentId?: unknown
    type?: unknown
    dialogId?: unknown
  }

  const flowId = toNumber(search.agentId)
  const flowType = toNumber(search.type)
  const dialogId =
    typeof search.dialogId === 'string' && search.dialogId.trim()
      ? search.dialogId.trim()
      : undefined

  const isInvalidSearch = !flowId || !flowType
  const workspaceChat = useAgentChat({
    flowId: flowId ?? 0,
    flowType: flowType ?? 0,
    dialogId,
  })

  useEffect(() => {
    if (!isInvalidSearch) return
    toast.error(t('page.agent.error'))
  }, [isInvalidSearch, t])

  if (isInvalidSearch) return null

  return <AgentChatView {...workspaceChat} />
}
