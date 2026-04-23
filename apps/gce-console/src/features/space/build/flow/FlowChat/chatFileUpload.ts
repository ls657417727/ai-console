import { knowledgeKnowledgeUploadPost } from '@/servers'

const resolveUploadedFilePath = (data: unknown): string => {
  if (!data || typeof data !== 'object') return ''
  const payload = data as Record<string, unknown>
  const candidates = [
    payload.shareFilePath,
    payload.share_file_path,
    payload.filePath,
    payload.file_path,
    payload.objectName,
    payload.object_name,
  ]
  const path = candidates.find((item) => typeof item === 'string')
  return typeof path === 'string' ? path : ''
}

export const uploadFlowChatFile = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<string> => {
  const { data, error } = await knowledgeKnowledgeUploadPost(
    { file } as Parameters<typeof knowledgeKnowledgeUploadPost>[0],
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        const total = event.total ?? file.size
        const progress = total ? Math.round((event.loaded / total) * 100) : 0
        onProgress(progress)
      },
    }
  )

  const filePath = resolveUploadedFilePath(data)
  if (error || !filePath) {
    throw new Error('Chat file upload failed')
  }
  return filePath
}
