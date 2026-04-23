export type HomeAssistantModel = {
  modelId: number;
  modelName: string;
  default: boolean;
};

export type HomeAttachmentPreview = {
  id: string;
  name: string;
  size?: number;
  type?: string;
  path?: string;
  url?: string;
  file?: File;
};

export type HomeUploadedFile = HomeAttachmentPreview & {
  payload: Record<string, unknown>;
};

export type HomeAttachmentDraft = HomeAttachmentPreview & {
  file: File;
  uploadStatus: "uploading" | "uploaded" | "failed";
  uploadProgress?: number;
  uploaded?: HomeUploadedFile;
  uploadError?: string;
};

export type HomeConversation = {
  conversationId: string;
  title: string;
  flowId: number;
  flowLogo?: string;
  flowType?: number;
  createTime?: string;
  updateTime?: string;
  isCollect?: boolean;
};

export type HomeMessageRole = "user" | "assistant" | "system";

export type HomeMessage = {
  id: string;
  role: HomeMessageRole;
  content: string;
  conversationId?: string;
  rawId?: number | string | null;
  category?: string;
  sender?: string;
  source?: number;
  extra?: string | Record<string, unknown>;
  liked?: number | boolean;
  createdAt?: string;
  pending?: boolean;
  attachments?: HomeAttachmentPreview[];
};

export type HomeStreamMessage = {
  messageId?: string;
  conversationId?: string;
  sender?: string;
  text?: string;
  type?: string;
  category?: string;
  error?: boolean;
  createdAt?: string;
  files?: HomeAttachmentPreview[];
};

export type HomeStreamResult = {
  conversationId?: string;
  title?: string;
  requestMessage?: HomeStreamMessage;
  responseMessage?: HomeStreamMessage;
  assistantText: string;
  reasoningText: string;
  aborted?: boolean;
};

export type HomePortalConfig = {
  topTitle?: string;
  avatar?: string;
  slogan?: string;
  inputPlaceholder?: string;
  recommendedQuestions?: string[];
  recommendedQuestionsSwitch?: number;
};

export type HomeCurrentUser = {
  name?: string;
  nickname?: string;
  username?: string;
};
