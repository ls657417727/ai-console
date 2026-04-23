export type PresetQuestionResult = {
  questions: string[]
  source: 'api' | 'fallback' | 'empty'
  raw: unknown
}

const QUESTION_KEYS = [
  'questions',
  'guideQuestion',
  'guide_question',
  'question',
  'data',
  'list',
  'items',
  'suggestions',
  'recommendations',
]

const normalizeText = (value: string) =>
  value.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim()

const normalizeQuestion = (value: unknown): string => {
  if (typeof value === 'string') return normalizeText(value)
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }
  return ''
}

const collectQuestions = (value: unknown, depth = 0): string[] => {
  if (depth > 5 || value === null || value === undefined) return []
  if (Array.isArray(value)) {
    return value.flatMap((item) => collectQuestions(item, depth + 1))
  }

  const question = normalizeQuestion(value)
  if (question) return [question]

  if (typeof value === 'object') {
    const payload = value as Record<string, unknown>
    const fromKnownKeys = QUESTION_KEYS.flatMap((key) =>
      key in payload ? collectQuestions(payload[key], depth + 1) : []
    )
    if (fromKnownKeys.length > 0) return fromKnownKeys

    return Object.values(payload).flatMap((item) => collectQuestions(item, depth + 1))
  }

  return []
}

export const normalizeQuestionList = (value: unknown): string[] => {
  const uniq = new Set<string>()
  collectQuestions(value).forEach((item) => {
    const normalized = normalizeText(item)
    if (!normalized) return
    uniq.add(normalized)
  })
  return Array.from(uniq)
}

export const extractPresetQuestionResult = (
  payload: unknown,
  fallback: unknown = []
): PresetQuestionResult => {
  const fromApi = normalizeQuestionList(payload)
  if (fromApi.length > 0) {
    return {
      questions: fromApi,
      source: 'api',
      raw: payload,
    }
  }

  const fromFallback = normalizeQuestionList(fallback)
  if (fromFallback.length > 0) {
    return {
      questions: fromFallback,
      source: 'fallback',
      raw: payload,
    }
  }

  return {
    questions: [],
    source: 'empty',
    raw: payload,
  }
}

