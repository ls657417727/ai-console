import { useEffect, useState } from 'react'
import z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  modelPageGeneralGet,
  modelUploadTaskAddPost,
  modelUploadTaskDetailGet,
  modelUploadTaskUpdatePost,
} from '@/servers'
import { requestInstance } from '@/servers/request/request'
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
  FormRequiredLabel,
  Input,
  Spinner,
  Textarea,
} from '@gce/ui'
import { SpinnerGapIcon } from '@phosphor-icons/react'
import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import UploadBgLeft from '@/assets/imgs/my-model/left.png'
import UploadBRight from '@/assets/imgs/my-model/right.png'
import UploadStepPng from '@/assets/imgs/my-model/upload-step.png'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import { useDict } from '@/hooks/use-dict'
import { useToast } from '@/hooks/use-toast'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SelectComp from '@/components/select/select'
import SubBack from '@/components/sub-back'
import { TableLayout } from '@/components/table/table-layout'
import UploadModel from '@/components/upload/upload-model'
import type { ModelBaseOption } from './components/types'
import UploadToolGuideDrawer from './components/upload-tool-guide-drawer'
import { uploadAcceptList } from './components/constants'
import { ViewLayout } from '@/components/layout/view-layout'
import FixedActionBar from '@/components/common/fixed-action-bar'

type FormValues = {
  modelName: string
  modelDescription: string
  modelVendor: string
  modelCategory: string
  baseModel: string
  fileFormat: string
}

export const uploadModelTaskFiles = (id: string, files: File[]) => {
  const formData = new FormData()
  files.forEach((file) => {
    formData.append('files', file)
  })
  formData.append('id', id)

  return requestInstance({
    url: '/atai-agent-training/api/model-upload-task/file/upload',
    method: 'POST',
    headers: { 'Content-Type': 'multipart/form-data' },
    data: formData,
  })
}

export default function UploadTrusteeshipPage() {
  const { taskId } = useSearch({
    from: '/_authenticated/space/my-model/upload-trusteeship',
  })
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const { message } = useToast()
  const spaceId = activeSpace?.id ?? ''
  const baseModelPageSize = 30
  const isEdit = !!taskId
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [fileList, setFileList] = useState<File[]>([])
  const [uploadToolGuideDrawerOpen, setUploadToolGuideDrawerOpen] =
    useState(false)
  const [baseModelOptions, setBaseModelOptions] = useState<ModelBaseOption[]>(
    []
  )
  const { data: modelFileFormatList } = useDict('model_upload_task_format')
  const { data: modelCompanyList } = useDict('model_company')
  const { data: modelType } = useDict('model_type')
  const modelVendorOptions = modelCompanyList
  const modelCategoryOptions = modelType
  const fileFormatOptions = modelFileFormatList

  const formSchema = z.object({
    modelName: z
      .string()
      .min(1, t('page.myModel.uploadTrusteeship.validation.modelNameRequired'))
      .max(
        50,
        t('page.myModel.uploadTrusteeship.validation.modelNameMaxLength')
      )
      .regex(
        /^(?![_\-\s])[\u4E00-\u9FFFa-zA-Z0-9_.\-\s]+$/,
        t('page.myModel.uploadTrusteeship.validation.modelNameInvalid')
      ),
    modelDescription: z
      .string()
      .min(
        1,
        t('page.myModel.uploadTrusteeship.validation.modelDescriptionRequired')
      )
      .max(
        100,
        t('page.myModel.uploadTrusteeship.validation.modelDescriptionMaxLength')
      ),
    modelVendor: z
      .string()
      .min(
        1,
        t('page.myModel.uploadTrusteeship.validation.modelVendorRequired')
      ),
    modelCategory: z
      .string()
      .min(
        1,
        t('page.myModel.uploadTrusteeship.validation.modelCategoryRequired')
      ),
    baseModel: z
      .string()
      .min(1, t('page.myModel.uploadTrusteeship.validation.baseModelRequired')),
    fileFormat: z
      .string()
      .min(
        1,
        t('page.myModel.uploadTrusteeship.validation.fileFormatRequired')
      ),
  })

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      modelName: '',
      modelDescription: '',
      modelVendor: '',
      modelCategory: '',
      baseModel: '',
      fileFormat: '',
    },
  })

  const [modelName, modelDescription, fileFormat] = form.watch([
    'modelName',
    'modelDescription',
    'fileFormat',
  ])

  const selectedFormatLabel =
    fileFormatOptions.find((item) => item.value === fileFormat)?.label || '-'

  const [nextTaskId, setNextTaskId] = useState('')
  useEffect(() => {
    getBaseModelOptions()
  }, [spaceId])

  useEffect(() => {
    if (!taskId) return
    getTaskDetail()
  }, [taskId])

  const getBaseModelOptions = async (keyword = '') => {
    const { error, data } = await modelPageGeneralGet({
      spaceId,
      name: keyword || undefined,
      current: 1,
      size: baseModelPageSize,
      status: '2', //已发布
    })

    if (!error) {
      setBaseModelOptions(
        (data?.content || []).map((item) => ({
          label: item.name || '',
          value: item.id || '',
        }))
      )
    }
  }

  const getTaskDetail = async () => {
    const { error, data } = await modelUploadTaskDetailGet({
      taskId: taskId as string,
    })

    if (!error && data) {
      form.reset({
        modelName: data.name || '',
        modelDescription: data.description || '',
        modelVendor: data.companyId || '',
        modelCategory:
          data.type !== undefined && data.type !== null ? String(data.type) : '',
        baseModel: data.baseModelId || '',
        fileFormat:
          data.format !== undefined && data.format !== null
            ? String(data.format)
            : '',
      })
    }
  }

  const handleNextStep = form.handleSubmit(async (values) => {
    const params = {
      name: values.modelName,
      spaceId,
      description: values.modelDescription,
      companyId: values.modelVendor,
      format: Number(values.fileFormat),
      type: Number(values.modelCategory),
      baseModelId: values.baseModel,
    }

    setLoading(true)
    const { error, data } = isEdit
      ? await modelUploadTaskUpdatePost({
        ...params,
        id: taskId as string,
      })
      : await modelUploadTaskAddPost(params)
    setLoading(false)

    if (error) return

    const nextTaskId: string = isEdit ? (taskId as string) : data?.result as string || ''
    message({
      variant: 'success',
      description: isEdit ? t('common.editSuccess') : t('common.createSuccess'),
    })
    setNextTaskId(nextTaskId)
    // if (!isEdit && nextTaskId) {
    //   navigate({
    //     to: '/space/my-model/upload-trusteeship',
    //     search: {
    //       taskId: nextTaskId,
    //     },
    //     replace: true,
    //   })
    // }

    setCurrentStep(2)
  })
  const back = () => {
    if (window.history.state && window.history.state.idx > 0) {
      history.back()
      return
    }
    navigate({
      to: '/space/my-model',
      search: {
        tabType: 'upload',
      },
      replace: true,
    })
  }
  const handleSubmit = async () => {
    if (submitLoading) return

    if (!fileList.length) {
      message({
        variant: 'warning',
        description: t(
          'page.myModel.uploadTrusteeship.validation.uploadFileRequired'
        ),
      })
      return
    }

    const currentTaskId = nextTaskId || (taskId as string) || ''
    if (!currentTaskId) return

    setSubmitLoading(true)
    const { error } = await uploadModelTaskFiles(currentTaskId, fileList)
    setSubmitLoading(false)

    if (error) return

    message({
      variant: 'success',
      description: t('page.myModel.uploadTrusteeship.submitSuccess'),
    })
    back()
  }
  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }
  //步骤render
  const stepBlock = () => {
    const list = [
      {
        title: t('page.myModel.uploadTrusteeship.steps.createTask'),
        desc: t('page.myModel.uploadTrusteeship.steps.createTaskDescription'),
      },
      {
        title: t('page.myModel.uploadTrusteeship.steps.uploadModelFile'),
        desc: t(
          'page.myModel.uploadTrusteeship.steps.uploadModelFileDescription'
        ),
      },
    ]
    const block = ({
      title,
      desc,
      step,
    }: {
      title: string
      desc: string
      step: number
    }) => {
      return (
        <>
          <div
            className={cn(
              'bg-background flex-1 overflow-hidden rounded-[4px] border text-left transition-all',
              currentStep === step
                ? 'border-primary shadow-[0_0_0_2px_rgba(37,99,235,0.08)]'
                : 'border-border'
            )}
            onClick={() => {
              // setCurrentStep(step)
            }}
          >
            <div className='flex items-center gap-0 p-1'>
              <div className='text-primary relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] text-[20px] font-[700]'>
                <span className='relative z-1'>{'0' + step}</span>
                <img
                  className='absolute top-0 left-0 z-0 size-16 object-cover'
                  src={UploadBgLeft}
                ></img>
              </div>
              <div className='relative flex h-16 min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden pr-6 pl-6'>
                <div className='relative z-1'>
                  <div
                    className={cn(
                      'text-base font-[500] dark:text-[#000]',
                      currentStep === 1 ? 'text-primary!' : 'text-text-primary'
                    )}
                  >
                    {title}
                  </div>
                  <div className='text-text-regular mt-2 text-[13px] dark:text-[#000]'>
                    {/* {desc} */}
                    <LineClampTooltip content={desc}>{desc}</LineClampTooltip>
                  </div>
                </div>
                <img
                  className='relative z-1 h-10 w-10 shrink-0 object-contain'
                  src={UploadStepPng}
                  alt=''
                />
                <img
                  className='absolute top-0 left-0 h-16 w-full object-cover'
                  src={UploadBRight}
                ></img>
              </div>
            </div>
          </div>

          {step !== list.length && (
            <div className='text-primary/70 hidden justify-center lg:flex'>
              <ChevronRight className='size-4'></ChevronRight>
            </div>
          )}
        </>
      )
    }
    return (
      <>
        {list.map((item, index) => {
          return block({
            ...item,
            step: index + 1,
          })
        })}
      </>
    )
  }
  return (
    <ViewLayout
      // loading={loading}
      // className=''
      scrollable={false}
      header={
        <SubBack
          className='mb-4'
          // showBottomBorder={false}
          onBack={back}
          title={
            isEdit
              ? ''
              : t('page.myModel.uploadTrusteeship.pageTitle')
          }
          description={t('page.myModel.uploadTrusteeship.pageDescription')}
        ></SubBack>
      }
    >
      <div className='mb-10 flex min-h-0 flex-1 flex-col gap-6 overflow-hidden'>
        <div className='flex flex-1 flex-col gap-6 overflow-auto'>
          <div className='flex items-center justify-between gap-2'>
            {stepBlock()}
          </div>

          <div className='max-w-[1600px] rounded-lg border px-8 py-6'>
            {currentStep === 1 && (
              <div className='mx-[150px]'>
                <Form {...form}>
                  <form
                    onSubmit={(event) => {
                      event.preventDefault()
                      handleNextStep()
                    }}
                  >
                    <FormField
                      control={form.control}
                      name='modelName'
                      render={({ field }) => (
                        <FormItem>
                          <FormRequiredLabel>
                            {t('page.myModel.fields.modelName')}
                          </FormRequiredLabel>
                          <FormControl>
                            <Input
                              maxLength={50}
                              placeholder={t(
                                'page.myModel.uploadTrusteeship.form.modelNamePlaceholder'
                              )}
                              {...field}
                              showCount
                            />
                          </FormControl>
                          <div className='text-text-regular flex items-center justify-between text-sm'>
                            <span>
                              {t(
                                'page.myModel.uploadTrusteeship.form.modelNameHelper'
                              )}
                            </span>
                          </div>
                          <FormMessage></FormMessage>
                        </FormItem>
                      )}
                    ></FormField>

                    <FormField
                      control={form.control}
                      name='modelDescription'
                      render={({ field }) => (
                        <FormItem>
                          <FormRequiredLabel>
                            {t('page.myModel.fields.modelDescription')}
                          </FormRequiredLabel>
                          <FormControl>
                            <Textarea
                              className='resize-none'
                              rows={4}
                              maxLength={100}
                              placeholder={t(
                                'page.myModel.uploadTrusteeship.form.modelDescriptionPlaceholder'
                              )}
                              {...field}
                              showCount
                            />
                          </FormControl>
                          <FormMessage></FormMessage>
                        </FormItem>
                      )}
                    ></FormField>

                    <div className='grid gap-6 gap-y-0 md:grid-cols-2'>
                      <FormField
                        control={form.control}
                        name='modelVendor'
                        render={({ field }) => (
                          <FormItem>
                            <FormRequiredLabel>
                              {t(
                                'page.myModel.uploadTrusteeship.form.modelVendorLabel'
                              )}
                            </FormRequiredLabel>
                            <FormControl>
                              <SelectComp
                                value={field.value}
                                placeholder={t('common.pleaseSelect')}
                                options={modelVendorOptions}
                                onValueChange={field.onChange}
                              ></SelectComp>
                            </FormControl>
                            <FormMessage></FormMessage>
                          </FormItem>
                        )}
                      ></FormField>

                      <FormField
                        control={form.control}
                        name='modelCategory'
                        render={({ field }) => (
                          <FormItem>
                            <FormRequiredLabel>
                              {t(
                                'page.myModel.uploadTrusteeship.form.modelCategoryLabel'
                              )}
                            </FormRequiredLabel>
                            <FormControl>
                              <SelectComp
                                value={field.value}
                                placeholder={t('common.pleaseSelect')}
                                options={modelCategoryOptions}
                                onValueChange={field.onChange}
                              ></SelectComp>
                            </FormControl>
                            <FormMessage></FormMessage>
                          </FormItem>
                        )}
                      ></FormField>

                      <FormField
                        control={form.control}
                        name='baseModel'
                        render={({ field }) => (
                          <FormItem>
                            <FormRequiredLabel>
                              {t('page.myModel.fields.baseModel')}
                            </FormRequiredLabel>
                            <FormControl>
                              <SelectComp
                                close
                                showSearch
                                value={field.value}
                                placeholder={
                                  t('common.pleaseSelect') +
                                  t('page.myModel.fields.baseModel')
                                }
                                options={baseModelOptions}
                                inputPlaceholder={t('common.pleaseInput')}
                                onInputChange={(e) => {
                                  getBaseModelOptions(e.target.value)
                                }}
                                onValueChange={field.onChange}
                              ></SelectComp>
                            </FormControl>
                            <FormMessage></FormMessage>
                          </FormItem>
                        )}
                      ></FormField>

                      <FormField
                        control={form.control}
                        name='fileFormat'
                        render={({ field }) => (
                          <FormItem>
                            <FormRequiredLabel>
                              {t('page.myModel.fields.fileFormat')}
                            </FormRequiredLabel>
                            <FormControl>
                              <SelectComp
                                value={field.value}
                                placeholder={t('common.pleaseSelect')}
                                options={fileFormatOptions}
                                onValueChange={field.onChange}
                              ></SelectComp>
                            </FormControl>
                            <div className='text-text-regular text-sm'>
                              {t(
                                'page.myModel.uploadTrusteeship.form.fileFormatHelper'
                              )}
                            </div>
                            <FormMessage></FormMessage>
                          </FormItem>
                        )}
                      ></FormField>
                    </div>
                  </form>
                </Form>
              </div>
            )}

            {currentStep === 2 && (
              <div className=''>
                <div className=''>
                  <div className='flex flex-wrap items-center gap-3'>
                    <div className='text-[18px] font-[600]'>
                      {t('page.myModel.uploadTrusteeship.upload.requirementsTitle', {
                        format: selectedFormatLabel,
                      }
                      )}
                    </div>
                    <button
                      type='button'
                      className='text-primary text-sm font-[500]'
                      onClick={() => { setUploadToolGuideDrawerOpen(true) }}
                    >
                      {t('page.myModel.uploadTrusteeship.upload.toolGuide')}
                    </button>
                  </div>
                  <div className='mt-6 grid gap-4 text-sm md:grid-cols-2'>
                    <div className='space-y-4'>
                      <div>
                        <span className='text-text-regular'>
                          {t(
                            'page.myModel.uploadTrusteeship.upload.configFile'
                          )}
                          :
                        </span>
                        <span className='ml-3 text-[#5252FF]'>
                          config.json
                        </span>
                      </div>
                      <div>
                        <span className='text-text-regular'>
                          {t(
                            'page.myModel.uploadTrusteeship.upload.tokenizerFile'
                          )}
                          :
                        </span>
                        <span className='ml-3 text-[#5252FF]'>
                          tokenizer.json 或 tokenizer_config.json 或
                          tokenizer.model
                        </span>
                      </div>
                    </div>

                    <div className='space-y-4'>
                      <div>
                        <span className='text-text-regular'>
                          {t(
                            'page.myModel.uploadTrusteeship.upload.weightFile'
                          )}
                          :
                        </span>
                        <span className='ml-3 text-[#5252FF]'>
                          .safetensors
                        </span>
                      </div>
                      <div>
                        <span className='text-text-regular'>
                          {t(
                            'page.myModel.uploadTrusteeship.upload.indexFile'
                          )}
                          :
                        </span>
                        <span className='ml-3 text-[#5252FF]'>
                          *.index.json
                        </span>
                      </div>
                    </div>

                    <div className='text-text-regular md:col-span-2'>
                      {t('page.myModel.uploadTrusteeship.upload.uploadTips')}

                    </div>
                    <div>
                      <span className='text-text-regular'>示例：</span><span className='ml-1 text-[#5252FF]'>tokenizer.json 勿命名为 tokenizer（1）.json/ tokenizer .json（包含空格）</span>
                    </div>
                  </div>

                </div>

                <div className='bg-background mx-[150px] rounded-lg p-8'>
                  <div className='mb-4 text-sm font-[500]'>
                    <span className='text-destructive mr-1'>*</span>
                    {t('page.myModel.uploadTrusteeship.upload.modelUpload')}
                  </div>

                  <UploadModel
                    filekey='file'
                    fileList={fileList}
                    multiple
                    limitSize={1024 * 10}
                    accept={uploadAcceptList}
                    className=''
                    fileNameClassName='text-text-primary'
                    onSuccess={(_: string, __: any, files: any[]) => {
                      setFileList(Array.isArray(files) ? [...files] : [])
                    }}

                  ></UploadModel>

                  {/* <div className='text-text-regular mt-3 text-center text-sm'>
                    {t('page.myModel.uploadTrusteeship.upload.fileSizeLimit')}
                    <button
                      type='button'
                      className='text-primary ml-2 font-[500]'
                    >
                      {t(
                        'page.myModel.uploadTrusteeship.upload.downloadTemplate'
                      )}
                    </button>
                  </div> */}
                </div>
              </div>
            )}
          </div>
        </div>

        <FixedActionBar>
          <Button
            variant='outline'
            onClick={() => {
              // if (currentStep === 2) {
              //   setCurrentStep(1)
              //   return
              // }

              back()
            }}
          >
            {t('common.cancel')}
          </Button>

          {currentStep === 1 && (
            <Button onClick={handleNextStep}>{t('common.nextStep')}</Button>
          )}

          {currentStep === 2 && (
            <>
              <Button
                variant='outline'
                type='button'
                onClick={() => {
                  setUploadToolGuideDrawerOpen(true)
                }}
              >
                {t('page.myModel.uploadTrusteeship.upload.offlineUpload')}
              </Button>
              <Button disabled={submitLoading} onClick={handleSubmit}>
                {submitLoading && (
                  <Spinner />
                )}
                {t('common.submit')}
              </Button>
            </>
          )}
        </FixedActionBar>
      </div>

      <UploadToolGuideDrawer
        open={uploadToolGuideDrawerOpen}
        setOpen={setUploadToolGuideDrawerOpen}
      ></UploadToolGuideDrawer>
    </ViewLayout>
  )
}
