import { useSearch } from '@tanstack/react-router'
import WorkspaceChatView from './components/workspace-chat-view'
import { useWorkspaceChat } from './hooks/use-workspace-chat'

export default function Workspace() {
  const search = useSearch({ strict: false }) as { dialogId?: unknown }
  const dialogId =
    typeof search.dialogId === 'string' && search.dialogId.trim()
      ? search.dialogId.trim()
      : undefined
  const workspaceChat = useWorkspaceChat(dialogId)
  return <WorkspaceChatView {...workspaceChat} />
}
