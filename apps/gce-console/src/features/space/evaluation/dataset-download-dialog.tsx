import { forwardRef, useImperativeHandle, useState } from 'react'
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, Spinner, downloadBlob } from '@gce/ui'
import { useToast } from '@/hooks/use-toast'
import { useTranslation } from 'react-i18next'
import {
  evaluationEvaluationDatasetDetailGet,
  evaluationEvaluationVersionDatasetExportDatasetZipGet,
  type EvaluationDatasetDetailVO,
} from '@/servers'

type OpenPayload = { datasetId: number; datasetName?: string }

const DatasetDownloadDialog = forwardRef<{ open: (payload: OpenPayload) => void }, unknown>((_props, ref) => {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [originalVersionId, setOriginalVersionId] = useState<number | undefined>()
  const [datasetName, setDatasetName] = useState<string | undefined>()
  const [versions, setVersions] = useState<EvaluationDatasetDetailVO[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])

  useImperativeHandle(ref, () => ({
    open: async ({ datasetId, datasetName }: OpenPayload) => {
      setOpen(true)
      setOriginalVersionId(datasetId)
      setDatasetName(datasetName)
      setVersions([])
      setSelectedIds([])
      setLoading(true)
      const { data, error } = await evaluationEvaluationDatasetDetailGet({ original_version_id: datasetId })
      setLoading(false)
      if (error) return
      setVersions(data || [])
      setSelectedIds((data || []).map((item) => Number(item.id)).filter(Boolean))
    },
  }))

  const toggleSelect = (id?: number) => {
    if (!id) return
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]))
  }

  const handleDownload = async () => {
    if (!selectedIds.length) {
      toast.warning(t('selectVersionToDownload'))
      return
    }
    if (!originalVersionId) {
      toast.error(t('datasetIdMissing'))
      return
    }
    setLoading(true)
    const { data, error } = await evaluationEvaluationVersionDatasetExportDatasetZipGet(
      { original_version_id: originalVersionId, version_ids: selectedIds },
      { responseType: 'blob' }
    )
    setLoading(false)
    if (error) {
      toast.error(t('downloadFailed'))
      return
    }
    const fileName = t('evaluationDatasetZipName')
    downloadBlob(data as unknown as Blob, fileName)
    toast.success(t('downloadComplete'))
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{t('selectVersionDownload')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 flex-1 min-h-0 max-h-[60vh] overflow-auto">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner className="h-4 w-4" />
              {t('loading')}
            </div>
          )}
          {!loading && versions.length === 0 && <div className="text-sm text-muted-foreground">{t('noVersions')}</div>}
          {!loading &&
            versions.map((item) => (
              <label
                key={item.id}
                className="flex items-center justify-between border rounded-sm px-3 py-2 cursor-pointer gap-3"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(Number(item.id))}
                    onChange={() => toggleSelect(Number(item.id))}
                  />
                  <div className="flex flex-col">
                    <span className="font-medium">{item.versionName || '-'}</span>
                    <span className="text-xs text-muted-foreground">{item.updatedTime || '-'}</span>
                  </div>
                </div>
              </label>
            ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
            {t('cancel')}
          </Button>
          <Button size="sm" onClick={handleDownload} disabled={loading || !selectedIds.length}>
            {loading && <Spinner className="mr-1 h-4 w-4" />}
            {t('download')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
})

export default DatasetDownloadDialog
