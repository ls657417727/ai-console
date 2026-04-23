import MessageAttachments from '@/components/conversation/message-attachments'
import type { FileListProps } from './type'
import { buildWorkspaceAttachmentPreviews } from './utils'
/**
 * FileList: 渲染消息附件列表，复用工作区附件组件。
 */
export default function FileList({ files, alignRight = false }: FileListProps) {
  if (!files.length) return null

  return (
    <div className='mt-2'>
      <MessageAttachments
        attachments={buildWorkspaceAttachmentPreviews(files)}
        alignRight={alignRight}
      />
    </div>
  )
}
