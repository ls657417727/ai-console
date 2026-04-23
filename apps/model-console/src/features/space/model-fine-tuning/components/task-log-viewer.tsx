import { useState } from 'react'
import { Button, Spinner, downloadBlob } from '@gce/ui'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@gce/ui/components/dialog'
import { Download, Expand } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import { useToast } from '@/hooks/use-toast'

type TaskLogViewerProps = {
  content?: string
  loading?: boolean
  downloadRequest?: () => Promise<unknown>
  downloadFileName?: string
  downloadDisabled?: boolean
  showDownloadButton?: boolean
  emptyTitle?: string
  downloadText?: string
  downloadSuccessText?: string
  className?: string
  preClassName?: string
}

function getBlobFromDownloadResult(result: unknown): Blob | undefined {
  if (result instanceof Blob) return result
  if (typeof result === 'string') {
    return new Blob([result], {
      type: 'text/plain;charset=utf-8',
    })
  }
  if (result instanceof ArrayBuffer) {
    return new Blob([result], {
      type: 'text/plain;charset=utf-8',
    })
  }
  if (!result || typeof result !== 'object') return undefined

  const record = result as Record<string, unknown>
  if (record.data instanceof Blob) return record.data
  if (typeof record.data === 'string') {
    return new Blob([record.data], {
      type: 'text/plain;charset=utf-8',
    })
  }
  if (record.data instanceof ArrayBuffer) {
    return new Blob([record.data], {
      type: 'text/plain;charset=utf-8',
    })
  }
  if (record.body instanceof Blob) return record.body
  if (record.blob instanceof Blob) return record.blob

  return undefined
}

/**
 * 通用日志展示组件，支持外部注入日志内容与下载行为。
 */
function TaskLogViewer({
  content,
  loading,
  downloadRequest,
  downloadFileName = 'task-log.log',
  downloadDisabled,
  showDownloadButton = false,
  emptyTitle,
  downloadText,
  downloadSuccessText,
  className = '',
  preClassName = '',
}: TaskLogViewerProps) {
  const { t } = useTranslation()
  const { message } = useToast()
  const [downloading, setDownloading] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const resolvedEmptyTitle =
    emptyTitle || t('page.modelFineTuning.logViewer.empty')
  const resolvedDownloadText =
    downloadText || t('page.modelFineTuning.logViewer.download')
  const resolvedDownloadSuccessText =
    downloadSuccessText || t('page.modelFineTuning.logViewer.downloadSuccess')
  const resolvedPreviewText = t('page.modelFineTuning.logViewer.preview')
  const resolvedPreviewTitle = t('page.modelFineTuning.logViewer.previewTitle')
  const hasContent = Boolean(content)
  const canDownload =
    Boolean(downloadRequest) && (showDownloadButton || hasContent)
  const shouldShowActionBar = canDownload || hasContent
  const logPreClassName =
    'bg-layout text-text-primary border-border overflow-auto rounded-[6px] border p-4 text-[12px] leading-[1.6]'

  /**
   * 组件内统一处理日志下载逻辑。
   */
  async function handleDownload() {
    if (!downloadRequest) return
    setDownloading(true)
    try {
      const result = await downloadRequest()
      const blob = getBlobFromDownloadResult(result)
      if (!blob) {
        message({
          variant: 'error',
          description: t('page.modelFineTuning.logViewer.downloadFailed'),
        })
        return
      }
      downloadBlob(blob, downloadFileName)
      message({
        variant: 'success',
        description: resolvedDownloadSuccessText,
      })
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className={`space-y-4 pt-2 ${className}`.trim()}>
      {shouldShowActionBar && (
        <div className='flex justify-end gap-2'>
          {hasContent && (
            <Button
              variant='outline'
              onClick={() => {
                setPreviewOpen(true)
              }}
            >
              <Expand className='size-4'></Expand>
              {resolvedPreviewText}
            </Button>
          )}
          {canDownload && (
            <Button
              variant='outline'
              onClick={() => {
                void handleDownload()
              }}
              disabled={downloadDisabled || downloading}
            >
              {downloading && <Spinner className='size-4'></Spinner>}
              <Download className='size-4'></Download>
              {resolvedDownloadText}
            </Button>
          )}
        </div>
      )}

      <div className='relative min-h-[80px]'>
        <Loading loading={loading}></Loading>
        {hasContent ? (
          <pre
            className={`${logPreClassName} max-h-[520px] ${preClassName}`.trim()}
          >
            {content}
          </pre>
        ) : (
          <div className='pt-10'>
            <EmptyComp title={resolvedEmptyTitle}></EmptyComp>
          </div>
        )}
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className='flex h-[calc(100vh-24px)] w-[calc(100vw-24px)] max-w-none flex-col gap-0 p-0'>
          <DialogHeader className='border-b px-4 py-3'>
            <DialogTitle>{resolvedPreviewTitle}</DialogTitle>
          </DialogHeader>
          <div className='flex-1 overflow-hidden p-4'>
            <pre
              className={`${logPreClassName} h-full max-h-none ${preClassName}`.trim()}
            >
              {content}
            </pre>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default TaskLogViewer
