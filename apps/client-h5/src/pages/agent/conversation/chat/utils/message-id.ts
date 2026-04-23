type MessageIdValue = string | number | null | undefined

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

const normalizeMessageId = (value: unknown): string | number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) return value.trim()
  return null
}

const parseExtraRecord = (extra: unknown): Record<string, unknown> | null => {
  if (isRecord(extra)) return extra
  if (typeof extra !== 'string' || !extra.trim()) return null

  try {
    const parsed = JSON.parse(extra) as unknown
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

export const getExtraChatMessageId = (
  extra: unknown,
): string | number | null =>
  normalizeMessageId(parseExtraRecord(extra)?.chat_message_id)

export const resolveFlowMessageId = (value: {
  extra?: unknown
  message_id?: MessageIdValue
}): string | number | null =>
  getExtraChatMessageId(value.extra) ?? normalizeMessageId(value.message_id)
