import ReleaseChatPage from '@/features/release-chat'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/chat/$flowType/$id')({
  component: ReleaseChatPage,
})
