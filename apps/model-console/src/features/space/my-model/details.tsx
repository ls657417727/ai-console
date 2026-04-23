import { type ReactNode, useEffect, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  modelPublishCancelPost,
  modelPublishSubmitPost,
  modelSquareDetailGet,
  modelUploadTaskFileDeletePost,
  modelUploadTaskValidGet,
  type ModelFileDetailVO,
  type SquareModelDetailVO,
} from '@/servers'
import { Button, Tabs, TabsList, TabsTrigger } from '@gce/ui'
import Tag from '@gce/ui/custom/tag'
import {
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn, formatDate } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useDict } from '@/hooks/use-dict'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SubBack from '@/components/sub-back'
import { TableLayout } from '@/components/table/table-layout'
import {
  modelStatusTagMap,
  publishedStatusList,
  publishingStatusList,
  unpublishedStatusList,
  uploadAcceptList,
} from './components/constants'
import TitlePng from '@/assets/imgs/my-model/model-details-title.png'
import ModelTypePng from '@/assets/imgs/my-model/model-details-type.png'
import ModelTimePng from '@/assets/imgs/my-model/model-details-time.png'
import ValidateSuccess from '@/assets/imgs/my-model/validate-success.png'
import ValidateSuccess1 from '@/assets/imgs/my-model/validate-success1.png'
import ValidateError from '@/assets/imgs/my-model/validate-error.png'
import ValidateError1 from '@/assets/imgs/my-model/validate-error1.png'
// import StoragePathPng from '@/assets/imgs/my-model/storage-path.png'
import ValidatingPng from '@/assets/imgs/my-model/validaing.png'
import NoValidatingPng from '@/assets/imgs/my-model/no-validate.png'

import EmptyComp from '@/components/common/empty-comp'
import UploadModel from '@/components/upload/upload-model'
import { uploadModelTaskFiles } from './upload-trusteeship'
import Loading from '@/components/common/loading'
import { FileCard } from './components/file-card'
import { ViewLayout } from '@/components/layout/view-layout'
type DetailTabValue = 'detail' | 'fileManage'


type SummaryCardProps = {
  label: string
  value: string
  icon: ReactNode
  iconClassName?: string
}

type DetailInfoCardProps = {
  label: string
  value: string
  className?: string
}


export default function MyModelDetailsPage() {
  const { modelId } = useSearch({
    from: '/_authenticated/space/my-model/details',
  })
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const { dataMap: modelTypeDataMap } = useDict('model_type')
  const { dataMap: modelStatusDataMap } = useDict('model_status')
  const { dataMap: validStatusDataMap } = useDict('model_file_valid_status')
  const { dataMap: modelFileFormatDataMap } = useDict(
    'model_upload_task_format'
  )
  const { dataMap: modelSourceTypeDataMap } = useDict('model_source_type')
  const { dataMap: trainingTypeDataMap } = useDict(
    'fine_tuning_task_training_type'
  )
  const { dataMap: trainingMethodSftDataMap } = useDict(
    'fine_tuning_task_training_method_sft'
  )
  const { dataMap: trainingMethodRlDataMap } = useDict(
    'fine_tuning_task_training_method_rl'
  )
  const { dataMap: trainingMethodPostPretrainDataMap } = useDict(
    'fine_tuning_task_training_method_postpretrain'
  )
  const { dataMap: trainingWaySftDataMap } = useDict(
    'fine_tuning_task_training_way_sft'
  )
  const { dataMap: trainingWayRlDataMap } = useDict(
    'fine_tuning_task_training_way_rl'
  )
  const spaceId = activeSpace?.id ?? ''
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<DetailTabValue>('detail')
  const [statusExpanded, setStatusExpanded] = useState(true)
  const [detail, setDetail] = useState<SquareModelDetailVO>()
  const statusValue = Number(detail?.status)
  const validStatusValue = detail?.validStatus;
  const [uploadFileList, setUploadFileList] = useState<any[]>([])
  const fileList =
    detail?.modelFileDetail || detail?.modelFileDetail || []
  const isValidPassed = Number(validStatusValue) === 2
  const isValidFaild = Number(validStatusValue) === 4
  console.log('modelTypeDataMap', modelTypeDataMap)
  const topSummaryCards = [
    {
      label: t('page.myModel.fields.modelType'),
      value: modelTypeDataMap?.[detail?.type || '']?.label || '',
      // icon: <Layers3 className='size-5 text-warning' />,
      icon: <img width={'40px'} src={ModelTypePng}></img>,
      iconClassName: 'bg-[#fff4e8]',
    },
    {
      label: t('page.myModel.fields.uploadTime'),
      value: detail?.createTime,
      // icon: <Clock3 className='size-5 text-[#5b8ff9]' />,
      icon: <img width={'40px'} src={ModelTimePng}></img>,
      iconClassName: 'bg-[#edf4ff]',
    },
    {
      label: t('page.myModel.fields.updateTime'),
      value: detail?.updateTime,
      // icon: <Clock3 className='size-5 text-[#5b8ff9]' />,
      icon: <img width={'40px'} src={ModelTimePng}></img>,
      iconClassName: 'bg-[#edf4ff]',
    },
  ]

  const tabList = [
    { value: 'detail', label: t('common.detail') },
    { value: 'fileManage', label: t('page.myModel.tabs.fileManage') },
  ]
  const detailInfoList = [
    {
      label: t('page.myModel.fields.baseModel'),
      value: detail?.baseModelName || '-',
    },
    {
      label: t('page.myModel.fields.fileFormat'),
      value: modelFileFormatDataMap?.[detail?.format || '']?.label || '-',
    },
    // {
    //   label: t('page.myModel.fields.source'),
    //   value: modelSourceTypeDataMap?.[detail?.sourceType || '']?.label || '',
    // },
    // {
    //   label: t('page.myModel.fields.trainingWay'),
    //   value: trainingWaySftDataMap?.[detail?.trainingWay || '']?.label ||
    //   trainingWayRlDataMap?.[detail?.trainingWay || '']?.label || '',
    // },
    // {
    //   label: t('page.myModel.fields.trainingType'),
    //   value: trainingTypeDataMap?.[detail?.trainingType || '']?.label || '',
    // },
    {
      label: t('page.myModel.fields.modelDescription'),
      value: detail?.description || '-',
      className: 'md:col-span-3 xl:col-span-3',
    },
  ].filter((item) => item.value !== '-')
  const validationSuccessList = [
    {
      title: t('page.myModel.details.validation.items.fileIntegrity.title'),
      description: t(
        'page.myModel.details.validation.items.fileIntegrity.description'
      ),
    },
    {
      title: t('page.myModel.details.validation.items.modelFormat.title'),
      description: t(
        'page.myModel.details.validation.items.modelFormat.description'
      ),
    },
  ]
  useEffect(() => {
    if (!modelId) return

    getDetail()
  }, [modelId])

  async function getDetail() {
    if (!modelId) return
    setLoading(true)
    const { error, data } = await modelSquareDetailGet({ modelId })
    setLoading(false)
    if (!error) {
      setDetail(data)
    }
  }
  const back = () => {
    if (window.history.state && window.history.state.idx > 0) {
      history.back()
      return
    }
    navigate({
      to: '/space/my-model',
    })
  }
  async function handlePublish() {
    if (!detail?.id) return
    // if (!isValidPassed) {
    //   return message({
    //     description: t('page.myModel.actions.validateNoPass'),
    //     variant: 'error',
    //   })
    // }
    const passed = await validateFile() //校验
    if (!passed || !isValidPassed) return
    confirm({
      title: t('common.tip'),
      desc: t('page.myModel.actions.publishConfirm'),
      async onOk() {
        const { error } = await modelPublishSubmitPost({
          id: detail.id as string,
        })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          // void getDetail()
          setDetail((prev) => {
            return {
              ...prev,
              status: 2
            }
          })
          // back()
        }
      },
    })
  }

  async function handleCancelPublish() {
    if (!detail?.id) return
    confirm({
      title: t('common.tip'),
      desc: t('page.myModel.actions.cancelPublishConfirm'),
      async onOk() {
        const { error } = await modelPublishCancelPost({
          id: detail.id as string,
        })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          // void getDetail()
          setDetail((prev) => {
            return {
              ...prev,
              status: 1
            }
          })
        }
      },
    })
  }
  const validateFile = async () => {
    const { error, data } = await modelUploadTaskValidGet({ modelId }, {
      hideToast: false,
    })
    const { error: formError, data: formData } = await modelSquareDetailGet({ modelId })
    setStatusExpanded(true)
    const validateTime = formData?.validTime || formatDate(new Date())
    if (!error) {
      if (!data) {
        message({
          description: t('page.myModel.fields.validatePasss'),
          variant: 'success',
        })
        setDetail((prev) => {
          return {
            ...prev,
            validStatus: 2,
            validTime: validateTime
          }
        })
        return true
      } else {
        setDetail((prev) => {
          return {
            ...prev,
            validStatus: 4,
            validDetail: data as unknown as any[],
            validTime: validateTime
          }
        })

        return false
      }

    }

    setDetail((prev) => {
      return {
        ...prev,
        validStatus: 4,
        validDetail: [],
        validTime: '-'
      }
    })
    return false
  }
  const handleValidate = async () => {

    confirm({
      title: t('page.myModel.fields.confirmStartValidateTittle'),
      desc: t('page.myModel.fields.confirmStartValidateDesc'),
      async onOk() {
        validateFile()
      },
    })

  }
  const [uploading, setUploading] = useState(false);
  const handleUppload = async (files: File[]) => {
    if (validStatusValue === 3) {
      return message({
        description: t('page.myModel.actions.waitingValidateDone'),
        variant: 'error',
      })
    }
    setUploading(true)
    if (!detail?.sourceId) return
    const { error } = await uploadModelTaskFiles(detail?.sourceId, files)
    setUploading(false)
    if (!error) {
      message({
        variant: 'success',
        description: t('uploadFile.uploadFailed'),
      })
      getDetail();
    }
  }
  const handleRemoveFile = async (file: ModelFileDetailVO) => {

    confirm({
      title: t('common.tip'),
      desc: t('page.myModel.actions.DeleteFileConfirm'),
      async onOk() {
        const { error, data } = await modelUploadTaskFileDeletePost({
          ids: [file.fileId] as string[],
          modelId
        })
        if (!error) {
          message({
            title: t('common.deleteSuccess')
          })
          getDetail();
        }
      },
    })

  }
  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }

  return (
    <ViewLayout
      // loading={loading}
      header={
        <SubBack
          finalBackPath='/space/my-model'
          title={<div className='flex items-center gap-2'>
            <img src={TitlePng} width={'40px'}></img>
            <span className='text-[20px] font-[500]'>{detail?.name || '-'}</span>
          </div>}
          // onBack={() => {
          //   navigate({ to: '/space/my-model' })
          // }}
          extraRender={
            <>
              {unpublishedStatusList.includes(statusValue) && (
                <Button onClick={handlePublish}>
                  {t('page.myModel.actions.publishModel')}
                </Button>
              )}
              {(publishedStatusList.includes(statusValue) ||
                publishingStatusList.includes(statusValue)) && (
                  <Button variant='outline' onClick={handleCancelPublish}>
                    {t('page.myModel.actions.cancelPublish')}
                  </Button>
                )}
            </>
          }
        ></SubBack>
      }
    >
      <div className='flex-1 h-full overflow-auto flex-col flex gap-6'>
        <div className='mt-2 grid gap-4 xl:grid-cols-3'>
          {topSummaryCards.map((item) => (
            <SummaryCard
              key={item.label}
              label={item.label}
              value={item.value || ''}
              icon={item.icon}
              iconClassName={item.iconClassName}
            />
          ))}
        </div>
        <div className='bg-background flex p-4 flex-col gap-6 rounded-[8px] border shadow-[0_4px_14px_rgba(0,0,0,0.03)]'>
          <div className=''>
            <Tabs
              value={activeTab}
              onValueChange={(value) => setActiveTab(value as DetailTabValue)}
            >
              <TabsList className='gap-6 bg-transparent dark:bg-transparent p-0 h-8'>
                {tabList.map((item, index) => {
                  return (
                    <TabsTrigger
                      key={index}
                      value={item.value}
                      className={cn(
                        'h-8 text-text-regular transition-all border-b-transparent border-b-[2px] data-[state=active]:text-primary rounded-none bg-transparent! p-0 text-base data-[state=active]:shadow-none',
                        activeTab === item.value
                          ? ' border-primary '
                          : ''
                      )}
                    > {item.label}
                    </TabsTrigger>
                  )
                })}
              </TabsList>
            </Tabs>
          </div>

          <div className=''>
            {activeTab === 'detail' && (
              <div className='space-y-6'>
                <section className='space-y-4'>
                  <div className='text-text-primary text-base font-[500]'>
                    {t('page.myModel.sections.basicInfo')}
                  </div>
                  <div className='grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-3'>
                    {detailInfoList.map((item) => (
                      <DetailInfoCard
                        key={item.label}
                        label={item.label}
                        value={item.value}
                        className={item.className}
                      />
                    ))}
                  </div>
                </section>

                <section className='space-y-4'>
                  <div className='text-text-primary text-base font-[500]'>
                    {t('page.myModel.fields.status')}
                  </div>
                  <div className='flex items-center justify-between'>
                    <Tag type={modelStatusTagMap[statusValue]}>
                      {modelStatusDataMap[statusValue as number]?.label || '-'}
                    </Tag>
                    <button className='bg-[#F1F2F9] dark:bg-layout hover:text-primary px-4 py-[6px] font-[500] gap-4 rounded-[4px] h-8 flex items-center'
                      onClick={() => {
                        handleValidate()
                      }}>
                      {t('page.myModel.fields.validStatus')}
                    </button>
                  </div>
                  <div className='rounded-[6px] bg-layout p-4'>
                    <div className='flex items-center justify-between gap-4'>
                      <div className='flex min-w-0 items-center gap-3'>
                        <div
                          className={cn(
                            'mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full'
                          )}
                        >
                          {isValidPassed ? (
                            <img src={ValidateSuccess} className='w-10'></img>
                          ) : isValidFaild ? (
                            <img src={ValidateError} className='w-10'></img>
                          ) :
                            validStatusValue == 3 ? <img src={ValidatingPng} className='w-10'>
                            </img> :
                              <img src={NoValidatingPng} className='w-10'>
                              </img>}
                        </div>

                        <div className='min-w-0'>
                          <div className='text-base'>
                            {isValidPassed ? t('page.myModel.fields.validatePasss') : isValidFaild ? t('page.myModel.fields.validateError') :
                              validStatusDataMap[validStatusValue || '']?.label || validStatusDataMap[2]?.label
                            }
                          </div>
                          {[2, 3, 4].includes(validStatusValue as number) && <div className='text-text-regular text-[13px]'>
                            {`${t('page.myModel.fields.validTime')}: ${detail?.validTime || '-'}`}
                          </div>}

                        </div>
                      </div>
                      {(isValidPassed || isValidFaild) && <button
                        type='button'
                        className='text-text-regular hover:text-primary transition-colors'
                        onClick={() => {
                          setStatusExpanded((value) => !value)
                        }}
                      >
                        {statusExpanded ? (
                          <ChevronUp className='size-5' />
                        ) : (
                          <ChevronDown className='size-5' />
                        )}
                      </button>}

                    </div>

                    {statusExpanded && (
                      <div className='border-border/70 mt-5 border-t pt-5'>
                        {isValidPassed && <div className='flex flex-col gap-4'>
                          {/* 校验成功文本 */}
                          <ValidateItem type='success' title={t('page.myModel.fields.fileAllCheck')} description={t('page.myModel.fields.allFileCheckOk')} />
                          <ValidateItem type='success' title={t('page.myModel.fields.fileFormatValidate')} description={t('page.myModel.fields.fileFormatOk')} />
                        </div>}
                        {isValidFaild && <div className='flex flex-col gap-4'>
                          {/* 校验失败文本 */}
                          {/* <ValidateItem type='error' title='文件完整性检查' description='所有文件不完整' />
                          <ValidateItem type='error' title='模型格式验证' description='格式不正确' /> */}

                          {(detail?.validDetail || []).map((item: any, index) => {
                            return <ValidateItem key={index} type='error' title={item.title} description={item.message} />
                          })}
                        </div>}

                        {!!detail?.publishErrorDescription && (
                          <div className='mt-4 rounded-[8px] border border-[#ffd8d6] bg-[#fff3f2] p-4 text-sm text-[#d4382d]'>
                            <div className='font-[500]'>
                              {t('page.myModel.fields.publishErrorDescription')}
                            </div>
                            <div className='mt-2 leading-6'>
                              {detail.publishErrorDescription}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'fileManage' && (
              <div className='space-y-5'>
                {/* 文件路径屏蔽 */}
                {/* <div className='text-text-primary text-base font-[500]'>
                  文件存储路径
                </div>
                <div className='flex flex-wrap items-center gap-2'>

                  <div>
                    <img src={StoragePathPng} className='size-8'></img>
                  </div>
                  <div className='font-[500] flex-1 truncate'>

                  </div>
                  {detail?.sourceId && (
                    <button
                      type='button'
                      className='text-primary hover:text-primary/80 inline-flex items-center gap-1 text-sm'
                      onClick={handleCopySourceId}
                    >
                      <SvgIcon name='copy' className='size-6'></SvgIcon>
                    </button>
                  )}
                </div> */}
                <div className='relative'>
                  <UploadModel

                    filekey='file'
                    fileList={uploadFileList}
                    hideFileList
                    multiple
                    limitSize={1024 * 10}
                    accept={uploadAcceptList}
                    className='w-full'
                    fileNameClassName='text-text-primary'
                    onSuccess={(_: string, __: any, files: any[]) => {
                      // setUploadFileList(Array.isArray(files) ? [...files] : [])
                      handleUppload(files)
                    }}
                  >
                  </UploadModel>
                  {<Loading loading={uploading}></Loading>}
                </div>
                {!fileList.length && (
                  <EmptyComp></EmptyComp>
                )}

                {!!fileList.length && (
                  <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3 max-h-[400px] overflow-y-auto'>
                    {fileList.map((file) => (
                      <FileCard
                        key={file.fileId || file.filename}
                        file={file}
                        validTimeText={file.uploadTime || ''}
                        t={t}
                        onRemove={() => {
                          handleRemoveFile(file)
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </ViewLayout>
  )
}

function SummaryCard({ label, value, icon, iconClassName }: SummaryCardProps) {
  return (
    <div className='bg-background flex items-center gap-2 rounded-md p-4 shadow-[0_2px_12px_rgba(0,0,0,0.06)]'>
      <div
        className={cn(
          'flex size-10 shrink-0 items-center rounded-md justify-center',
          iconClassName
        )}
      >
        {icon}
      </div>
      <div className='min-w-0 flex-1 overflow-hidden'>
        <div className='truncate'>{label}</div>
        <div className='text-text-primary mt-1 text-base font-[500] truncate'>
          {value}
        </div>
      </div>
    </div>
  )
}

function DetailInfoCard({ label, value, className }: DetailInfoCardProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-x-2',
        className
      )}
    >
      <div className='text-text-regular text-sm'>{label}:</div>
      <div className='flex-1 font-[400] truncate'>
        {value}
      </div>
    </div>
  )
}
const ValidateItem = ({ title = '', description = '', type = 'success' }: { title?: string, description?: string, type: 'success' | 'error' }) => {
  return <div className='flex items-center w-full'>
    <div className='flex-1 overflow-hidden'>
      <div className='font-[400]'>{title}</div>
      <div className='text-text-regular'>{description}</div>
    </div>
    <div>
      <img className='w-8' src={type === 'error' ? ValidateError1 : ValidateSuccess1}></img>
    </div>
  </div>
}
