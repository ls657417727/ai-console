import type { ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'

export interface ToolRunLogDetailOptions {
  category?: string
  thought?: string | null
  message?: ChatMessageType['message']
  queryLabel?: string
}

export interface ToolRunLogDetailResult {
  detailLines: string[]
  hasSanitizedDetail: boolean
  input?: string
  output?: string
}

const TOOL_CATEGORY = 'tool'
const DEFAULT_QUERY_LABEL = 'Query: '
const TOOL_INPUT_PREFIX = /tool\s*input\s*:/gi
const TOOL_OUTPUT_PREFIX = /^tool\s*output\s*:\s*/i

type ObjectLiteralMatch = {
  literal: string
  endIndex: number
}

type ToolInputExtraction = {
  recognized: boolean
  candidates: string[]
  remainder: string
}

const splitReadableLines = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

const stripToolOutputPrefix = (text: string): string =>
  text
    .split(/\r?\n/)
    .map((line, index) => (index === 0 ? line.replace(TOOL_OUTPUT_PREFIX, '') : line))
    .join('\n')

const parseJsonObject = (value: string): Record<string, unknown> | null => {
  try {
    const parsed = JSON.parse(value) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

const parsePseudoObjectLiteral = (value: string): Record<string, unknown> | null => {
  const normalized = value
    .replace(/'/g, '"')
    .replace(/\bNone\b/g, 'null')
    .replace(/\bTrue\b/g, 'true')
    .replace(/\bFalse\b/g, 'false')

  return parseJsonObject(normalized)
}

const pickStrictToolOutputValue = (payload: Record<string, unknown>): unknown =>
  payload.output

const pickToolOutputValue = (payload: Record<string, unknown>): unknown =>
  [
    payload.output,
    payload.result,
    payload.observation,
    payload.message,
    payload.msg,
    payload.error,
    payload.detail,
  ].find((item) => item !== undefined && item !== null)

const toReadableLines = (value: unknown): string[] => {
  if (typeof value === 'string') {
    return splitReadableLines(stripToolOutputPrefix(value).trim())
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return [String(value)]
  }
  if (Array.isArray(value)) {
    return value.flatMap((item) => toReadableLines(item))
  }
  if (value && typeof value === 'object') {
    const payload = value as Record<string, unknown>
    const preferred = pickToolOutputValue(payload)
    if (preferred !== undefined) {
      const preferredLines = toReadableLines(preferred)
      if (preferredLines.length) return preferredLines
    }
    try {
      return [JSON.stringify(payload)]
    } catch {
      return []
    }
  }
  return []
}

const extractQueryFromInputStr = (value: unknown): string => {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  const parsed = parseJsonObject(trimmed) || parsePseudoObjectLiteral(trimmed)
  if (!parsed) return ''
  const query = parsed.query
  if (typeof query === 'string') return query.trim()
  if (typeof query === 'number' && Number.isFinite(query)) return String(query)
  return ''
}

const extractToolQueryFromMessage = (
  message: ChatMessageType['message']
): string => {
  if (!message) return ''

  if (typeof message === 'string') {
    const trimmed = message.trim()
    if (!trimmed) return ''
    const parsed = parseJsonObject(trimmed)
    if (!parsed) return ''
    const query = parsed.query
    if (typeof query === 'string') return query.trim()
    if (typeof query === 'number' && Number.isFinite(query)) return String(query)
    return extractQueryFromInputStr(parsed.input_str)
  }

  if (typeof message === 'object') {
    const payload = message as Record<string, unknown>
    const query = payload.query
    if (typeof query === 'string') return query.trim()
    if (typeof query === 'number' && Number.isFinite(query)) return String(query)
    return extractQueryFromInputStr(payload.input_str)
  }

  return ''
}

const extractToolOutputLines = (
  message: ChatMessageType['message']
): string[] => {
  if (!message) return []

  if (typeof message === 'string') {
    const trimmed = message.trim()
    if (!trimmed) return []
    const parsed = parseJsonObject(trimmed)
    if (parsed) return toReadableLines(pickStrictToolOutputValue(parsed))
    return []
  }

  if (typeof message === 'object') {
    const payload = message as Record<string, unknown>
    return toReadableLines(pickStrictToolOutputValue(payload))
  }

  return []
}

const extractBalancedObjectLiteral = (
  text: string,
  startIndex: number
): ObjectLiteralMatch | null => {
  if (text[startIndex] !== '{') return null

  let depth = 0
  let quoteChar = ''
  let escaped = false

  for (let index = startIndex; index < text.length; index += 1) {
    const char = text[index]

    if (quoteChar) {
      if (escaped) {
        escaped = false
        continue
      }
      if (char === '\\') {
        escaped = true
        continue
      }
      if (char === quoteChar) {
        quoteChar = ''
      }
      continue
    }

    if (char === '"' || char === '\'') {
      quoteChar = char
      continue
    }

    if (char === '{') {
      depth += 1
      continue
    }

    if (char !== '}') continue

    depth -= 1
    if (depth === 0) {
      return {
        literal: text.slice(startIndex, index + 1),
        endIndex: index + 1,
      }
    }
  }

  return null
}

const extractToolInputCandidates = (
  text: string
): ToolInputExtraction => {
  let recognized = false
  const candidates: string[] = []
  const ranges: Array<{ start: number; end: number }> = []

  TOOL_INPUT_PREFIX.lastIndex = 0
  let match = TOOL_INPUT_PREFIX.exec(text)
  while (match) {
    recognized = true
    const segmentStart = match.index
    let cursor = match.index + match[0].length
    while (cursor < text.length && /\s/.test(text[cursor])) {
      cursor += 1
    }

    if (text[cursor] === '{') {
      const objectMatch = extractBalancedObjectLiteral(text, cursor)
      if (objectMatch) {
        candidates.push(objectMatch.literal)
        ranges.push({ start: segmentStart, end: objectMatch.endIndex })
        TOOL_INPUT_PREFIX.lastIndex = objectMatch.endIndex
      }
    }

    match = TOOL_INPUT_PREFIX.exec(text)
  }

  if (recognized) {
    let remainder = ''
    let lastIndex = 0
    for (const range of ranges) {
      remainder += text.slice(lastIndex, range.start)
      lastIndex = range.end
    }
    remainder += text.slice(lastIndex)

    return {
      recognized,
      candidates,
      remainder: remainder.trim(),
    }
  }

  const trimmed = text.trim()
  if (!trimmed.startsWith('{')) {
    return { recognized: false, candidates: [], remainder: trimmed }
  }

  const startIndex = text.indexOf('{')
  const objectMatch = extractBalancedObjectLiteral(text, startIndex)
  if (!objectMatch || objectMatch.literal.trim() !== trimmed) {
    return { recognized: false, candidates: [], remainder: trimmed }
  }

  return { recognized: true, candidates: [objectMatch.literal], remainder: '' }
}

const parseQueryFromJson = (literal: string): string => {
  try {
    const parsed = JSON.parse(literal) as unknown
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return ''
    }

    const query = (parsed as { query?: unknown }).query
    return typeof query === 'string' ? query.trim() : ''
  } catch {
    return ''
  }
}

const readQuotedString = (
  text: string,
  startIndex: number
): { value: string; endIndex: number } | null => {
  const quoteChar = text[startIndex]
  if (quoteChar !== '"' && quoteChar !== '\'') return null

  let value = ''
  let escaped = false

  for (let index = startIndex + 1; index < text.length; index += 1) {
    const char = text[index]
    if (escaped) {
      value += char
      escaped = false
      continue
    }
    if (char === '\\') {
      escaped = true
      continue
    }
    if (char === quoteChar) {
      return { value, endIndex: index + 1 }
    }
    value += char
  }

  return null
}

const extractStringField = (literal: string, fieldName: string): string => {
  for (let index = 0; index < literal.length; index += 1) {
    const char = literal[index]
    if (char !== '"' && char !== '\'') continue

    const key = readQuotedString(literal, index)
    if (!key) continue

    index = key.endIndex - 1
    if (key.value !== fieldName) continue

    let cursor = key.endIndex
    while (cursor < literal.length && /\s/.test(literal[cursor])) {
      cursor += 1
    }
    if (literal[cursor] !== ':') continue

    cursor += 1
    while (cursor < literal.length && /\s/.test(literal[cursor])) {
      cursor += 1
    }

    const value = readQuotedString(literal, cursor)
    return value?.value.trim() || ''
  }

  return ''
}

const extractQueryFromObjectLiteral = (literal: string): string =>
  parseQueryFromJson(literal) || extractStringField(literal, 'query')

const resolveQueryLabel = (queryLabel?: string): string =>
  queryLabel && queryLabel.length > 0 ? queryLabel : DEFAULT_QUERY_LABEL

export const formatToolRunLogDetail = ({
  category,
  thought,
  message,
  queryLabel,
}: ToolRunLogDetailOptions): ToolRunLogDetailResult => {
  const normalizedThought = typeof thought === 'string' ? thought.trim() : ''
  const safeMessage = message ?? ''
  const toolOutputLines = extractToolOutputLines(safeMessage)

  if (category !== TOOL_CATEGORY) {
    const nonToolDetailLines = splitReadableLines(normalizedThought)
    return {
      detailLines: nonToolDetailLines,
      hasSanitizedDetail: false,
    }
  }

  const thoughtCandidates = extractToolInputCandidates(normalizedThought)
  const messageText =
    !normalizedThought && typeof message === 'string' ? message.trim() : ''
  const messageCandidates = extractToolInputCandidates(messageText)
  const hasRawToolInput =
    thoughtCandidates.recognized || messageCandidates.recognized

  const messageQuery = extractToolQueryFromMessage(safeMessage)
  const readableLines = [
    ...splitReadableLines(thoughtCandidates.remainder),
    ...splitReadableLines(messageCandidates.remainder),
  ]
  const outputValue = toolOutputLines.join('\n').trim()
  const resolvedLabel = resolveQueryLabel(queryLabel)

  if (!hasRawToolInput) {
    const detailLineSet = new Set<string>()
    const detailLines: string[] = []
    const appendLine = (line: string) => {
      const normalized = line.trim()
      if (!normalized || detailLineSet.has(normalized)) return
      detailLineSet.add(normalized)
      detailLines.push(normalized)
    }

    if (messageQuery) {
      appendLine(`${resolvedLabel}${messageQuery}`)
    }
    splitReadableLines(normalizedThought).forEach(appendLine)
    toolOutputLines.forEach(appendLine)

    return {
      detailLines,
      hasSanitizedDetail: Boolean(messageQuery),
      input: messageQuery || undefined,
      output: outputValue || undefined,
    }
  }

  const seenQueries = new Set<string>()
  const detailLineSet = new Set<string>()
  const detailLines: string[] = []
  const appendLine = (line: string) => {
    const normalized = line.trim()
    if (!normalized || detailLineSet.has(normalized)) return
    detailLineSet.add(normalized)
    detailLines.push(normalized)
  }
  const addQuery = (query: string) => {
    if (!query || seenQueries.has(query)) return
    seenQueries.add(query)
    appendLine(`${resolvedLabel}${query}`)
  }

  // message.query 优先
  if (messageQuery) addQuery(messageQuery)

  for (const candidate of [
    ...thoughtCandidates.candidates,
    ...messageCandidates.candidates,
  ]) {
    addQuery(extractQueryFromObjectLiteral(candidate))
  }

  readableLines.forEach(appendLine)
  toolOutputLines.forEach(appendLine)

  const firstQuery = seenQueries.values().next().value as string | undefined

  return {
    detailLines,
    hasSanitizedDetail: true,
    input: firstQuery || undefined,
    output: outputValue || undefined,
  }
}
