import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Spinner, downloadBlob } from '@gce/ui'
import { feignApiDistillationLogGet, type ModelTaskLogContentResponse } from '@/servers'
import EmptyComp from '@/components/common/empty-comp'
import { useToast } from '@/hooks/use-toast'

type DistillationDetailLogTabProps = {
  detailTexts: {
    logs: {
      title: string
      detailTitle: string
    }
  }
  taskId: string
  selectedRecordId: string
  taskName?: string
  trainLog?: ModelTaskLogContentResponse
}

const DistillationDetailLogTab = ({
  detailTexts,
  taskId,
  selectedRecordId,
  taskName,
  trainLog,
}: DistillationDetailLogTabProps) => {
  const { t } = useTranslation()
  const { message } = useToast()
  const [downloadLogLoading, setDownloadLogLoading] = useState(false)

  const getLogFileName = () => {
    const safeTaskName = (taskName || 'distillation-task').replace(
      /[\\/:*?"<>|]/g,
      '_'
    )
    return `${safeTaskName}-${selectedRecordId || 'log'}.log`
  }

  // 下载日志函数放在日志组件内部，父组件只透传状态值。
  const handleDownloadLog = async () => {
    if (!selectedRecordId) return

    setDownloadLogLoading(true)
    const { error, data } = await feignApiDistillationLogGet(
      {
        id: selectedRecordId,
        taskId,
      },
      { responseType: 'blob', hideToast: true }
    )
    setDownloadLogLoading(false)
    console.log('error', error)
    if (error || !data) {
      return message({
        type: 'error',
        title: '下载出错或该记录无日志文件',
      })
    }

    downloadBlob(data as Blob, getLogFileName())
    message({
      variant: 'success',
      description: t('common.operateSuccess'),
    })
  }

  return (
    <div className='rounded-lg bg-[#F6F8FA] dark:bg-layout p-4'>
      <div className='mb-4 flex items-center justify-between gap-4'>
        <div className='text-text-primary text-base font-[500]'>
          {detailTexts.logs.detailTitle}
        </div>
        <Button
          variant='outline'
          disabled={!selectedRecordId || downloadLogLoading}
          onClick={() => {
            void handleDownloadLog()
          }}
        >
          {downloadLogLoading && <Spinner className='size-4'></Spinner>}
          {t('common.downloadLog')}
        </Button>
      </div>
      <div className='rounded-[8px] border bg-background p-4'>
        {trainLog?.content ? (
          <pre className='min-h-[360px] overflow-auto rounded-[8px] border border-dashed bg-[#fbfbfd] dark:bg-layout p-4 text-sm whitespace-pre-wrap break-words'>
            {trainLog.content}
          </pre>
        ) : (
          <div className='flex items-center justify-center rounded-[8px] p-4'>
            <EmptyComp title={t('common.noData')}></EmptyComp>
          </div>
        )}
      </div>
    </div>
  )
}

export default DistillationDetailLogTab
