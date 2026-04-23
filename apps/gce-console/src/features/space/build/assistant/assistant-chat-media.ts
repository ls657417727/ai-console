import { generateUUID } from '@/lib/flowCompatible'
import {
  assistantAppShareAsrPost,
  assistantAppShareFilesPost,
  assistantAsrPost,
  assistantFilesPost,
} from '@/servers'

export type UploadedAssistantChatFile = {
  path: string
  id?: string
  file_id?: string
}

const toRecord = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object') return {}
  return value as Record<string, unknown>
}

const pickString = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return typeof value === 'string' ? value.trim() : ''
}

const resolveUploadedFile = (payload: unknown): UploadedAssistantChatFile => {
  const root = toRecord(payload)
  const data = toRecord(root.data)

  const path = (
    pickString(data.filepath)
    || pickString(data.filePath)
    || pickString(data.path)
    || pickString(root.filepath)
    || pickString(root.filePath)
    || pickString(root.path)
  )

  const id = pickString(data.id) || pickString(root.id)
  const file_id = (
    pickString(data.file_id)
    || pickString(data.fileId)
    || pickString(root.file_id)
    || pickString(root.fileId)
  )

  return {
    path,
    id: id || undefined,
    file_id: file_id || undefined,
  }
}

const getFileExtensionFromType = (): string => {
  return 'mp3'
}

export const extractAsrText = (payload: unknown): string => {
  if (!payload || typeof payload !== 'object') return ''
  const data = payload as Record<string, unknown>
  const candidates = [
    data.text,
    data.result,
    data.transcript,
    (data.data as Record<string, unknown> | undefined)?.text,
    (data.data as Record<string, unknown> | undefined)?.result,
    (data.data as Record<string, unknown> | undefined)?.transcript,
    (data.data as { data?: Record<string, unknown> } | undefined)?.data?.text,
  ]
  for (const candidate of candidates) {
    const text = pickString(candidate)
    if (text) return text
  }
  return ''
}

export const uploadAssistantChatFile = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<UploadedAssistantChatFile> => {
  const file_id = generateUUID(16)
  const { data, error } = await assistantFilesPost(
    { file, file_id } as Parameters<typeof assistantFilesPost>[0],
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        const total = event.total ?? file.size
        const progress = total ? Math.round((event.loaded / total) * 100) : 0
        onProgress(progress)
      },
    }
  )
  const uploadedFile = resolveUploadedFile(data)
  if (error || !uploadedFile.path) {
    throw new Error('Assistant chat file upload failed')
  }
  return uploadedFile
}

export const uploadAssistantAppShareChatFile = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<UploadedAssistantChatFile> => {
  const file_id = generateUUID(16)
  const { data, error } = await assistantAppShareFilesPost(
    { file, file_id } as unknown as Parameters<typeof assistantAppShareFilesPost>[0],
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        const total = event.total ?? file.size
        const progress = total ? Math.round((event.loaded / total) * 100) : 0
        onProgress(progress)
      },
    }
  )
  const uploadedFile = resolveUploadedFile(data)
  if (error || !uploadedFile.path) {
    throw new Error('Assistant app share chat file upload failed')
  }
  return uploadedFile
}

export const assistantSpeechToText = async (audioBlob: Blob): Promise<string> => {
  const extension = getFileExtensionFromType()
  const audioFile = new File(
    [audioBlob],
    `voice-${Date.now()}.${extension}`,
    { type: audioBlob.type || 'audio/webm' }
  )
  const { data, error } = await assistantAsrPost(
    { file: audioFile } as Parameters<typeof assistantAsrPost>[0],
    { headers: { 'Content-Type': 'multipart/form-data' } }
  )
  if (error) {
    throw new Error('Assistant speech recognition failed')
  }
  const text = extractAsrText(data)
  return text
}

export const assistantAppShareSpeechToText = async (audioBlob: Blob): Promise<string> => {
  const extension = getFileExtensionFromType()
  const audioFile = new File(
    [audioBlob],
    `voice-${Date.now()}.${extension}`,
    { type: audioBlob.type || 'audio/webm' }
  )
  const { data, error } = await assistantAppShareAsrPost(
    { file: audioFile } as unknown as Parameters<typeof assistantAppShareAsrPost>[0],
    { headers: { 'Content-Type': 'multipart/form-data' } }
  )
  if (error) {
    throw new Error('Assistant app share speech recognition failed')
  }
  const text = extractAsrText(data)
  return text
}
