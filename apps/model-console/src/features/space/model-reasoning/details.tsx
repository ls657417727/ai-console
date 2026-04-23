import { useMemo, useState } from 'react'
import { useSearch } from '@tanstack/react-router'
import {
  feignApiInferenceLogContentGet,
  feignApiInferenceLogGet,
  modelInferenceTaskDataDetailExportGet,
  modelInferenceTaskDataDetailPageGet,
  modelInferenceTaskDetailGet,
  modelInferenceTaskFiledownloadByTaskIdGet,
  type ModelInferenceTaskDataDetailPageVO,
} from '@/servers'
import { Button, Tabs, TabsList, TabsTrigger, downloadBlob } from '@gce/ui'
import StatusCircle from '@gce/ui/custom/status-circle'
import {
  Clock3,
  Download,
  FileText,
  GaugeCircle,
  ReceiptText,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { usePageRequest, useRequest } from '@/hooks/use-request'
import { useToast } from '@/hooks/use-toast'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SubBack from '@/components/sub-back'
import Table from '@/components/table'
import { TableLayout } from '@/components/table/table-layout'
import type { TableColumn } from '@/components/table/type'
import TaskLogViewer from '../model-fine-tuning/components/task-log-viewer'
import {
  MODEL_INFERENCE_TASK_STATUS_FALLBACK_LABEL_MAP,
  MODEL_REASONING_DETAIL_TAB_OPTIONS,
  ModelInferenceTaskSubmitStatusEnum,
  ModelReasoningDetailTabEnum,
} from './enums'
import type { ModelReasoningDetailTabValue } from './type'
import {
  buildTaskFileItems,
  buildTaskModeTagItems,
  getDisplayText,
  getTaskStatusTagType,
  getTaskSubmitStatusValue,
} from './utils'

/**
 * 模型推理任务详情页。
 */
function ModelReasoningDetailsPage() {
  const { t } = useTranslation()
  const { taskId } = useSearch({
    from: '/_authenticated/space/model-reasoning/details',
  })
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  const { message } = useToast()

  const [activeTab, setActiveTab] = useState<ModelReasoningDetailTabValue>(
    ModelReasoningDetailTabEnum.Detail
  )
  const shouldRequestTaskDetail = Boolean(spaceId && taskId)
  const { data: taskDetailData, loading: taskDetailLoading } = useRequest({
    api: modelInferenceTaskDetailGet,
    immediate: shouldRequestTaskDetail,
    params: useMemo(
      () =>
        shouldRequestTaskDetail && taskId
          ? {
              taskId,
              spaceId,
            }
          : undefined,
      [shouldRequestTaskDetail, taskId, spaceId]
    ),
  })

  const taskDetail = spaceId && taskId ? taskDetailData || undefined : undefined

  // const [pagination, updatePagination] = useState({
  //   current: 1,
  //   pageSize: 10,
  // })
  const {
    data: taskResultData,
    loading: taskResultLoading,
    pagination,
    updatePagination,
  } = usePageRequest({
    api: modelInferenceTaskDataDetailPageGet,
    params: useMemo(
      () =>
        taskId
          ? {
              taskId,
              spaceId,
            }
          : undefined,
      [taskId, spaceId]
    ),
    size: 20,
  })
  const { getData: getTaskResultExportData, loading: taskResultExportLoading } =
    useRequest({
      api: modelInferenceTaskDataDetailExportGet,
      immediate: false,
    })

  const taskStatusValue = useMemo(() => {
    return getTaskSubmitStatusValue(taskDetail)
  }, [taskDetail])

  const taskStatusLabel = useMemo(() => {
    if (!taskDetail?.taskStatus) {
      return ''
    }
    const fallbackLabel =
      MODEL_INFERENCE_TASK_STATUS_FALLBACK_LABEL_MAP[taskDetail.taskStatus] ||
      ''
    return fallbackLabel ? t(fallbackLabel) : ''
  }, [taskDetail?.taskStatus, t])

  const taskStatusTagType = useMemo(() => {
    return getTaskStatusTagType(taskStatusValue)
  }, [taskStatusValue])

  const canViewExecuteLogs =
    taskStatusValue !== ModelInferenceTaskSubmitStatusEnum.NOT_STARTED

  const { data: taskLogData, loading: taskLogLoading } = useRequest({
    api: feignApiInferenceLogContentGet,
    params: useMemo(
      () =>
        taskId
          ? {
              taskId,
              tailLines: 200,
            }
          : undefined,
      [taskId]
    ),
  })
  const { getData: getTaskLogDownloadData, loading: taskLogDownloadLoading } =
    useRequest({
      api: feignApiInferenceLogGet,
      immediate: false,
    })
  const resultColumns = useMemo<
    TableColumn<ModelInferenceTaskDataDetailPageVO>[]
  >(
    () => [
      {
        key: 'index',
        title: t('page.modelReasoning.details.result.table.index'),
        dataIndex: 'index',
        width: 80,
      },
      {
        key: 'input',
        title: t('page.modelReasoning.details.result.table.input'),
        dataIndex: 'input',
        width: 150,
        render: (value) => getDisplayText(value),
      },
      {
        key: 'output',
        title: t('page.modelReasoning.details.result.table.output'),
        dataIndex: 'output',
        width: 150,
        render: (value) => getDisplayText(value),
      },
      {
        key: 'token',
        title: t('page.modelReasoning.details.result.table.token'),
        dataIndex: 'token',
        width: 160,
        render: (value) => getDisplayText(value),
      },
      {
        key: 'delay',
        title: t('page.modelReasoning.details.result.table.delay'),
        dataIndex: 'delay',
        width: 180,
        render: (value) => getDisplayText(value),
      },
    ],
    [t]
  )

  /**
   * 下载结果数据导出文件。
   */
  function handleDownloadResultData() {
    if (!taskId || !spaceId) {
      return
    }
    void (async () => {
      try {
        const { data } = await getTaskResultExportData(
          {
            taskId,
            spaceId,
          },
          {
            responseType: 'blob',
          }
        )

        if (!data) {
          return
        }

        downloadBlob(
          data as Blob,
          `${getDisplayText(taskDetail?.taskName)}-${t('page.modelReasoning.details.result.fileNameSuffix')}.xlsx`
        )
        message({
          variant: 'success',
          description: t(
            'page.modelReasoning.details.messages.resultDownloadSuccess'
          ),
        })
      } catch {
        return
      }
    })()
  }

  function handleTabChange(value: string) {
    const nextTab = value as ModelReasoningDetailTabValue

    if (
      nextTab === ModelReasoningDetailTabEnum.ExecuteLogs &&
      !canViewExecuteLogs
    ) {
      return
    }

    setActiveTab(nextTab)

    if (nextTab === ModelReasoningDetailTabEnum.ResultData) {
      updatePagination({
        current: 1,
      })
    }
  }

  const taskModeTagItems = useMemo(() => {
    return buildTaskModeTagItems(
      taskDetail?.taskMode !== undefined && taskDetail?.taskMode !== null
        ? String(taskDetail.taskMode)
        : ''
    )
  }, [taskDetail?.taskMode])

  const taskFileItems = useMemo(() => {
    return buildTaskFileItems(taskDetail)
  }, [taskDetail])

  /**
   * 生成执行日志下载请求。
   */
  const downloadTaskLogRequest = async () => {
    if (!canViewExecuteLogs || !taskId) return
    const { data } = await getTaskLogDownloadData(
      {
        taskId,
      },
      {
        responseType: 'blob',
      }
    )
    if (!(data instanceof Blob)) return
    return data
  }

  /**
   * 下载任务关联的数据文件。
   */
  const handleDownloadTaskFile = async (fileId: string, fileName: string) => {
    if (!taskId || !fileId) {
      return
    }
    try {
      const { data } = await modelInferenceTaskFiledownloadByTaskIdGet(
        taskId,
        {
          fileId,
        },
        {
          responseType: 'blob',
        }
      )
      if (!((data as any) instanceof Blob)) {
        return
      }
      downloadBlob(data as any as Blob, fileName || 'data-file')
      message({
        variant: 'success',
        description: t(
          'page.modelReasoning.details.messages.dataFileDownloadSuccess'
        ),
      })
    } catch {
      message({
        variant: 'error',
        description: t(
          'page.modelReasoning.details.messages.dataFileDownloadFailed'
        ),
      })
    }
  }

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }

  return (
    <TableLayout
      title={
        <SubBack
          finalBackPath='/space/model-reasoning'
          title={t('page.modelReasoning.details.pageTitle')}
        ></SubBack>
      }
    >
      <div className='bg-layout relative h-full overflow-y-auto'>
        <Loading loading={taskDetailLoading}></Loading>

        <div className='mx-auto flex w-full max-w-[1220px] flex-col gap-6 p-6'>
          <section className='border-border border-b pb-5'>
            <div className='text-text-primary text-[18px] leading-[1.2] font-medium'>
              {getDisplayText(taskDetail?.taskName)}
            </div>
            <p className='text-text-regular mt-2 text-[14px]'>
              {getDisplayText(taskDetail?.taskDescription)}
            </p>
            <p className='text-text-regular mt-1 text-[14px]'>
              {t('common.createTimeBy')}：
              {getDisplayText(taskDetail?.createTime)}
            </p>
          </section>

          <section className='bg-background border-border rounded-[8px] border p-4'>
            <Tabs value={activeTab} onValueChange={handleTabChange}>
              <TabsList className='bg-layout border-border h-auto gap-1 rounded-[8px] border p-1'>
                {MODEL_REASONING_DETAIL_TAB_OPTIONS.map((tabItem) => {
                  return (
                    <TabsTrigger
                      key={tabItem.value}
                      value={tabItem.value}
                      disabled={
                        (tabItem.value ===
                          ModelReasoningDetailTabEnum.ExecuteLogs ||
                          tabItem.value ===
                            ModelReasoningDetailTabEnum.ResultData) &&
                        !canViewExecuteLogs
                      }
                      className='text-text-regular data-[state=active]:text-text-primary hover:text-text-primary data-[state=active]:border-border data-[state=active]:bg-background rounded-[6px] border border-transparent bg-transparent px-3 py-1.5 text-[14px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 data-[state=active]:shadow-none'
                    >
                      {t(tabItem.label)}
                    </TabsTrigger>
                  )
                })}
              </TabsList>
            </Tabs>

            {activeTab === ModelReasoningDetailTabEnum.Detail && (
              <div className='space-y-5 pt-5'>
                <div className='grid grid-cols-1 gap-3 lg:grid-cols-3'>
                  <div className='bg-layout flex items-center justify-between rounded-[6px] px-4 py-3'>
                    <div>
                      <p className='text-text-primary text-[14px] font-medium'>
                        {t('page.modelReasoning.details.summary.taskStatus')}
                      </p>
                      <div className='mt-2'>
                        <StatusCircle type={taskStatusTagType}>
                          {taskStatusLabel}
                        </StatusCircle>
                      </div>
                    </div>
                    <div className='flex size-[28px] items-center justify-center rounded-[8px] bg-[linear-gradient(135deg,#ffd3a8_0%,#ffad73_100%)] text-white shadow-[0_2px_8px_rgba(255,149,77,0.45)]'>
                      <GaugeCircle size={16}></GaugeCircle>
                    </div>
                  </div>

                  <div className='bg-layout flex items-center justify-between rounded-[6px] px-4 py-3'>
                    <div>
                      <p className='text-text-primary text-[14px] font-medium'>
                        {t('page.modelReasoning.details.summary.taskProgress')}
                      </p>
                      <p className='mt-2 text-[20px] leading-none font-semibold'>
                        <span className='text-primary'>
                          {taskDetail?.successCount ?? 0}
                        </span>
                        <span className='text-text-hint'>
                          /{taskDetail?.requestTotalCount ?? 0}
                        </span>
                      </p>
                    </div>
                    <div className='flex size-[28px] items-center justify-center rounded-[8px] bg-[linear-gradient(135deg,#7db6ff_0%,#5a8dff_100%)] text-white shadow-[0_2px_8px_rgba(76,133,255,0.45)]'>
                      <Clock3 size={16}></Clock3>
                    </div>
                  </div>

                  <div className='bg-layout flex items-center justify-between rounded-[6px] px-4 py-3'>
                    <div>
                      <p className='text-text-primary text-[14px] font-medium'>
                        {t('page.modelReasoning.details.summary.taskMode')}
                      </p>
                      <div className='mt-2 flex items-center gap-2'>
                        {taskModeTagItems.map((tagItem) => {
                          return (
                            <span
                              key={tagItem.label}
                              className={
                                tagItem.tone === 'blue'
                                  ? 'border-primary/30 bg-primary/10 text-primary rounded-[4px] border px-2 py-0.5 text-[12px]'
                                  : 'rounded-[4px] border border-[#ffd8b2] bg-[#fff2e8] px-2 py-0.5 text-[12px] text-[#ff7d00]'
                              }
                            >
                              {tagItem.label}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                    <div className='flex size-[28px] items-center justify-center rounded-[8px] bg-[linear-gradient(135deg,#97e9ad_0%,#4ed17a_100%)] text-white shadow-[0_2px_8px_rgba(66,204,116,0.45)]'>
                      <ReceiptText size={16}></ReceiptText>
                    </div>
                  </div>
                </div>

                <div>
                  <p className='text-text-primary mb-3 text-[16px] font-semibold'>
                    {t('page.modelReasoning.details.summary.dataFiles')}
                  </p>
                  <div className='flex flex-wrap gap-3'>
                    {taskFileItems.map((fileItem) => {
                      return (
                        <div
                          key={fileItem.id}
                          className='bg-layout border-border flex min-w-[280px] items-center justify-between gap-3 rounded-[4px] border px-3 py-2'
                        >
                          <div className='flex min-w-0 items-center gap-2'>
                            <FileText
                              size={16}
                              className='text-text-hint shrink-0'
                            ></FileText>
                            <span className='text-text-primary truncate text-[14px]'>
                              {fileItem.fileName}
                            </span>
                          </div>
                          <Button
                            variant='ghost'
                            size='icon'
                            className='text-primary h-6 w-6'
                            onClick={() => {
                              void handleDownloadTaskFile(
                                fileItem.fileId,
                                fileItem.fileName
                              )
                            }}
                          >
                            <Download size={14}></Download>
                          </Button>
                        </div>
                      )
                    })}

                    {taskFileItems.length === 0 && (
                      <div className='bg-layout text-text-hint border-border w-full rounded-[6px] border border-dashed py-6 text-center text-[13px]'>
                        {t('page.modelReasoning.details.summary.noDataFiles')}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === ModelReasoningDetailTabEnum.ExecuteLogs && (
              <TaskLogViewer
                content={canViewExecuteLogs ? taskLogData?.content : ''}
                loading={taskLogLoading}
                downloadRequest={downloadTaskLogRequest}
                downloadDisabled={
                  !canViewExecuteLogs ||
                  !taskId ||
                  taskLogDownloadLoading ||
                  !taskLogData?.content
                }
                showDownloadButton={canViewExecuteLogs}
                emptyTitle={t('page.modelReasoning.details.logs.emptyTitle')}
                downloadText={t(
                  'page.modelReasoning.details.logs.downloadText'
                )}
                downloadSuccessText={t(
                  'page.modelReasoning.details.logs.downloadSuccessText'
                )}
                className='pt-5'
                preClassName='min-h-[260px] text-[14px] leading-[22px] break-all whitespace-pre-wrap'
              ></TaskLogViewer>
            )}

            {activeTab === ModelReasoningDetailTabEnum.ResultData && (
              <div className='mt-5'>
                <div className='bg-layout mb-3 flex items-center justify-between rounded-[6px] px-4 py-3'>
                  <div className='flex min-w-0 flex-1 items-center overflow-hidden'>
                    <div className='flex min-w-0 items-center gap-2 pr-4'>
                      <span className='text-text-primary text-[14px]'>
                        {t(
                          'page.modelReasoning.details.result.summary.success'
                        )}
                      </span>
                      <span className='text-text-primary text-[14px]'>
                        {getDisplayText(taskDetail?.successCount)}
                      </span>
                    </div>
                    <div className='bg-border h-5 w-px'></div>
                    <div className='flex min-w-0 items-center gap-2 px-4'>
                      <span className='text-text-primary text-[14px]'>
                        {t('page.modelReasoning.details.result.summary.fail')}
                      </span>
                      <span className='text-text-primary text-[14px]'>
                        {getDisplayText(taskDetail?.failCount)}
                      </span>
                    </div>
                    <div className='bg-border h-5 w-px'></div>
                    <div className='flex min-w-0 items-center gap-2 px-4'>
                      <span className='text-text-primary text-[14px]'>
                        {t(
                          'page.modelReasoning.details.result.summary.tokenTotal'
                        )}
                      </span>
                      <span className='text-text-primary text-[14px]'>
                        {getDisplayText(taskDetail?.tokenTotal)}
                      </span>
                    </div>
                  </div>
                  <Button
                    variant='outline'
                    className='text-text-primary border-border h-[32px] px-4 text-[14px] font-medium'
                    disabled={taskResultExportLoading}
                    onClick={handleDownloadResultData}
                  >
                    <Download size={14}></Download>
                    {t('page.modelReasoning.details.result.download')}
                  </Button>
                </div>
                <Table
                  loading={taskResultLoading}
                  columns={resultColumns}
                  data={taskResultData?.content || []}
                  rowSelection={null}
                  rowKey='id'
                  pagination={{
                    current: pagination.current,
                    pageSize: pagination.size,
                    total: taskResultData?.page?.total || 0,
                    onChange: (page, pageSize) => {
                      updatePagination({
                        current: page,
                        size: pageSize,
                      })
                    },
                  }}
                  emptyText={
                    <EmptyComp
                      title={t(
                        'page.modelReasoning.details.result.table.empty'
                      )}
                    ></EmptyComp>
                  }
                ></Table>
              </div>
            )}
          </section>
        </div>
      </div>
    </TableLayout>
  )
}

export default ModelReasoningDetailsPage
