import i18next from "i18next"

export const WORKSPACE_ATTACHMENT_EXTENSIONS = [
  'pdf',
  'txt',
  'docx',
  'pptx',
  'md',
  // 'html',
  'xls',
  'xlsx',
  'doc',
  'ppt',
  'png',
  'jpg',
  'jpeg',
  'bmp',
] as const


export const WORKSPACE_ATTACHMENT_ACCEPT = WORKSPACE_ATTACHMENT_EXTENSIONS
  .map((ext) => `.${ext}`)
  .join(',')

const WORKSPACE_ATTACHMENT_EXTENSION_SET = new Set<string>(
  WORKSPACE_ATTACHMENT_EXTENSIONS
)

// getFileExtension: 读取并返回 get File Extension 结果。
const getFileExtension = (fileName: string) => {
  const lastDotIndex = fileName.lastIndexOf('.')
  if (lastDotIndex < 0 || lastDotIndex === fileName.length - 1) return ''
  return fileName.slice(lastDotIndex + 1).toLowerCase()
}

// splitAttachmentFileName: 解析并规范化 split Attachment File Name 数据。
export const splitAttachmentFileName = (fileName: string) => {
  const dotIndex = fileName.lastIndexOf('.')
  if (dotIndex <= 0 || dotIndex === fileName.length - 1) {
    return { baseName: fileName, extension: '' }
  }
  return {
    baseName: fileName.slice(0, dotIndex),
    extension: fileName.slice(dotIndex),
  }
}

// isSupportedWorkspaceAttachmentFile: 判断 is Supported Workspace Attachment File 条件是否成立。
export const isSupportedWorkspaceAttachmentFile = (file: File) => {
  const extension = getFileExtension(file.name)
  return WORKSPACE_ATTACHMENT_EXTENSION_SET.has(extension)
}

// assertSupportedWorkspaceAttachmentFile: 处理 assert Supported Workspace Attachment File 相关业务逻辑。
export const assertSupportedWorkspaceAttachmentFile = (file: File) => {
  if (!isSupportedWorkspaceAttachmentFile(file)) {
    throw new Error(i18next.t('page.workspace.input.formatNoSurpot'))
  }
}
