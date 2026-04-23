export type AssistantInteractionConfigState = {
  deepThinking: boolean
  webSearch: boolean
  fileUpload: boolean
  multiTurn: boolean
  voiceInput: boolean
}

type AssistantInteractionConfigLike = Partial<AssistantInteractionConfigState> & {
  voice_input?: unknown
}

export type AssistantWsInteractionConfig = {
  deep_thinking: boolean
  multi_turn: boolean
  web_search: boolean
  file_upload: boolean
  voice_input: boolean
}

export const defaultInteractionConfig: AssistantInteractionConfigState = {
  deepThinking: false,
  webSearch: false,
  fileUpload: false,
  multiTurn: false,
  voiceInput: false,
}

const toBoolean = (value: unknown): boolean => {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (!normalized) return false
    if (['0', 'false', 'off', 'no'].includes(normalized)) return false
    return true
  }
  return false
}

export const normalizeInteractionConfig = (
  interactionConfig?: unknown
): AssistantInteractionConfigState => {
  if (!interactionConfig || typeof interactionConfig !== 'object') {
    return { ...defaultInteractionConfig }
  }
  const data = interactionConfig as AssistantInteractionConfigLike
  return {
    deepThinking: toBoolean(data.deepThinking),
    webSearch: toBoolean(data.webSearch),
    fileUpload: toBoolean(data.fileUpload),
    multiTurn: toBoolean(data.multiTurn),
    voiceInput: toBoolean(data.voiceInput ?? data.voice_input),
  }
}

export const toAssistantWsInteractionConfig = (
  interactionConfig?: unknown
): AssistantWsInteractionConfig => {
  const normalized = normalizeInteractionConfig(interactionConfig)
  return {
    deep_thinking: normalized.deepThinking,
    multi_turn: normalized.multiTurn,
    web_search: normalized.webSearch,
    file_upload: normalized.fileUpload,
    voice_input: normalized.voiceInput,
  }
}
