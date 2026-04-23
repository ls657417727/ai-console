import type { HomeMessage } from "@/pages/home/types";
import type { PortalAssistantDetailVO } from "@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas";

export type AgentAssistantConversationSnapshot = {
  conversationId: string;
  flowId: number;
  assistantInfo: PortalAssistantDetailVO | null;
  messages: HomeMessage[];
  loadedPages: number;
  updatedAt: number;
};

const agentAssistantConversationSnapshotCache =
  new Map<string, AgentAssistantConversationSnapshot>();

const cloneMessage = (message: HomeMessage): HomeMessage => ({
  ...message,
  attachments: message.attachments?.map((attachment) => ({ ...attachment })),
});

const cloneAssistantInfo = (
  assistantInfo: PortalAssistantDetailVO | null,
) => {
  if (!assistantInfo) return null;

  try {
    return JSON.parse(
      JSON.stringify(assistantInfo),
    ) as PortalAssistantDetailVO;
  } catch {
    return { ...assistantInfo };
  }
};

export const setAgentAssistantConversationSnapshot = ({
  conversationId,
  flowId,
  assistantInfo,
  messages,
  loadedPages = 1,
}: {
  conversationId: string;
  flowId: number;
  assistantInfo: PortalAssistantDetailVO | null;
  messages: HomeMessage[];
  loadedPages?: number;
}) => {
  if (!conversationId) return;

  agentAssistantConversationSnapshotCache.set(conversationId, {
    conversationId,
    flowId,
    assistantInfo: cloneAssistantInfo(assistantInfo),
    messages: messages
      .filter((item) => !item.pending)
      .map(cloneMessage),
    loadedPages: Math.max(1, loadedPages),
    updatedAt: Date.now(),
  });
};

export const getAgentAssistantConversationSnapshot = (conversationId: string) => {
  const snapshot = agentAssistantConversationSnapshotCache.get(conversationId);
  if (!snapshot) return null;

  return {
    conversationId: snapshot.conversationId,
    flowId: snapshot.flowId,
    assistantInfo: cloneAssistantInfo(snapshot.assistantInfo),
    messages: snapshot.messages.map(cloneMessage),
    loadedPages: snapshot.loadedPages,
    updatedAt: snapshot.updatedAt,
  } satisfies AgentAssistantConversationSnapshot;
};

export const deleteAgentAssistantConversationSnapshot = (
  conversationId: string,
) => {
  if (!conversationId) return;
  agentAssistantConversationSnapshotCache.delete(conversationId);
};

export const clearAgentAssistantConversationSnapshot = () => {
  agentAssistantConversationSnapshotCache.clear();
};
