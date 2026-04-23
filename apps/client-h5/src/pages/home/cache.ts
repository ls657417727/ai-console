import type {
  HomeAssistantModel,
  HomeConversation,
  HomeMessage,
} from "./types";

export type HomeConversationSnapshot = {
  conversation: HomeConversation;
  messages: HomeMessage[];
  loadedPages: number;
  updatedAt: number;
};

const homeConversationSnapshotCache = new Map<string, HomeConversationSnapshot>();
let homeAssistantModelsCache: HomeAssistantModel[] = [];

const cloneMessage = (message: HomeMessage): HomeMessage => ({
  ...message,
  attachments: message.attachments?.map((attachment) => ({ ...attachment })),
});

export const setHomeConversationSnapshot = (
  conversation: HomeConversation,
  messages: HomeMessage[],
  loadedPages = 1,
) => {
  if (!conversation.conversationId) return;

  homeConversationSnapshotCache.set(conversation.conversationId, {
    conversation: { ...conversation },
    messages: messages
      .filter((item) => !item.pending)
      .map(cloneMessage),
    loadedPages: Math.max(1, loadedPages),
    updatedAt: Date.now(),
  });
};

export const getHomeConversationSnapshot = (conversationId: string) => {
  const snapshot = homeConversationSnapshotCache.get(conversationId);
  if (!snapshot) return null;

  return {
    conversation: { ...snapshot.conversation },
    messages: snapshot.messages.map(cloneMessage),
    loadedPages: snapshot.loadedPages,
    updatedAt: snapshot.updatedAt,
  } satisfies HomeConversationSnapshot;
};

export const deleteHomeConversationSnapshot = (conversationId: string) => {
  if (!conversationId) return;
  homeConversationSnapshotCache.delete(conversationId);
};

export const clearHomeConversationSnapshot = () => {
  homeConversationSnapshotCache.clear();
};

export const setHomeAssistantModelsCache = (models: HomeAssistantModel[]) => {
  homeAssistantModelsCache = models.map((item) => ({ ...item }));
};

export const getHomeAssistantModelsCache = () =>
  homeAssistantModelsCache.map((item) => ({ ...item }));

export const clearHomeAssistantModelsCache = () => {
  homeAssistantModelsCache = [];
};
