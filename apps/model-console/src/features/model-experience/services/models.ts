import type {
  ChatCompleteDTO,
  ChatCompleteDTOScene,
  ChatListQO,
  ConversationCreateReqDTO,
  ConversationListQO,
  ConversationUpdateReqDTO,
  ModelExperienceTextParamConfigDTO,
  SimpleResponseVoid,
} from '@/servers/api/atai-agent-training/ataiAgentTraining.schemas'
import {
  chatImageUploadPost,
  chatListPost,
  chatMessageFeedbackPost,
} from '@/servers/api/atai-agent-training/chat/chat'
import {
  conversationAddPost,
  conversationDelPost,
  conversationListPost,
  conversationUpdatePost,
} from '@/servers/api/atai-agent-training/conversation/conversation'
import { modelPageGeneralGet } from '@/servers/api/atai-agent-training/model/model'
import { requestInstance } from '@/servers/request/request'
import type { ModelExperienceAvailableModel } from '../types'

export type ModelExperienceTextSubmitPayload = {
  conversationId: string
  contentType?: 'TEXT' | 'IMAGE' | 'FILE'
  contentText?: string
  imageUrls?: string[]
  fileUrls?: string[]
  stream?: boolean
  config?: {
    reasoning_enable?: boolean
    web_search_enabled?: boolean
  }
}

export type CreateModelExperienceSessionPayload = ConversationCreateReqDTO & {
  conversationType?: ChatCompleteDTOScene
}

export type ModelExperienceSubmitPayload =
  | ModelExperienceTextSubmitPayload
  | {
      conversationId: string
      prompt?: string
      imageCount?: number
      imageSize?: string
      referenceImageUrls?: string[]
      stream?: boolean
      imageRatio?: string
      imageStyle?: string
    }
  | {
      conversationId: string
      contentText?: string
      imageUrls?: string[]
      stream?: boolean
    }

type NormalizedModelExperienceParamConfig =
  ConversationUpdateReqDTO['paramConfig'] & ModelExperienceTextParamConfigDTO

function normalizeConversationQuery(params?: {
  conversationType?: ChatCompleteDTOScene
  current?: number
  size?: number
  modelId?: string
}): ConversationListQO {
  return {
    modelId: params?.modelId,
    modelType: params?.conversationType,
  }
}

function normalizeParamConfig(
  paramConfig?:
    | ConversationUpdateReqDTO['paramConfig']
    | ModelExperienceTextParamConfigDTO
): NormalizedModelExperienceParamConfig | undefined {
  if (!paramConfig) {
    return paramConfig
  }

  const source = paramConfig as Record<string, unknown> & {
    conversationType?: unknown
    ConversationType?: unknown
  }
  const nextParamConfig = {
    ...source,
  } as Record<string, unknown>

  const conversationType =
    typeof source.conversationType === 'string'
      ? source.conversationType
      : typeof source.ConversationType === 'string'
        ? source.ConversationType
        : undefined

  if (conversationType) {
    nextParamConfig.conversationType = conversationType
  }

  delete nextParamConfig.ConversationType

  return nextParamConfig as NormalizedModelExperienceParamConfig
}

export async function fetchModelExperienceAvailableModels(spaceId?: string) {
  if (!spaceId) {
    return [] as ModelExperienceAvailableModel[]
  }

  const { error, data } = await modelPageGeneralGet(
    {
      spaceId,
      current: 1,
      size: 20,
    },
    { hideToast: true }
  )

  if (error || !data?.content) {
    return [] as ModelExperienceAvailableModel[]
  }

  const uniqueModels = new Map<string, ModelExperienceAvailableModel>()

  data.content.forEach((model) => {
    if (!model.id || !model.name) return
    uniqueModels.set(model.id, {
      id: model.id,
      name: model.name,
    })
  })

  return [...uniqueModels.values()].sort((left, right) =>
    left.name.localeCompare(right.name)
  )
}

export async function fetchModelExperienceSessionPage(params?: {
  conversationType?: ChatCompleteDTOScene
  current?: number
  size?: number
  modelId?: string
}) {
  return conversationListPost(normalizeConversationQuery(params), {
    hideToast: true,
  })
}

export async function fetchModelExperienceSessionDetail(_sessionId: string) {
  // 该接口已废弃，返回空数据
  return { data: undefined, error: undefined }
}

export async function fetchModelExperienceMessagePage(
  params: ChatListQO & { current?: number; size?: number }
) {
  return chatListPost(params, { hideToast: true })
}

export async function createModelExperienceSession(
  payload: CreateModelExperienceSessionPayload
) {
  const { conversationType: _conversationType, paramConfig, ...rest } = payload
  const normalizedParamConfig = normalizeParamConfig(paramConfig)

  return conversationAddPost(
    {
      ...rest,
      paramConfig: (normalizedParamConfig ??
        paramConfig) as ConversationCreateReqDTO['paramConfig'],
    } as ConversationCreateReqDTO,
    { hideToast: true }
  )
}

export async function renameModelExperienceSession(payload: {
  conversationId: string
  title: string
}) {
  return conversationUpdatePost(
    { id: payload.conversationId, title: payload.title },
    { hideToast: true }
  )
}

export async function deleteModelExperienceSession(payload: {
  conversationId: string
}) {
  return conversationDelPost([payload.conversationId], { hideToast: true })
}

export async function switchModelExperienceModel(payload: {
  sessionId: string
  targetModelId: string
  targetModelName?: string
  currentParamConfig?: ConversationUpdateReqDTO['paramConfig']
}) {
  return conversationUpdatePost(
    {
      id: payload.sessionId,
      modelId: payload.targetModelId,
      paramConfig: normalizeParamConfig(payload.currentParamConfig),
    },
    { hideToast: true }
  )
}

export async function updateModelExperienceParams(
  _scene: 'text' | 'vision',
  payload: {
    sessionId: string
    paramConfig?: ConversationUpdateReqDTO['paramConfig']
  }
) {
  return conversationUpdatePost(
    {
      id: payload.sessionId,
      paramConfig: normalizeParamConfig(payload.paramConfig),
    },
    { hideToast: true }
  )
}

export async function stopModelExperienceStream(_payload: {
  sessionId: string
  requestId: string
}) {
  return requestInstance<SimpleResponseVoid>(
    {
      url: '/atai-agent-training/api/model-experience/stream/stop',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: _payload,
    },
    { hideToast: true }
  )
}

export async function submitModelExperienceMessageFeedback(payload: {
  messageId: string
  action: 'LIKE' | 'DISLIKE'
}) {
  return chatMessageFeedbackPost(payload, { hideToast: true })
}

export function buildModelExperienceSubmitPayload({
  scene,
  visionMode,
  payload,
}: {
  scene: 'text' | 'vision'
  visionMode: 'text-to-image' | 'image-understanding'
  payload: ModelExperienceSubmitPayload
}): ChatCompleteDTO {
  if (scene === 'text') {
    const textPayload = payload as ModelExperienceTextSubmitPayload
    return {
      conversationId: textPayload.conversationId,
      contentText: textPayload.contentText,
      imageUrls: textPayload.imageUrls,
      fileUrls: textPayload.fileUrls,
      scene: 'TEXT_CHAT',
      deepThinking: textPayload.config?.reasoning_enable,
      webSearch: textPayload.config?.web_search_enabled,
    }
  }

  if (visionMode === 'text-to-image') {
    const imagePayload = payload as {
      conversationId: string
      prompt?: string
      imageCount?: number
      imageSize?: string
      referenceImageUrls?: string[]
      stream?: boolean
      imageRatio?: string
      imageStyle?: string
    }
    return {
      conversationId: imagePayload.conversationId,
      contentText: imagePayload.prompt,
      imageUrls: imagePayload.referenceImageUrls,
      scene: 'IMAGE_GENERATE',
      imageRatio: imagePayload.imageRatio,
      imageStyle: imagePayload.imageStyle,
    }
  }

  const visionPayload = payload as {
    conversationId: string
    contentText?: string
    imageUrls?: string[]
    stream?: boolean
  }
  return {
    conversationId: visionPayload.conversationId,
    contentText: visionPayload.contentText,
    imageUrls: visionPayload.imageUrls,
    scene: 'IMAGE_UNDERSTANDING',
  }
}

export async function uploadAttachmentFile(file: File) {
  const { data, error } = await chatImageUploadPost(
    { file },
    { hideToast: true }
  )
  if (error || !data?.result) {
    throw error ?? new Error('Failed to upload file')
  }
  return data.result as string
}
