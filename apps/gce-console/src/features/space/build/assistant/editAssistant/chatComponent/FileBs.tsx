import { useTranslation } from 'react-i18next'
import { AvatarIcon } from '@/components/bs-icons/avatar'
import { WordIcon } from '@/components/bs-icons/office'
import { downloadFile } from '@/lib/utils'
import { type ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'

const colorList = [
  '#666',
  '#FF5733',
  '#3498DB',
  '#27AE60',
  '#E74C3C',
  '#9B59B6',
  '#F1C40F',
  '#34495E',
  '#16A085',
  '#E67E22',
  '#95A5A6',
]

type FileBsProps = {
  data: ChatMessageType
}

export default function FileBs({ data }: FileBsProps) {
  const { t } = useTranslation('flow')
  const avatarColor = colorList[(data.sender?.split('').reduce((num, s) => num + s.charCodeAt(0), 0) || 0) % colorList.length]
  const files = Array.isArray(data.files) ? data.files : []

  const handleDownloadFile = (file?: { file_url?: string; file_name?: string; path?: string; name?: string }) => {
    if (!file) return
    const url = file.file_url || file.path
    const name = file.file_name || file.name || 'file'
    if (url) downloadFile(url, name)
  }

  if (!files.length) return null

  return (
    <div className="flex w-full py-1">
      <div className="w-fit min-h-8 rounded-2xl px-6 py-4 max-w-[90%]">
        {data.sender && (
          <p className="mb-2 inline-flex rounded-full px-2 py-1 text-xs text-white" style={{ background: avatarColor }}>
            {data.sender}
          </p>
        )}
        <div className="flex gap-2">
          <div className="flex h-6 w-6 min-w-6 items-center justify-center rounded-full text-white" style={{ background: avatarColor }}>
            <AvatarIcon />
          </div>
          <div
            className="flex w-52 cursor-pointer gap-2 rounded-sm border border-border bg-background-main-content px-4 py-2 shadow-sm transition-colors hover:bg-muted/50"
            onClick={() => handleDownloadFile(files[0] as any)}
          >
            <div className="flex items-center">
              <WordIcon />
            </div>
            <div>
              <h1 className="text-sm font-bold">{(files[0] as any)?.file_name ?? (files[0] as any)?.name}</h1>
              <p className="mt-1 text-xs text-text-hint">{t('chat.clickDownload')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
