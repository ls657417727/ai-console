import type { ChatMessageFile } from '@/features/space/build/flow/FlowChat/chat-type'

export const DEFAULT_ASSISTANT_FILE_MIME = 'application/octet-stream'

export type AssistantUploadFileRef = {
  path: string
  name: string
  type?: string
  id?: string
  file_id?: string
}

export type AssistantWsFile = {
  filepath: string
  filename: string
  type: string
}

const pickString = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return typeof value === 'string' ? value.trim() : ''
}

const getFilenameFromPath = (path: string): string => {
  const normalizedPath = path.split('?')[0].split('#')[0]
  const segments = normalizedPath.split(/[\\/]/).filter(Boolean)
  return segments[segments.length - 1] || path
}

const toAssistantWsFile = (value: unknown): AssistantWsFile | null => {
  if (typeof value === 'string') {
    const filepath = pickString(value)
    if (!filepath) return null
    return {
      filepath,
      filename: getFilenameFromPath(filepath),
      type: DEFAULT_ASSISTANT_FILE_MIME,
    }
  }

  if (!value || typeof value !== 'object') return null

  const data = value as Record<string, unknown>
  const filepath = (
    pickString(data.filepath)
    || pickString(data.filePath)
    || pickString(data.file_path)
    || pickString(data.path)
    || pickString(data.url)
  )

  if (!filepath) return null

  const filename = (
    pickString(data.filename)
    || pickString(data.file_name)
    || pickString(data.name)
    || getFilenameFromPath(filepath)
  )

  const type = (
    pickString(data.type)
    || pickString(data.data_type)
    || pickString(data.mimeType)
    || DEFAULT_ASSISTANT_FILE_MIME
  )

  return {
    filepath,
    filename,
    type,
  }
}

export const toAssistantWsFiles = (files?: unknown): AssistantWsFile[] => {
  if (!Array.isArray(files)) return []

  const result: AssistantWsFile[] = []
  const seen = new Set<string>()

  files.forEach((file) => {
    const normalized = toAssistantWsFile(file)
    if (!normalized) return

    const signature = `${normalized.filepath}|${normalized.filename}|${normalized.type}`
    if (seen.has(signature)) return
    seen.add(signature)

    result.push(normalized)
  })

  return result
}

const toAssistantLocalMessageFile = (value: unknown): ChatMessageFile | null => {
  const wsFile = toAssistantWsFile(value)
  if (!wsFile) return null

  const data = value && typeof value === 'object'
    ? value as Record<string, unknown>
    : {}
  const id = pickString(data.id)
  const file_id = pickString(data.file_id) || pickString(data.fileId)

  return {
    path: wsFile.filepath,
    name: wsFile.filename,
    file_name: wsFile.filename,
    type: wsFile.type,
    data_type: wsFile.type,
    id: id || undefined,
    file_id: file_id || undefined,
  }
}

export const toAssistantLocalMessageFiles = (files?: unknown): ChatMessageFile[] => {
  if (!Array.isArray(files)) return []

  const result: ChatMessageFile[] = []
  const seen = new Map<string, number>()

  files.forEach((file) => {
    const normalized = toAssistantLocalMessageFile(file)
    if (!normalized) return

    const signature = `${normalized.path || ''}|${normalized.name || ''}|${normalized.type || ''}`
    const existingIndex = seen.get(signature)
    if (typeof existingIndex === 'number') {
      const existing = result[existingIndex]
      if (!existing.id && normalized.id) {
        existing.id = normalized.id
      }
      if (!existing.file_id && normalized.file_id) {
        existing.file_id = normalized.file_id
      }
      return
    }
    seen.set(signature, result.length)
    result.push(normalized)
  })

  return result
}
