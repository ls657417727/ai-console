import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { fileContentGet, type SysUserImportLogPageVO } from '@/servers'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  downloadBlob,
} from '@gce/ui'
import Tag from '@gce/ui/custom/tag'
import { useTranslation } from 'react-i18next'
import { useDict } from '@/hooks/use-dict'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import Table from '@/components/table'
import TableFormSearch, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import type { TableColumn } from '@/components/table/type'
import Upload from '@/components/upload'

type ImportDialogFormValues = {
  file?: File
  [key: string]: any
}

type ImportDialogApiResult<T = any> = {
  error?: unknown
  data?: T
}

type ReserveTableQueryApi = (params: any) => Promise<{
  error?: unknown
  data?: {
    page?: {
      total?: number
      size?: number
    }
    content?: any[]
    empty?: boolean
  }
}>

type ReserveRowDownloadApi = (record: any) => Promise<ImportDialogApiResult>

export type ImportUserDialogRef = {
  open: (item?: any) => void
}

type SubmitSuccessHandlerContext = {
  data: any
  formData: ImportDialogFormValues
  close: () => void
  onChange?: () => void
  message: ReturnType<typeof useToast>['message']
  t: (key: string, options?: any) => string
}

export type ImportDialogSubmitSuccessHandler = (
  context: SubmitSuccessHandlerContext
) => boolean | void | Promise<boolean | void>

export interface CommonImportUserDialogProps {
  onChange?: () => void
  title: string
  defaultValues?: Record<string, any>
  baseSchema?: z.ZodObject<any>
  submitApi: (params: any) => Promise<ImportDialogApiResult>
  downloadTemplateApi: (options?: any) => Promise<ImportDialogApiResult>
  downloadFileName: string | (() => string)
  onSubmitSuccess?: ImportDialogSubmitSuccessHandler
  showInstruction?: boolean
  pageQueryApi?: ReserveTableQueryApi
  rowTemplateDownloadApi?: ReserveRowDownloadApi
  tableColumns?: TableColumn<any>[]
  tableApiParams?: Record<string, any>
  tableSearchOptions?: TableFormSearchConfig<any>
}

const DEFAULT_FORM: ImportDialogFormValues = {
  file: undefined,
}

const CommonImportUserDialog = forwardRef<
  ImportUserDialogRef,
  CommonImportUserDialogProps
>(
  (
    {
      onChange,
      title,
      defaultValues = {},
      baseSchema = z.object({}),
      submitApi,
      downloadTemplateApi,
      downloadFileName,
      onSubmitSuccess,
      showInstruction = true,
      pageQueryApi,
      rowTemplateDownloadApi,
      tableColumns,
      tableApiParams,
      tableSearchOptions,
    },
    ref
  ) => {
    const { t } = useTranslation()
    const { message } = useToast()
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [rowDownloadLoading, setRowDownloadLoading] = useState<string | null>(
      null
    )
    const [reserveTableSearchValues, setReserveTableSearchValues] = useState<
      Record<string, any>
    >({})
    const [tableSearchFormKey, setTableSearchFormKey] = useState(0)
    const showReserveTable = Boolean(pageQueryApi)

    const fallbackPageQueryApi = useCallback<ReserveTableQueryApi>(async () => {
      return {
        error: false,
        data: {
          content: [],
          page: {
            total: 0,
            size: 10,
          },
        },
      }
    }, [])

    const {
      data: reserveTableData,
      loading: reserveTableLoading,
      pagination: reserveTablePagination,
      search: searchReserveTable,
      reload,
      reset: resetReserveTable,
    } = useTable({
      apiParams: {
        current: 1,
        size: 10,
        ...(tableApiParams || {}),
      },
      apiFn: ((params: any) =>
        pageQueryApi
          ? pageQueryApi(params)
          : fallbackPageQueryApi(params)) as any,
      unInitData: true,
    })

    const formSchema = useMemo(
      () =>
        baseSchema.extend({
          file: z.file(t('uploadFile.selectFile')),
        }),
      [baseSchema, t]
    )

    const getDefaultValues = useCallback(
      () => ({
        ...DEFAULT_FORM,
        ...defaultValues,
      }),
      [defaultValues]
    )

    const form = useForm<ImportDialogFormValues>({
      resolver: zodResolver(formSchema),
      defaultValues: getDefaultValues(),
    })

    useImperativeHandle(
      ref,
      () => ({
        open() {
          setOpen(true)
          form.reset(getDefaultValues())
          setReserveTableSearchValues({})
          setTableSearchFormKey((prev) => prev + 1)
          if (showReserveTable) {
            searchReserveTable(tableApiParams || {})
          }
        },
      }),
      [
        form,
        getDefaultValues,
        searchReserveTable,
        showReserveTable,
        tableApiParams,
      ]
    )
    useEffect(() => {
      console.log(form.formState.errors)
    }, [form.formState])
    const handleReserveTableSearch = useCallback(() => {
      const nextSearchParams = Object.entries(reserveTableSearchValues).reduce(
        (acc, [key, value]) => {
          if (value === undefined || value === null || value === '') {
            acc[key] = undefined
            return acc
          }

          acc[key] = key === 'status' ? Number(value) : value
          return acc
        },
        { ...(tableApiParams || {}) } as Record<string, any>
      )

      searchReserveTable(nextSearchParams)
    }, [reserveTableSearchValues, searchReserveTable, tableApiParams])

    const handleReserveTableReset = useCallback(() => {
      setReserveTableSearchValues({})
      resetReserveTable(tableApiParams || {})
    }, [resetReserveTable, tableApiParams])

    const handleSubmit = async (formData: ImportDialogFormValues) => {
      setLoading(true)
      try {
        const { error, data } = await submitApi({
          ...formData,
          importType: tableApiParams?.importType || undefined,
        })
        if (error) {
          reload()
          return
        }

        let shouldClose = true
        if (onSubmitSuccess) {
          const result = await onSubmitSuccess({
            data,
            formData,
            close: () => setOpen(false),
            onChange,
            message,
            t,
          })
          shouldClose = result !== false
        }

        if (shouldClose) {
          message({
            variant: 'success',
            // description: t('page.system.innerUser.importSuccess'),
            description: t('uploadFile.uploadFailed'),
          })
          reload()
          onChange?.()
        }
      } finally {
        setLoading(false)
      }
    }

    const handleDownloadFile = async () => {
      const { error, data } = await downloadTemplateApi({
        responseType: 'blob',
      })
      if (!error && data) {
        const fileName =
          typeof downloadFileName === 'function'
            ? downloadFileName()
            : downloadFileName
        downloadBlob(data as unknown as Blob, fileName)
        message({
          variant: 'success',
          description: t('uploadFile.downloadSuccessful'),
        })
      }
    }

    const handleRowTemplateDownload = async (record: any, index: number) => {
      if (!rowTemplateDownloadApi) {
        return
      }
      const rowId = String(record?.id ?? record?.templateId ?? index)
      setRowDownloadLoading(rowId)
      try {
        const { error, data } = await rowTemplateDownloadApi(record)
        if (!error && data) {
          downloadBlob(
            data as unknown as Blob,
            `row-template-${record?.id ?? record?.templateId ?? index}.xlsx`
          )
          message({
            variant: 'success',
            description: t('uploadFile.downloadSuccessful'),
          })
        }
      } finally {
        setRowDownloadLoading(null)
      }
    }
    const handleDownloadTableFile = async (record: SysUserImportLogPageVO) => {
      const fileId = record?.fileId
      if (fileId) {
        const { error, data } = await fileContentGet(
          { id: fileId },
          {
            responseType: 'blob',
          }
        )
        if (!error && data) {
          downloadBlob(data as unknown as Blob, `${record?.name}.xlsx`)
        }
      }
    }
    const { data: importStatusDictData } = useDict('import_status')
    const defaultTableSearchOptions = useMemo<TableFormSearchConfig<any>>(
      () => ({
        searchFields: [
          {
            key: 'name',
            label: t('page.system.innerUser.importLog.fileName'),
            type: 'input',

            showLabel: false,
          },
          {
            key: 'status',
            label: t('page.system.innerUser.importLog.status'),
            type: 'select',
            showLabel: false,
            allowClear: true,
            options: importStatusDictData.map((item) => ({
              label: item.label,
              value: item.value,
            })),
          },
        ],
      }),
      [importStatusDictData, t]
    )
    const defaultReserveTableColumns = useMemo<
      TableColumn<SysUserImportLogPageVO>[]
    >(() => {
      return [
        {
          key: 'name',
          title: t('page.system.innerUser.importLog.fileName'),
          dataIndex: 'name',
          width: 140,
        },
        {
          key: 'status',
          title: t('page.system.innerUser.importLog.status'),
          dataIndex: 'status',
          render: (value, record) => {
            const obj: Record<number, string> = {
              1: 'primary' /* '正在导入' */,
              2: 'success' /* '导入成功' */,
              3: 'warning' /* '部分成功' */,
              4: 'error' /* '全部失败' */,
            }
            return (
              <Tag type={(obj[value] as any) || 'default'}>
                {importStatusDictData.find(
                  (item) => item.value === String(record?.status)
                )?.label || '-'}
              </Tag>
            )
          },
        },
        {
          key: 'message',
          title: t('page.system.innerUser.importLog.message'),
          dataIndex: 'message',
          width: 160,
        },
        {
          key: 'totalCount',
          title: t('page.system.innerUser.importLog.totalCount'),
          dataIndex: 'totalCount',
          width: 80,
        },
        {
          key: 'successCount',
          title: t('page.system.innerUser.importLog.successCount'),
          dataIndex: 'successCount',
          width: 80,
        },
        {
          key: 'failCount',
          title: t('page.system.innerUser.importLog.failCount'),
          dataIndex: 'failCount',
          width: 80,
        },
        {
          key: 'createTime',
          title: t('common.createTime'),
          dataIndex: 'createTime',
          width: 140,
        },
        {
          key: 'op',
          title: t('common.operations'),
          dataIndex: 'op',
          width: 120,
          fixed: 'right',
          render(value, record, index) {
            return (
              <>
                {record?.fileId && (
                  <Button
                    type='button'
                    variant='link'
                    disabled={!record?.fileId}
                    onClick={() => {
                      handleDownloadTableFile(record as SysUserImportLogPageVO)
                    }}
                  >
                    {t('page.system.innerUser.importLog.downloadFile')}
                  </Button>
                )}
              </>
            )
          },
        },
      ]
    }, [
      reserveTablePagination.current,
      reserveTablePagination.pageSize,
      t,
      importStatusDictData,
    ])

    const operationColumn = useMemo<TableColumn<any>>(
      () => ({
        key: 'op',
        title: t('common.operations'),
        dataIndex: 'op',
        width: 120,
        render: (_value, record, index) => {
          const rowId = String(record?.id ?? record?.templateId ?? index)
          return (
            <Button
              type='button'
              variant='link'
              size='sm'
              onClick={() => handleRowTemplateDownload(record, index || 0)}
              disabled={!rowTemplateDownloadApi || rowDownloadLoading === rowId}
            >
              {t('common.download')}
            </Button>
          )
        },
      }),
      [handleRowTemplateDownload, rowDownloadLoading, rowTemplateDownloadApi, t]
    )

    const reserveTableColumns = useMemo<TableColumn<any>[]>(() => {
      const source = tableColumns?.length
        ? tableColumns
        : defaultReserveTableColumns
      const hasOperationColumn = source.some(
        (column) =>
          column.key === 'op' ||
          column.key === 'operate' ||
          column.dataIndex === 'op' ||
          column.dataIndex === 'operate'
      )

      if (hasOperationColumn) {
        return source
      }
      return [...source, operationColumn]
    }, [defaultReserveTableColumns, operationColumn, tableColumns])

    return (
      <DialogComp
        loading={loading}
        className='w-[800px]'
        title={title}
        open={open}
        setOpen={setOpen}
      >
        <Form {...form}>
          <FormField
            control={form.control}
            name='file'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel>
                  {t('uploadFile.uploadFile')}
                </FormRequiredLabel>
                <FormControl>
                  <Upload
                    className='max-w-[450px]'
                    uploadUrl=''
                    accept={['xls', 'xlsx']}
                    filekey='file'
                    onSuccess={(
                      _path: string,
                      _filename: string,
                      files: File[]
                    ) => field.onChange(files?.[0])}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Form>
        <div className='mt-1 mb-1 flex items-center gap-2'>
          {/* <SvgIcon size={20} name='info-tip'></SvgIcon> */}

          <Button
            type='button'
            variant='outline'
            size='sm'
            onClick={handleDownloadFile}
          >
            {t('uploadFile.dowunLoadTemplate')}
          </Button>
          <Button
            type='button'
            variant='default'
            size='sm'
            onClick={form.handleSubmit(handleSubmit)}
          >
            {t('uploadFile.upload')}
          </Button>
        </div>
        {showInstruction ? (
          <div className='text-xs leading-5 text-gray-500'>
            <div>{t('page.system.innerUser.importTitleInstruction')}:</div>
            {!tableApiParams?.spaceId ? <>
              <p>1. {t('page.system.innerUser.importTitleInstruction1')}</p>
              <p>2. {t('page.system.innerUser.importTitleInstruction2')}</p>
              <p>3. {t('page.system.innerUser.importTitleInstruction3')}</p>
              <p>4. {t('page.system.innerUser.importTitleInstruction4')}</p>
            </> :

              <>
                <p>1. {t('page.system.innerUser.importTitleInstruction1')}</p>
                <p>2. {t('page.system.innerUser.importTitleInstruction2')}</p>
                <p>3. {t('page.system.innerUser.importTitleInstruction4')}</p>
              </>
            }
          </div>
        ) : null}
        {showReserveTable ? (
          <div className='mt-4'>
            <TableFormSearch
              key={tableSearchFormKey}
              className='mb-4'
              expand={false}
              visibleThreshold={3}
              options={tableSearchOptions || defaultTableSearchOptions}
              onChange={setReserveTableSearchValues as any}
              onSearch={handleReserveTableSearch}
              onReset={handleReserveTableReset}
              loading={reserveTableLoading}
            />
            <Table
              boxClassName='max-h-[420px]'
              data={reserveTableData}
              columns={reserveTableColumns}
              loading={reserveTableLoading}
              pagination={reserveTablePagination}
            />
          </div>
        ) : null}
      </DialogComp>
    )
  }
)

CommonImportUserDialog.displayName = 'CommonImportUserDialog'

export default CommonImportUserDialog
