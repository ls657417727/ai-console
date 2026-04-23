import type { HomeConversation } from "./types";
import { getAgentConversationPath } from "@/pages/agent/conversation/shared";

export const HOME_CONVERSATION_CACHE_EVENT = "home:conversation-cache-change";
const HOME_RETURN_CONVERSATION_ID_STORAGE_KEY = "home:return-conversation-id";

const conversationInfoCache = new Map<string, HomeConversation>();

export const cacheHomeConversationInfo = (conversation: HomeConversation) => {
  if (!conversation.conversationId) return;
  conversationInfoCache.set(conversation.conversationId, conversation);
};

export const takeHomeConversationInfo = (conversationId: string) => {
  return conversationInfoCache.get(conversationId) || null;
};

export const getHomeConversationPath = (conversationId: string) =>
  `/app/home?conversationId=${encodeURIComponent(conversationId)}`;

export const getHomeAgentPath = (flowId: number, flowType?: number) => {
  return getAgentConversationPath(flowId, flowType);
};

export const saveHomeReturnConversationId = (conversationId: string) => {
  const normalizedConversationId = conversationId.trim();
  if (!normalizedConversationId || typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      HOME_RETURN_CONVERSATION_ID_STORAGE_KEY,
      normalizedConversationId,
    );
  } catch {
    // Ignore storage failures (e.g. private mode / disabled storage).
  }
};

export const takeHomeReturnConversationId = () => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const conversationId = window.sessionStorage
      .getItem(HOME_RETURN_CONVERSATION_ID_STORAGE_KEY)
      ?.trim();

    window.sessionStorage.removeItem(HOME_RETURN_CONVERSATION_ID_STORAGE_KEY);
    return conversationId || null;
  } catch {
    return null;
  }
};
