import { fileContentGet, fileUploadPost } from '@/servers'

export type FetchFileBlobOptions = {
  contentType?: string
}

export type FetchFileBlobResult = {
  blob?: Blob
  error?: unknown
}

export type UploadFileResult = {
  fileId?: string
  filePath?: string
  error?: unknown
}

const PREVIEW_URL_PATTERN = /^(https?:\/\/|blob:|data:)/i

export const isPreviewUrl = (value: string) => PREVIEW_URL_PATTERN.test(value)

export const createBlob = (data: BlobPart, contentType?: string) =>
  new Blob([data], contentType ? { type: contentType } : undefined)

export const createObjectUrl = (blob: Blob) => URL.createObjectURL(blob)

export const revokeObjectUrl = (url?: string | null) => {
  if (url) {
    URL.revokeObjectURL(url)
  }
}

export const fetchFileBlobById = async (
  id: string,
  options?: FetchFileBlobOptions
): Promise<FetchFileBlobResult> => {
  const { data, error } = await fileContentGet({ id }, { responseType: 'blob' })

  if (error || !data) {
    return { error: error ?? new Error('Failed to fetch file') }
  }

  const blob = createBlob(data as BlobPart, options?.contentType)
  return { blob, error: null }
}

export const createPreviewUrlById = async (
  id: string,
  options?: FetchFileBlobOptions
): Promise<{ url: string; size: number; error?: unknown; revoke: () => void }> => {
  const { blob, error } = await fetchFileBlobById(id, options)

  if (!blob || error) {
    return {
      url: '',
      size: 0,
      error: error ?? new Error('Failed to fetch file'),
      revoke: () => {},
    }
  }

  const url = createObjectUrl(blob)
  return { url, size: blob.size, error: null, revoke: () => revokeObjectUrl(url) }
}

export const uploadFile = async (file: File): Promise<UploadFileResult> => {
  const formData = new FormData()
  formData.append('file', file)

  const { data, error } = await fileUploadPost(formData as any, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })

  const response = data as { result?: string; file_path?: string } | undefined
  const fileId = response?.result
  const filePath = response?.file_path
  if (error || (!fileId && !filePath)) {
    return { error: error ?? new Error('Failed to upload file') }
  }

  return { fileId, filePath, error: null }
}
