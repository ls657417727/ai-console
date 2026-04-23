// import type {
//   SensitiveWordsDetail,
//   SensitiveWordsSaveBody,
// } from '@/servers'

export type SensitiveWordsFormState = {
  isCheck: boolean
  autoReply: string
  words: string
  wordsType: number[]
}

export type SensitiveResource = {
  id: number
  type: number | string
}

export const getDefaultSensitiveFormState = (): SensitiveWordsFormState => ({
  isCheck: false,
  autoReply: '',
  words: '',
  wordsType: [],
})

export const normalizeSensitiveFormState = (
  detail?: any | null
): SensitiveWordsFormState => {
  if (!detail) return getDefaultSensitiveFormState()

  const rawTypes = detail.words_type
  const normalizeWordType = (value: unknown): number | null => {
    const parsed = typeof value === 'number' ? value : Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  const singleType = normalizeWordType(rawTypes)
  const wordsType = Array.isArray(rawTypes)
    ? rawTypes
        .map((value) => normalizeWordType(value))
        .filter((value): value is number => value !== null)
    : singleType
      ? [singleType]
      : []

  return {
    isCheck: Boolean(detail.is_check),
    autoReply: detail.auto_reply ?? '',
    words: detail.words ?? '',
    wordsType,
  }
}

export const buildSensitiveSaveBody = (
  resource: SensitiveResource,
  form: SensitiveWordsFormState
): any => ({
  resource_id: resource.id,
  resource_type: resource.type,
  is_check: form.isCheck ? 1 : 0,
  words: form.words ?? '',
  words_type: form.wordsType,
  auto_reply: form.autoReply ?? '',
})
