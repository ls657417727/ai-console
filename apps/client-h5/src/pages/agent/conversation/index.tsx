import { useSearchParams } from "react-router-dom";
import ChatContainer from "./components/chat-container";
import { useAgentConversation } from "./hooks/use-agent-conversation";

export default function AgentConversationPage() {
  const [searchParams] = useSearchParams();
  const flowId = Number(searchParams.get("flow_id") || 0);
  const flowType = Number(searchParams.get("flow_type") || 0);
  const conversationId = searchParams.get("conversationId");
  const chat = useAgentConversation({
    flowId,
    flowType,
    conversationId,
  });

  return <div className="h-svh flex flex-col overflow-hidden">
    <ChatContainer chat={chat} />
  </div>
}
