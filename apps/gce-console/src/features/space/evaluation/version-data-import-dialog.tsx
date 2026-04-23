import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Button, Form, FormControl, FormField, FormItem, FormMessage, downloadBlob } from '@gce/ui'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import DialogComp from '@/components/common/dialog'
import Upload from '@/components/upload'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { useToast } from '@/hooks/use-toast'
import {
  evaluationEvaluationVersionDatasetExportDatasetZipGet,
  evaluationEvaluationVersionDatasetImportVersionDatasetErrorExportPost,
  evaluationEvaluationVersionDatasetImportVersionDatasetPost,
  type BackendAppPlatformSchemaEvaluationVersionDatasetImportErrorResponse,
  type EvaluationVersionDatasetImportResult,
} from '@/servers'
import RequiredLabel from '@/components/data-table/required-label'

const buildFormSchema = (t: TFunction) =>
  z.object({
    file: z.custom<File>((val) => val instanceof File, t('evaluation.dataset.fileRequired')),
  })
type FormValues = z.infer<ReturnType<typeof buildFormSchema>>
type ViewMode = 'upload' | 'result'
type ErrorRecordRow = BackendAppPlatformSchemaEvaluationVersionDatasetImportErrorResponse & { _rowKey: string }
const ERROR_PAGE_SIZE = 10

const VersionDataImportDialog = forwardRef<{ open: (datasetId: number) => void }, { onSuccess?: () => void }>(
  ({ onSuccess }, ref) => {
    const { message } = useToast()
    const { t } = useTranslation('space')
    const formSchema = useMemo(() => buildFormSchema(t), [t])
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [datasetId, setDatasetId] = useState<number>()
    const [viewMode, setViewMode] = useState<ViewMode>('upload')
    const [importResult, setImportResult] = useState<EvaluationVersionDatasetImportResult | null>(null)
    const [errorExportLoading, setErrorExportLoading] = useState(false)
    const [errorCurrentPage, setErrorCurrentPage] = useState(1)

    const form = useForm<FormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: { file: undefined as unknown as File },
    })

    const errorColumns = useMemo<TableColumn<ErrorRecordRow>[]>(
      () => [
        {
          key: 'input',
          title: t('userInputColumn'),
          dataIndex: 'input',
          align: 'left',
          render: (value) => value || '-',
        },
        {
          key: 'output',
          title: t('expectedOutputColumn'),
          dataIndex: 'output',
          align: 'left',
          render: (value) => value || '-',
        },
        {
          key: 'errorReason',
          title: t('evaluation.dataset.errorReasonColumn'),
          dataIndex: 'errorReason',
          align: 'left',
          render: (_value, record) => record?.errorReason || record?.errorMessage || '-',
        },
      ],
      [t]
    )

    const errorRecords = useMemo<ErrorRecordRow[]>(
      () =>
        (importResult?.errorRecords || []).map((item, index) => ({
          ...item,
          _rowKey: `${item.rowIndex ?? 'row'}-${index}`,
        })),
      [importResult]
    )

    const showErrorPagination = errorRecords.length > ERROR_PAGE_SIZE

    const paginatedErrorRecords = useMemo(() => {
      if (!showErrorPagination) return errorRecords
      const start = (errorCurrentPage - 1) * ERROR_PAGE_SIZE
      return errorRecords.slice(start, start + ERROR_PAGE_SIZE)
    }, [errorCurrentPage, errorRecords, showErrorPagination])

    useEffect(() => {
      setErrorCurrentPage(1)
    }, [importResult])

    useImperativeHandle(ref, () => ({
      open: (id: number) => {
        setDatasetId(id)
        form.reset({ file: undefined as unknown as File })
        setViewMode('upload')
        setImportResult(null)
        setLoading(false)
        setErrorExportLoading(false)
        setOpen(true)
      },
    }))

    const handleSubmit = async (values: FormValues) => {
      if (!datasetId) return
      setLoading(true)
      const { error, data } = await evaluationEvaluationVersionDatasetImportVersionDatasetPost({
        dataset_id: datasetId,
        file: values.file as unknown as string,
      })
      setLoading(false)
      if (error) return
      const result = data || {}
      setImportResult(result)
      setViewMode('result')
      if ((result.successCount || 0) > 0) {
        onSuccess?.()
      }
    }

    const handleDownload = async () => {
      if (!datasetId) return
      const { error, data } = await evaluationEvaluationVersionDatasetExportDatasetZipGet(
        { original_version_id: datasetId, version_ids: [datasetId] },
        { responseType: 'blob' }
      )
      if (!error) {
        downloadBlob(data as unknown as Blob, t('evaluation.dataset.zipFileName'))
        message({ variant: 'success', description: t('evaluation.dataset.downloadSuccess') })
      }
    }

    const handleDownloadErrorRecords = async () => {
      if (!importResult?.errorRecords?.length) return
      setErrorExportLoading(true)
      const { error, data } = await evaluationEvaluationVersionDatasetImportVersionDatasetErrorExportPost(
        { errorRecords: importResult.errorRecords },
        { responseType: 'blob' }
      )
      setErrorExportLoading(false)
      if (error) return
      downloadBlob(data as unknown as Blob, t('evaluation.dataset.errorRecordsFileName'))
      message({ variant: 'success', description: t('evaluation.dataset.downloadSuccess') })
    }

    const handleOnSuccess = (field: any, [_path, _filename, files]: any) => {
      const file = files?.[0]
      if (file) {
        field.onChange(file)
      }
    }

    const successCount = importResult?.successCount || 0
    const errorCount = importResult?.errorCount || 0
    const ignoredDuplicateCount = importResult?.ignoredDuplicateCount || 0
    const ignoredDuplicateMessage = importResult?.ignoredDuplicateMessage?.trim()
    const duplicateTip =
      ignoredDuplicateMessage ||
      (ignoredDuplicateCount > 0
        ? t('evaluation.dataset.ignoredDuplicateCount', { count: ignoredDuplicateCount })
        : '')

    return (
      <DialogComp
        title={viewMode === 'upload' ? t('evaluation.dataset.importTitle') : t('evaluation.dataset.importResultTitle')}
        className={viewMode === 'upload' ? 'w-[480px]' : 'w-[840px]'}
        open={open}
        setOpen={setOpen}
        loading={loading}
        customFooterRender={() =>
          viewMode === 'upload' ? (
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={loading}>
                {t('common.cancel')}
              </Button>
              <Button type="button" onClick={form.handleSubmit(handleSubmit)} disabled={loading}>
                {t('common.confirm')}
              </Button>
            </div>
          ) : (
            <div className="flex justify-end gap-2">
              <Button type="button" onClick={() => setOpen(false)}>
                {t('common.close')}
              </Button>
            </div>
          )
        }
      >
        {viewMode === 'upload' ? (
          <>
            <Form {...form}>
              <FormField
                control={form.control}
                name="file"
                render={({ field }) => (
                  <FormItem>
                    <RequiredLabel>{t('evaluation.dataset.uploadFile')}</RequiredLabel>
                    <FormControl>
                      <Upload
                        uploadUrl=""
                        accept={['xls', 'xlsx']}
                        filekey="file"
                        onSuccess={(...args: any[]) => handleOnSuccess(field, args)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </Form>
            <div className="mt-3 rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-700">
              {t('evaluation.dataset.duplicateRuleHint')}
            </div>
            <div className="mt-3">
              <Button type="button" variant="outline" size="sm" onClick={handleDownload}>
                {t('evaluation.dataset.downloadCurrent')}
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="rounded-sm border bg-muted/20 p-4">
              <div className="flex items-center justify-between text-sm font-medium text-emerald-600">
                <span>{t('evaluation.dataset.importSuccessCount', { count: successCount })}</span>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-sm font-medium text-error">
                  {t('evaluation.dataset.importErrorCount', { count: errorCount })}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!errorCount || errorExportLoading}
                  onClick={handleDownloadErrorRecords}
                >
                  {t('evaluation.dataset.downloadErrorRecords')}
                </Button>
              </div>
              {!!duplicateTip && <div className="mt-3 text-sm text-amber-600">{duplicateTip}</div>}
            </div>
            <div className="text-sm font-medium">{t('evaluation.dataset.errorRecordsTitle')}</div>
            <div className="h-[320px]">
              <Table
                data={paginatedErrorRecords}
                columns={errorColumns}
                rowKey="_rowKey"
                boxClassName="h-full min-h-0"
                emptyText={<div className="text-sm text-muted-foreground mt-20">{t('evaluation.dataset.noErrorRecords')}</div>}
                pagination={
                  showErrorPagination
                    ? {
                      current: errorCurrentPage,
                      pageSize: ERROR_PAGE_SIZE,
                      total: errorRecords.length,
                      onChange: (page) => setErrorCurrentPage(page),
                    }
                    : undefined
                }
              />
            </div>
          </div>
        )}
      </DialogComp>
    )
  }
)

export default VersionDataImportDialog
