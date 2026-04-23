import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  Input,
  Textarea,
  downloadBlob,
} from '@gce/ui'
import DialogComp from '@/components/common/dialog'
import Upload from '@/components/upload'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { useToast } from '@/hooks/use-toast'
import RequiredLabel from '@/components/data-table/required-label'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useAuth } from '@/context/auth-provider'
import {
  evaluationEvaluationVersionDatasetImportVersionDatasetErrorExportPost,
  type BackendAppPlatformSchemaEvaluationVersionDatasetImportErrorResponse,
  type EvaluationDatasetCreateResultVO,
  type EvaluationVersionDatasetImportResult,
  evaluationEvaluationDatasetCreatePost,
  evaluationEvaluationDatasetCreateVersionPost,
  evaluationEvaluationDatasetImportDatasetTemplateDownloadGet,
} from '@/servers'

const buildFormSchema = (t: TFunction) =>
  z.object({
    dataset_name: z
      .string()
      .trim()
      .min(1, t('datasetNameRequired'))
      .max(20, t('maxChars20')),
    version_name: z
      .string()
      .trim()
      .min(1, t('versionNameRequired'))
      .max(20, t('maxChars20')),
    description: z
      .string()
      .trim()
      .min(1, t('versionDescriptionRequired'))
      .max(200, t('maxChars200')),
    file: z.custom<File>((val) => val instanceof File, t('fileRequired')),
  })

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>

type DatasetCreateDialogProps = {
  onSuccess?: () => void
}

type OpenPayload = { datasetName?: string; originalVersionId?: number }
type ViewMode = 'upload' | 'result'
type ErrorRecordRow = BackendAppPlatformSchemaEvaluationVersionDatasetImportErrorResponse & { _rowKey: string }
const ERROR_PAGE_SIZE = 10

const DatasetCreateDialog = forwardRef<
  { open: (payload?: OpenPayload) => void },
  DatasetCreateDialogProps
>(({ onSuccess }, ref) => {
  const { message } = useToast()
  const { t } = useTranslation('space')
  const { activeSpace } = useAuth()
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [preset, setPreset] = useState<OpenPayload | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('upload')
  const [importResult, setImportResult] = useState<EvaluationVersionDatasetImportResult | null>(null)
  const [errorExportLoading, setErrorExportLoading] = useState(false)
  const [errorCurrentPage, setErrorCurrentPage] = useState(1)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [highlightFailedFile, setHighlightFailedFile] = useState(false)

  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      dataset_name: '',
      version_name: '',
      description: '',
      file: undefined as unknown as File,
    },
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
    open(payload?: OpenPayload) {
      setPreset(payload || null)
      form.reset({
        dataset_name: payload?.datasetName || '',
        version_name: '',
        description: '',
        file: undefined as unknown as File,
      })
      setViewMode('upload')
      setImportResult(null)
      setLoading(false)
      setErrorExportLoading(false)
      setSelectedFiles([])
      setHighlightFailedFile(false)
      setOpen(true)
    },
  }))

  const handleSubmit = async (values: FormValues) => {
    const spaceId = activeSpace?.id
    if (!spaceId) {
      message({ variant: 'error', description: t('evaluation.selectSpaceRequired') })
      return
    }
    setLoading(true)
    const basePayload = {
      dataset_name: values.dataset_name.trim(),
      version_name: values.version_name.trim(),
      description: (values.description ?? '').trim(),
      file: values.file as unknown as string,
      space_id: spaceId,
    }
    const { error, data } = preset?.originalVersionId
      ? await evaluationEvaluationDatasetCreateVersionPost({
        ...basePayload,
        original_version_id: preset.originalVersionId,
      })
      : await evaluationEvaluationDatasetCreatePost(basePayload)
    setLoading(false)
    if (error) return
    const result = (data as EvaluationDatasetCreateResultVO | undefined)?.importResult || {}
    setImportResult(result)
    setViewMode('result')
    setHighlightFailedFile(false)
    onSuccess?.()
  }

  const handleDownloadTemplate = async () => {
    const { error, data } = await evaluationEvaluationDatasetImportDatasetTemplateDownloadGet({
      responseType: 'blob',
    })
    if (!error) {
      downloadBlob(data as unknown as Blob, t('evaluationDatasetTemplateFileName'))
      message({ variant: 'success', description: t('templateDownloadSuccess') })
    }
  }

  const handleOnSuccess = (field: any, [_path, _filename, files]: any) => {
    const nextFiles = (files || []).filter(Boolean) as File[]
    const file = nextFiles[0]
    setSelectedFiles(nextFiles)
    if (file) {
      field.onChange(file)
    } else {
      field.onChange(undefined as unknown as File)
    }
    setHighlightFailedFile(false)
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

  const successCount = importResult?.successCount || 0
  const errorCount = importResult?.errorCount ?? errorRecords.length
  const ignoredDuplicateCount = importResult?.ignoredDuplicateCount || 0
  const ignoredDuplicateMessage = importResult?.ignoredDuplicateMessage?.trim()
  const duplicateTip =
    ignoredDuplicateMessage ||
    (ignoredDuplicateCount > 0
      ? t('evaluation.dataset.ignoredDuplicateCount', { count: ignoredDuplicateCount })
      : '')
  const showBackButton = viewMode === 'result' && successCount === 0

  return (
    <DialogComp
      loading={loading}
      className={viewMode === 'upload' ? 'w-[520px]' : 'w-[840px]'}
      title={viewMode === 'upload'
        ? (preset?.originalVersionId ? t('newVersion') : t('newEvaluationSet'))
        : t('evaluation.dataset.importResultTitle')}
      open={open}
      setOpen={setOpen}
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
            {showBackButton && (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setViewMode('upload')
                  setHighlightFailedFile(true)
                }}
              >
                {t('common.back')}
              </Button>
            )}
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
              name="dataset_name"
              render={({ field }) => (
                <FormItem>
                  <RequiredLabel>{t('evaluationSetName')}</RequiredLabel>
                  <FormControl>
                    <Input placeholder={t('inputPlaceholder')} disabled={!!preset?.datasetName} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="version_name"
              render={({ field }) => (
                <FormItem>
                  <RequiredLabel>{t('versionName')}</RequiredLabel>
                  <FormControl>
                    <Input placeholder={t('inputPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem className="mt-4">
                  <RequiredLabel>{t('versionDescription')}</RequiredLabel>
                  <FormControl>
                    <Textarea placeholder={t('versionDescriptionPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="file"
              render={({ field }) => (
                <FormItem className="mt-4">
                  <RequiredLabel>{t('uploadFile')}</RequiredLabel>
                  <FormControl>
                    <Upload
                      uploadUrl=""
                      accept={['xls', 'xlsx']}
                      filekey="file"
                      fileList={selectedFiles}
                      fileNameClassName={highlightFailedFile ? 'text-error dark:text-error' : undefined}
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
            <Button type="button" variant="outline" size="sm" onClick={handleDownloadTemplate}>
              {t('downloadTemplate')}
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
})

export default DatasetCreateDialog
