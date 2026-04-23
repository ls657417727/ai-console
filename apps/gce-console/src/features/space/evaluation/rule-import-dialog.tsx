import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react'
import { z } from 'zod'
import type { TFunction } from 'i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  downloadBlob,
} from '@gce/ui'
import DialogComp from '@/components/common/dialog'
import Upload from '@/components/upload'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { useToast } from '@/hooks/use-toast'
import { useTranslation } from 'react-i18next'
import {
  evaluationEvaluationRuleImportRuleErrorExportPost,
  evaluationEvaluationRuleImportRulePost,
  evaluationEvaluationRuleImportRuleTemplateDownloadGet,
  type BackendAppPlatformSchemaEvaluationRuleImportErrorResponse,
  type EvaluationRuleImportResult,
} from '@/servers'
import { useAuth } from '@/context/auth-provider'
import RequiredLabel from '@/components/data-table/required-label'

const buildFormSchema = (t: TFunction) =>
  z.object({
    file: z.custom<File>((val) => val instanceof File, t('fileRequired')),
  })

type FormValues = z.infer<ReturnType<typeof buildFormSchema>>
type ViewMode = 'upload' | 'result'
type ErrorRecordRow = BackendAppPlatformSchemaEvaluationRuleImportErrorResponse & { _rowKey: string }
const ERROR_PAGE_SIZE = 10

type RuleImportDialogProps = {
  onChange?: () => void
}

const RuleImportDialog = forwardRef<any, RuleImportDialogProps>(({ onChange }, ref) => {
  const { message } = useToast()
  const { activeSpace } = useAuth()
  const { t } = useTranslation('space')
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('upload')
  const [importResult, setImportResult] = useState<EvaluationRuleImportResult | null>(null)
  const [errorExportLoading, setErrorExportLoading] = useState(false)
  const [errorCurrentPage, setErrorCurrentPage] = useState(1)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { file: undefined as unknown as File },
  })

  const errorColumns = useMemo<TableColumn<ErrorRecordRow>[]>(
    () => [
      {
        key: 'ruleName',
        title: t('evaluation.ruleName'),
        dataIndex: 'ruleName',
        align: 'left',
        render: (value) => value || '-',
      },
      {
        key: 'description',
        title: t('evaluation.ruleDescription'),
        dataIndex: 'description',
        align: 'left',
        render: (value) => value || '-',
      },
      {
        key: 'prompt',
        title: t('evaluation.rulePrompt'),
        dataIndex: 'prompt',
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
    open() {
      form.reset({ file: undefined as unknown as File })
      setViewMode('upload')
      setImportResult(null)
      setLoading(false)
      setErrorExportLoading(false)
      setErrorCurrentPage(1)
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
    try {
      const { error, data } = await evaluationEvaluationRuleImportRulePost({
        file: values.file as unknown as string,
        space_id: spaceId,
      })
      if (error) return
      const result = data || {}
      setImportResult(result)
      setViewMode('result')
      if ((result.successCount || 0) > 0) {
        onChange?.()
      }
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadTemplate = async () => {
    const { error, data } = await evaluationEvaluationRuleImportRuleTemplateDownloadGet({
      responseType: 'blob',
    })
    if (!error) {
      downloadBlob(data as unknown as Blob, t('evaluation.ruleImportTemplateFileName'))
      message({ variant: 'success', description: t('templateDownloadSuccess') })
    }
  }

  const handleOnSuccess = (field: any, [_path, _filename, files]: any) => {
    const file = files?.[0]
    if (file) {
      field.onChange(file)
    }
  }

  const handleDownloadErrorRecords = async () => {
    if (!importResult?.errorRecords?.length) return
    setErrorExportLoading(true)
    const { error, data } = await evaluationEvaluationRuleImportRuleErrorExportPost(
      { errorRecords: importResult.errorRecords },
      { responseType: 'blob' }
    )
    setErrorExportLoading(false)
    if (error) return
    downloadBlob(data as unknown as Blob, t('evaluation.ruleImportErrorRecordsFileName'))
    message({ variant: 'success', description: t('evaluation.dataset.downloadSuccess') })
  }

  const successCount = importResult?.successCount || 0
  const errorCount = importResult?.errorCount ?? errorRecords.length

  return (
    <DialogComp
      loading={loading}
      className={viewMode === 'upload' ? 'w-[500px]' : 'w-[840px]'}
      title={viewMode === 'upload' ? t('evaluation.ruleImportTitle') : t('evaluation.dataset.importResultTitle')}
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

export default RuleImportDialog
