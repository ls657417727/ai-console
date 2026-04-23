import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  datasetFileUploadPost,
  modelInferenceTaskAddPost,
  modelInferenceTaskDataFileTemplateDownloadGet,
  modelInferenceTaskDetailGet,
  modelInferenceTaskUpdatePost,
  modelPageGeneralGet,
} from '@/servers'
import { Button, Input, Textarea, downloadBlob } from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import {
  FileSpreadsheet,
  RefreshCw,
  Upload as UploadIcon,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { Form, FormItem, type FormInstance } from '@/components/form'
import { ViewLayout } from '@/components/layout/view-layout'
import SubBack from '@/components/sub-back'
import { generateDatasetFilePathId } from '../dataset/use-dataset-file-upload'
import { TASK_MODE_OPTIONS } from './enums'

type FormValues = {
  taskName: string
  taskDescription?: string
  taskMode: string
  maxWaitDays?: string
  modelIds: string[]
  fileId: string
  fileName?: string
  startTask: boolean
}

type ModelOption = {
  label: string
  value: string
}

const defaultValues: FormValues = {
  taskName: '',
  taskDescription: '',
  taskMode: '1',
  maxWaitDays: '',
  modelIds: [],
  fileId: '',
  fileName: '',
  startTask: true,
}
const MAX_UPLOAD_FILE_SIZE = 500 * 1024 * 1024

/**
 * 归一化任务模式值，非错峰模式统一回落到在线推理。
 */
function normalizeTaskMode(taskMode: unknown): string {
  if (taskMode === 2 || taskMode === '2') return '2'
  return '1'
}

/**
 * 校验推理文件是否满足上传约束。
 */
function validateInferenceUploadFile(
  file: File,
  t: (key: string) => string
): {
  valid: boolean
  message: string
} {
  const fileName = file.name || ''
  if (!/\.jsonl$/i.test(fileName)) {
    return {
      valid: false,
      message: t('page.modelReasoning.create.messages.unsupportedFileType'),
    }
  }
  if (file.size > MAX_UPLOAD_FILE_SIZE) {
    return {
      valid: false,
      message: t('page.modelReasoning.create.messages.fileTooLarge'),
    }
  }
  return {
    valid: true,
    message: '',
  }
}

export default function CreateReasoningTask() {
  const navigate = useNavigate()
  const { taskId } = useSearch({
    from: '/_authenticated/space/model-reasoning/create',
  })
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  const { message } = useToast()
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [modelOptions, setModelOptions] = useState<ModelOption[]>([])
  const [uploading, setUploading] = useState(false)
  const fileId = useRef(generateDatasetFilePathId())
  const formRef = useRef<FormInstance>(null)
  const uploadInputRef = useRef<HTMLInputElement>(null)
  const [formModel, setFormModel] = useState<FormValues>(defaultValues)

  const isEdit = Boolean(taskId)

  const rules = {
    taskName: {
      required: true,
      message: t('page.modelReasoning.create.rules.taskName'),
    },
    taskMode: {
      required: true,
      message: t('page.modelReasoning.create.rules.taskMode'),
    },
    modelIds: {
      required: true,
      message: t('page.modelReasoning.create.rules.modelIds'),
    },
    fileId: {
      required: true,
      message: t('page.modelReasoning.create.rules.fileId'),
    },
    maxWaitDays: {
      validate: (
        _rule: unknown,
        value: string,
        callback: (error?: Error) => void
      ) => {
        if (formModel.taskMode !== '2') {
          callback()
          return
        }
        if (!value) {
          callback(
            new Error(t('page.modelReasoning.create.rules.maxWaitDaysRequired'))
          )
          return
        }
        const dayCount = Number(value)
        if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 30) {
          callback(
            new Error(t('page.modelReasoning.create.rules.maxWaitDaysRange'))
          )
          return
        }
        callback()
      },
      required: true,
    },
  }

  const loadModelOptions = useCallback(async () => {
    const { error, data } = await modelPageGeneralGet({
      spaceId,
      current: 1,
      size: 100,
      status: '2',
    })

    if (!error) {
      setModelOptions(
        (data?.content || [])
          .filter((item) => Boolean(item.id))
          .map((item) => ({
            label: item.name || String(item.id || ''),
            value: String(item.id || ''),
          }))
      )
    }
  }, [spaceId])

  const loadDetail = useCallback(async () => {
    if (!taskId) return

    setLoading(true)
    const { error, data } = await modelInferenceTaskDetailGet({
      taskId,
      spaceId,
    })
    setLoading(false)

    if (error || !data) return

    setFormModel({
      taskName: data.taskName || '',
      taskDescription: data.taskDescription || '',
      taskMode: normalizeTaskMode(data.taskMode),
      maxWaitDays: data.maxWaitDays ? String(data.maxWaitDays) : '',
      modelIds: data.modelIds || [],
      fileId: data.inputFile?.fileId || '',
      fileName: data.inputFile?.fileName || '',
      startTask: false,
    })
  }, [spaceId, taskId])

  /**
   * 下载推理数据模板文件。
   */
  const downloadTemplate = async () => {
    try {
      const { data, error } =
        await modelInferenceTaskDataFileTemplateDownloadGet({
          responseType: 'blob',
        })
      if (error || !data) {
        message({
          variant: 'error',
          description: t(
            'page.modelReasoning.create.messages.downloadTemplateFailed'
          ),
        })
        return
      }
      downloadBlob(data as Blob, 'model-reasoning-template.jsonl')
      message({
        variant: 'success',
        description: t(
          'page.modelReasoning.create.messages.downloadTemplateSuccess'
        ),
      })
    } catch {
      message({
        variant: 'error',
        description: t(
          'page.modelReasoning.create.messages.downloadTemplateFailed'
        ),
      })
    }
  }

  useEffect(() => {
    if (!spaceId) return
    void loadModelOptions()
  }, [spaceId, loadModelOptions])

  useEffect(() => {
    if (!spaceId || !taskId) return
    void loadDetail()
  }, [spaceId, taskId, loadDetail])

  const handleInputChange = (
    name: keyof FormValues,
    value: string | string[] | boolean
  ) => {
    setFormModel((prev) => ({ ...prev, [name]: value }))
  }

  const handleModelChange = (value: string) => {
    const currentIds = formModel.modelIds || []
    if (currentIds.includes(value)) {
      handleInputChange(
        'modelIds',
        currentIds.filter((id) => id !== value)
      )
    } else {
      handleInputChange('modelIds', [...currentIds, value])
    }
  }

  /**
   * 上传推理数据文件，并将接口返回的文件 id 写入表单。
   */
  const handleUploadChange = async (file: File | undefined) => {
    if (!file) return
    const validationResult = validateInferenceUploadFile(file, t)
    if (!validationResult.valid) {
      message({
        variant: 'error',
        description: validationResult.message,
      })
      return
    }

    setUploading(true)
    try {
      const { error, data } = await datasetFileUploadPost(
        { file },
        {
          filePathId: fileId.current,
        }
      )
      const uploadedFileId = data?.result || ''

      if (error || !uploadedFileId) return

      handleInputChange('fileId', uploadedFileId)
      handleInputChange(
        'fileName',
        file.name || t('page.modelReasoning.create.placeholder.fileName')
      )
      message({
        variant: 'success',
        description: t('page.modelReasoning.create.messages.uploadSuccess'),
      })
    } catch {
      message({
        variant: 'error',
        description: t('page.modelReasoning.create.messages.uploadFailed'),
      })
    } finally {
      setUploading(false)
    }
  }

  const openFilePicker = () => {
    if (uploading) return
    uploadInputRef.current?.click()
  }

  const clearUploadedFile = () => {
    handleInputChange('fileId', '')
    handleInputChange('fileName', '')
    if (uploadInputRef.current) {
      uploadInputRef.current.value = ''
    }
  }

  const getTaskModeCardClassName = (isActive: boolean) => {
    return `group flex  cursor-pointer items-center gap-3 rounded-[8px] border px-4 py-3 transition-all ${
      isActive
        ? 'border-primary bg-area'
        : 'border-border bg-background hover:border-primary/40'
    }`
  }

  const handleSubmit = () => {
    if (!spaceId) return

    formRef.current?.validate(async (valid: boolean) => {
      if (!valid) return

      const params = {
        taskName: formModel.taskName,
        taskDescription: formModel.taskDescription || undefined,
        taskMode: Number(formModel.taskMode),
        maxWaitDays:
          formModel.taskMode === '2'
            ? Number(formModel.maxWaitDays)
            : undefined,
        modelIds: formModel.modelIds.length > 0 ? formModel.modelIds : [],
        spaceId,
        dataFile: {
          fileId: formModel.fileId,
        },
      }

      setLoading(true)
      const { error } = isEdit
        ? await modelInferenceTaskUpdatePost({
            ...params,
            taskId: taskId!,
          })
        : await modelInferenceTaskAddPost(params)
      setLoading(false)

      if (error) return

      message({
        variant: 'success',
        description: isEdit
          ? t('common.editSuccess')
          : t('common.createSuccess'),
      })

      navigate({ to: '/space/model-reasoning' })
    })
  }

  if (!spaceId) {
    return <SelectSpacePlaceholder />
  }

  return (
    <ViewLayout>
      <div className='bg-layout sticky top-0 z-10 mb-4 w-full shrink-0 px-6 pt-6 pb-2'>
        <SubBack
          title={
            isEdit
              ? t('page.modelReasoning.create.pageTitle.edit')
              : t('page.modelReasoning.create.pageTitle.create')
          }
          onBack={() => navigate({ to: '/space/model-reasoning' })}
          showBottomBorder={false}
          className='pb-0'
          extraRender={
            <div className='flex items-center gap-[8px]'>
              <Button
                variant='outline'
                className='bg-background text-text-primary border-border h-[32px] px-[16px] text-[14px] font-medium'
                onClick={() => navigate({ to: '/space/model-reasoning' })}
              >
                {t('common.cancel')}
              </Button>
              <Button
                className='bg-primary text-primary-foreground hover:bg-primary/90 h-[32px] px-[16px] text-[14px] font-medium'
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? t('common.submitting') : t('common.submit')}
              </Button>
            </div>
          }
        ></SubBack>
      </div>

      <div className='flex w-full flex-col pb-6 font-["PingFang_SC:Regular",sans-serif]'>
        <div className='bg-background border-border w-full rounded-[8px] border px-[32px] py-[32px] shadow-sm'>
          <div className='mx-auto w-full max-w-[960px]'>
            <Form
              ref={formRef}
              formModel={formModel}
              setFormModel={setFormModel}
              rules={rules as any}
              labelPosition='top'
            >
              <section className='flex flex-col gap-0'>
                <SectionTitle className='mb-[16px]'>
                  {t('page.modelReasoning.create.sections.basicInfo')}
                </SectionTitle>

                <FormItem
                  label={t('page.modelReasoning.create.labels.taskName')}
                  prop='taskName'
                  className='mx-0'
                >
                  <div className='relative flex items-center'>
                    <Input
                      placeholder={t(
                        'page.modelReasoning.create.placeholder.taskName'
                      )}
                      maxLength={50}
                      className='pe-[40px] text-[14px]'
                      value={formModel.taskName}
                      onChange={(event) =>
                        handleInputChange('taskName', event.target.value)
                      }
                      showCount
                    ></Input>
                  </div>
                  <div className='text-text-hint mt-2 text-[12px]'>
                    {t('page.modelReasoning.create.hints.taskName')}
                  </div>
                </FormItem>

                <FormItem
                  label={t('page.modelReasoning.create.labels.taskDescription')}
                  prop='taskDescription'
                  className='mx-0'
                >
                  <div className='relative'>
                    <Textarea
                      placeholder={t(
                        'page.modelReasoning.create.placeholder.taskDescription'
                      )}
                      className='min-h-[140px] resize-none pb-[28px] text-[14px]'
                      maxLength={100}
                      value={formModel.taskDescription || ''}
                      onChange={(event) =>
                        handleInputChange('taskDescription', event.target.value)
                      }
                      showCount
                    ></Textarea>
                  </div>
                </FormItem>
              </section>

              <section className='mt-2 flex flex-col gap-0'>
                <SectionTitle className='mb-[16px]'>
                  {t('page.modelReasoning.create.sections.inferenceConfig')}
                </SectionTitle>

                <FormItem
                  label={t('page.modelReasoning.create.labels.taskMode')}
                  prop='taskMode'
                  className='mx-0'
                >
                  <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
                    {TASK_MODE_OPTIONS.map((item) => {
                      const isActive = formModel.taskMode === item.value
                      return (
                        <div
                          key={item.value}
                          className={getTaskModeCardClassName(isActive)}
                          onClick={() =>
                            handleInputChange('taskMode', item.value)
                          }
                        >
                          <div
                            className={`flex size-8 items-center justify-center rounded-[6px] ${
                              isActive ? 'bg-primary/10' : 'bg-layout'
                            }`}
                          >
                            <img
                              className='h-[24px] w-[24px]'
                              src={item.icon}
                              alt=''
                            />
                          </div>
                          <div className='min-w-0 flex-1'>
                            <div
                              className={`text-[15px] font-medium ${
                                isActive ? 'text-primary' : 'text-text-primary'
                              }`}
                            >
                              {t(item.label)}
                            </div>
                            <div
                              className='text-text-regular mt-1 line-clamp-2 text-xs'
                              title={t(item.desc)}
                            >
                              {t(item.desc)}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </FormItem>

                {formModel.taskMode === '2' && (
                  <FormItem
                    label={t('page.modelReasoning.create.labels.maxWaitDays')}
                    prop='maxWaitDays'
                    className='mx-0 w-full md:w-[320px]'
                  >
                    <Input
                      placeholder={t(
                        'page.modelReasoning.create.placeholder.maxWaitDays'
                      )}
                      value={formModel.maxWaitDays || ''}
                      onChange={(event) =>
                        handleInputChange(
                          'maxWaitDays',
                          event.target.value.replace(/[^\d]/g, '')
                        )
                      }
                    ></Input>
                  </FormItem>
                )}

                <FormItem
                  label={t('page.modelReasoning.create.labels.modelIds')}
                  prop='modelIds'
                  className='mx-0'
                >
                  <div className='space-y-3'>
                    <div className='flex items-center gap-2'>
                      <Button
                        variant='outline'
                        size='sm'
                        className='h-8'
                        onClick={() => void loadModelOptions()}
                      >
                        <RefreshCw size={14}></RefreshCw>
                        {t('page.modelReasoning.create.actions.refreshModels')}
                      </Button>
                    </div>
                    <div className='grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3'>
                      {modelOptions.map((item) => {
                        const isActive = formModel.modelIds.includes(item.value)
                        return (
                          <div
                            key={item.value}
                            className={`cursor-pointer rounded-[6px] border px-3 py-2 text-[13px] transition-colors ${
                              isActive
                                ? 'border-primary bg-area text-primary'
                                : 'border-border bg-background text-text-primary hover:border-primary/40'
                            }`}
                            onClick={() => handleModelChange(item.value)}
                          >
                            <span className='line-clamp-1'>
                              {item.label || item.value}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                    {modelOptions.length === 0 && (
                      <div className='text-text-hint border-border rounded-[6px] border border-dashed py-6 text-center text-[12px]'>
                        {t('page.modelReasoning.create.messages.noModels')}
                      </div>
                    )}
                  </div>
                </FormItem>
              </section>

              <section className='mt-2 flex flex-col gap-0'>
                <SectionTitle className='mb-[16px]'>
                  {t('page.modelReasoning.create.sections.dataImport')}
                </SectionTitle>
                <FormItem
                  label={t('page.modelReasoning.create.labels.dataImport')}
                  prop='fileId'
                  className='mx-0'
                >
                  <div className='space-y-3'>
                    <div
                      className='bg-layout border-border hover:border-primary/50 cursor-pointer rounded-[8px] border border-dashed p-6'
                      onClick={openFilePicker}
                    >
                      <input
                        ref={uploadInputRef}
                        type='file'
                        className='hidden'
                        accept='.jsonl'
                        onChange={(event) => {
                          const file = event.target.files?.[0]
                          handleUploadChange(file)
                        }}
                      />
                      <div className='flex flex-col items-center justify-center gap-3 text-center'>
                        <div className='bg-primary/10 flex size-12 items-center justify-center rounded-[8px]'>
                          <UploadIcon
                            size={20}
                            className='text-primary'
                          ></UploadIcon>
                        </div>
                        <div className='text-text-primary text-[14px]'>
                          {t(
                            'page.modelReasoning.create.uploadArea.dragOrClick'
                          )}
                          <button type='button' className='text-primary'>
                            {t(
                              'page.modelReasoning.create.uploadArea.clickToUpload'
                            )}
                          </button>
                        </div>
                        <div className='text-text-hint text-[12px]'>
                          {t('page.modelReasoning.create.uploadArea.hint')}
                          <Button
                            variant='link'
                            className='text-primary h-auto p-0 text-[12px]'
                            onClick={(e) => {
                              e.stopPropagation()
                              downloadTemplate()
                            }}
                          >
                            {t(
                              'page.modelReasoning.create.actions.downloadTemplate'
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {formModel.fileName && (
                      <div className='bg-layout border-border inline-flex items-center gap-2 rounded-[6px] border px-3 py-2 text-[13px]'>
                        <FileSpreadsheet
                          size={16}
                          className='text-text-regular'
                        ></FileSpreadsheet>
                        <span className='max-w-[360px] truncate'>
                          {formModel.fileName}
                        </span>
                        <button
                          type='button'
                          className='text-text-hint hover:text-text-primary rounded p-1 hover:bg-white/50 dark:hover:bg-black/20'
                          onClick={clearUploadedFile}
                        >
                          <X size={14}></X>
                        </button>
                      </div>
                    )}
                  </div>
                </FormItem>
              </section>
            </Form>
          </div>
        </div>
      </div>
    </ViewLayout>
  )
}
