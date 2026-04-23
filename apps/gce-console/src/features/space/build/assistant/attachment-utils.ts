type AttachmentLike = {
  name?: string
  file_name?: string
  filename?: string
  path?: string
  filepath?: string
  filePath?: string
  file_path?: string
  url?: string
  type?: string
  data_type?: string
  id?: string | number
  file_id?: string | number
  fileId?: string | number
}

const IMAGE_EXTENSIONS = new Set([
  'apng',
  'avif',
  'bmp',
  'gif',
  'heic',
  'heif',
  'ico',
  'jpeg',
  'jpg',
  'png',
  'svg',
  'tif',
  'tiff',
  'webp',
])

const pickAttachmentString = (value: unknown): string => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }
  return typeof value === 'string' ? value.trim() : ''
}

export const resolveAttachmentPreviewUrl = (file: AttachmentLike): string => (
  pickAttachmentString(file.filepath)
  || pickAttachmentString(file.path)
  || pickAttachmentString(file.filePath)
  || pickAttachmentString(file.file_path)
  || pickAttachmentString(file.url)
)

const getAttachmentPath = (file: AttachmentLike): string => (
  resolveAttachmentPreviewUrl(file)
)

const getFileNameFromPath = (path: string): string => {
  const normalized = path.split('?')[0].split('#')[0]
  const segments = normalized.split(/[\\/]/).filter(Boolean)
  return segments[segments.length - 1] || path
}

const getAttachmentMime = (file: AttachmentLike): string => (
  pickAttachmentString(file.type)
  || pickAttachmentString(file.data_type)
).toLowerCase()

const getFileExtension = (fileNameOrPath: string): string => {
  const normalized = fileNameOrPath.split('?')[0].split('#')[0]
  const segments = normalized.split(/[\\/]/).filter(Boolean)
  const base = segments[segments.length - 1] || normalized
  const dotIndex = base.lastIndexOf('.')
  if (dotIndex === -1 || dotIndex === base.length - 1) return ''
  return base.slice(dotIndex + 1).toLowerCase()
}

export const resolveAttachmentName = (
  file: AttachmentLike,
  fallbackName = ''
): string => (
  pickAttachmentString(file.name)
  || pickAttachmentString(file.file_name)
  || pickAttachmentString(file.filename)
  || getFileNameFromPath(getAttachmentPath(file))
  || fallbackName
)

export const resolveAttachmentPreviewId = (file: AttachmentLike): string | undefined => {
  return resolveAttachmentPreviewCandidates(file)[0]
}

export const resolveAttachmentPreviewCandidates = (file: AttachmentLike): string[] => {
  const candidates = [
    pickAttachmentString(file.id),
    pickAttachmentString(file.file_id),
    pickAttachmentString(file.fileId),
  ].filter(Boolean)
  return [...new Set(candidates)]
}

export const isImageAttachment = (file: AttachmentLike): boolean => {
  const mime = getAttachmentMime(file)
  if (mime) {
    return mime.startsWith('image/')
  }

  const nameOrPath = resolveAttachmentName(file)
  if (!nameOrPath) return false
  return IMAGE_EXTENSIONS.has(getFileExtension(nameOrPath))
}
