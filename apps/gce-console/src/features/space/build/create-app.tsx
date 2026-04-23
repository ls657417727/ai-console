import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
} from 'react'
import { useNavigate } from '@tanstack/react-router'
import appConfig from '@/config/app'
import {
  assistantCreateByPromptPost,
  configGetAssistantLlmGet,
  configGetWorkflowLlmGet,
  templateDetailGet,
  workflowCreatePost,
  type FlowCreate,
  type TemplateDetailVO,
} from '@/servers'
import {
  captureAndAlertRequestErrorHoc,
  type RequestResult,
} from '@/servers/request/request'
import {
  Accordion,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Textarea,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { isPreviewUrl } from '@/lib/file-preview'
import { generateUUID } from '@/lib/flowCompatible'
import { copyReportTemplate } from '@/lib/flowUtils'
import { useAuth } from '@/context/auth-provider'
import { useFilePreview } from '@/hooks/use-file-preview'
import { LoadIcon } from '@/components/bs-icons/loading'
import { SendIcon } from '@/components/bs-icons/send'
import UploadImage from '@/components/upload/upload-image'
import { AppType, AppTypeToNum } from './flow/app'
import { type WorkflowNode, type WorkflowNodeParam } from './flow/flow'
import AssistantSetting from './flow/security/AssistantSetting'
import PublishTagDialog, {
  type PublishTagItem,
} from './publish/PublishTagDialog'

type CreateAppSavePayload = {
  name?: string
  description?: string
  logo?: string
  tags?: PublishTagItem[]
}

type CreateAppEditPayload = Omit<CreateAppSavePayload, 'tags'> & {
  id?: string
  status?: number
  tags?: PublishTagItem[] | string[]
  tagKeys?: string[]
}

type FlowTemplateNode = { data: WorkflowNode } & Record<string, unknown>
type FlowTemplateData = {
  nodes: FlowTemplateNode[]
  edges: unknown[]
  viewport: unknown
  source?: string
  logo?: string
} & Record<string, unknown>

type FlowTemplateDetail = TemplateDetailVO & {
  data: FlowTemplateData
}

type CreateAppFormState = {
  url: string
  name: string
  desc: string
}

type CreateAppFormErrors = Partial<Record<keyof CreateAppFormState, string>>

type ModalProps = {
  onSave: (payload: CreateAppSavePayload) => Promise<void> | void
}

type ModalRef = {
  open: (
    type: AppType,
    tempId?: number,
    data?: { id?: string; logo?: string; type?: AppType }
  ) => void
  edit: (type: AppType, flow: CreateAppEditPayload) => void
}

// requestInstance returns errors in the payload; normalize to rejected promises.
const guardRequest = async <T,>(
  request: Promise<RequestResult<T>>
): Promise<RequestResult<T>> => {
  const result = await request
  if (result.error) {
    throw result.error
  }
  return result
}

const normalizeLogoId = (value: string | undefined): string => {
  const rawValue = String(value ?? '').trim()
  if (!rawValue) return ''
  if (rawValue.startsWith('blob:') || rawValue.startsWith('data:')) return ''
  const normalized = rawValue.split('?')[0]?.split('#')[0] ?? ''
  if (!normalized.includes('/')) return normalized
  const segments = normalized.split('/').filter(Boolean)
  return segments[segments.length - 1] ?? ''
}

const resolveLogoSource = (value: string): string => {
  const rawUrl = value.trim()
  if (!rawUrl) return ''
  if (isPreviewUrl(rawUrl)) return rawUrl
  const normalizedUrl = rawUrl.split('?')[0]?.split('#')[0] ?? ''
  const segments = normalizedUrl.split('/').filter(Boolean)
  return segments[segments.length - 1] ?? ''
}

const resolveSelectedTags = (
  flow: CreateAppEditPayload
): PublishTagItem[] | undefined => {
  if (!Array.isArray(flow.tags)) return undefined
  const items = flow.tags.filter(
    (tag): tag is PublishTagItem => typeof tag !== 'string'
  )
  if (items.length === flow.tags.length) return items
  return items.length > 0 ? items : undefined
}

const resolveSelectedTagKeys = (
  flow: CreateAppEditPayload
): string[] | undefined => {
  if (!Array.isArray(flow.tagKeys)) return undefined
  const keys = flow.tagKeys.map((tagKey) => tagKey.trim()).filter(Boolean)
  if (keys.length === flow.tagKeys.length) return keys
  return keys.length > 0 ? keys : undefined
}

type InputWithCountProps = ComponentProps<typeof Input> & {
  showCount?: boolean
}
const InputWithCount = Input as ComponentType<InputWithCountProps>

const CreateApp = forwardRef<ModalRef, ModalProps & { loca?: any }>(
  ({ onSave, loca }, ref) => {
    const [open, setOpen] = useState(false)
    const [publishDialogOpen, setPublishDialogOpen] = useState(false)
    const [formData, setFormData] = useState<CreateAppFormState>({
      url: '',
      name: '',
      desc: '',
    })
    const [selectedTags, setSelectedTags] = useState<
      PublishTagItem[] | undefined
    >(undefined)
    const [selectedTagKeys, setSelectedTagKeys] = useState<string[] | undefined>(
      undefined
    )
    const [appType, setType] = useState<AppType>(AppType.ASSISTANT) // 判断是助手还是工作流
    const [isEditMode, setIsEditMode] = useState(false) // 区分编辑模式
    const [loading, setLoading] = useState(false)
    const { t } = useTranslation('flow')
    const { activeSpace } = useAuth()
    const securityRef = useRef<any>(null)
    const spaceId = activeSpace?.id
    const isPro = Boolean(appConfig.isPro)

    // 应用id (edit)
    const [appId, setAppId] = useState<string>('')
    // 工作流状态 (edit)
    const [flowStatus, setFlowStatus] = useState<number | undefined>()
    // State for errors
    const [errors, setErrors] = useState<CreateAppFormErrors>({})
    const {
      previewUrl,
      load: loadLogoPreview,
      setLocalFile: setLogoLocalFile,
      upload: uploadLogoFile,
      clear: clearLogoPreview,
    } = useFilePreview()
    const skipLogoLoadRef = useRef(false)

    const resetPreview = () => {
      skipLogoLoadRef.current = false
      clearLogoPreview()
    }

    useImperativeHandle(ref, () => ({
      // create
      open(type: AppType, tempId?: number) {
        resetPreview()
        setSelectedTags(undefined)
        setSelectedTagKeys(undefined)
        setType(type)
        setIsEditMode(false)
        setFormData({
          url: '',
          name: '',
          desc:
            AppType.ASSISTANT === type
              ? `${t('build.example', { ns: 'bs' })}：
${t('build.exampleOne', { ns: 'bs' })}
${t('build.exampleTwo', { ns: 'bs' })}
1. XX
2. XX
3. …`
              : '',
        })
        if (tempId) {
          handleSelectTemplate(type, tempId)
        }
        setErrors({})
        setOpen(true)
        tempDataRef.current = null
        setAppId('')
      },
      // edit
      edit(type: AppType, flow: CreateAppEditPayload) {
        const nextLogoSource = resolveLogoSource(String(flow.logo ?? ''))
        const currentLogoSource = resolveLogoSource(String(formData.url ?? ''))
        if (nextLogoSource !== currentLogoSource) {
          resetPreview()
        }
        setType(type)
        setIsEditMode(true)
        setFlowStatus(flow.status)
        fetchDetails(type, flow)
        setErrors({})
        setOpen(true)
        tempDataRef.current = null
        setAppId(flow.id ?? '')
      },
    }))

    // 从模板中选择
    const tempDataRef = useRef<FlowTemplateDetail | null>(null)
    const handleSelectTemplate = async (_type: AppType, tempId: number) => {
      const res = await captureAndAlertRequestErrorHoc(
        guardRequest(templateDetailGet({ template_id: tempId }))
      )
      if (!res || res === 'canceled') return
      const flow = res.data as FlowTemplateDetail
      tempDataRef.current = flow
      resetPreview()
      setFormData({
        url: flow.data?.logo || '',
        name: `${flow.name}-${generateUUID(5)}`,
        desc: flow.description ?? '',
      })
    }

    // 根据 type 和 id 获取详情（编辑模式）
    const fetchDetails = async (_type: AppType, flow: CreateAppEditPayload) => {
      setSelectedTags(resolveSelectedTags(flow))
      setSelectedTagKeys(resolveSelectedTagKeys(flow))
      setFormData({
        url: String(flow.logo ?? ''),
        name: flow.name ?? '',
        desc: flow.description ?? '',
      })
    }

    // Validate form fields
    const validateField = (name: string, value: string) => {
      switch (name) {
        case 'name':
          if (value.length > 50)
            return AppType.ASSISTANT === appType
              ? t('maxNameLengthAssistant')
              : t('maxNameLengthWorkflow')
          return ''
        case 'desc':
          if (AppType.ASSISTANT === appType && value.length < 20)
            return t('minDescLengthAssistant')
          return ''
        case 'url':
          if (AppType.FLOW === appType && isEditMode && !value.trim())
            return t('workflowAvatarRequired')
          else if (AppType.ASSISTANT === appType && isEditMode && !value.trim())
            return t('assistantAvatarRequired')
          return ''
        default:
          return ''
      }
    }

    // Handle field change
    const handleChange = (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
      const { name, value } = e.target
      const error = validateField(name, value)
      const key = name as keyof CreateAppFormState
      setFormData((prev) => ({ ...prev, [key]: value }))
      setErrors((prev) => ({ ...prev, [key]: error }))
    }

    // Validate entire form
    const validateForm = () => {
      const formErrors: any = {}
      let isValid = true

      ;(Object.keys(formData) as Array<keyof CreateAppFormState>).forEach(
        (key) => {
          const error = validateField(key, formData[key])
          if (error) {
            formErrors[key] = error
            isValid = false
          }
        }
      )

      setErrors(formErrors)
      return isValid
    }

    useEffect(() => {
      const rawUrl = String(formData.url ?? '').trim()
      if (!rawUrl) {
        skipLogoLoadRef.current = false
        clearLogoPreview()
        return
      }

      if (isPreviewUrl(rawUrl)) {
        skipLogoLoadRef.current = false
      } else if (skipLogoLoadRef.current) {
        skipLogoLoadRef.current = false
        return
      }

      const source = resolveLogoSource(rawUrl)
      void loadLogoPreview(source)
    }, [clearLogoPreview, formData.url, loadLogoPreview])

    // Handle form submission
    const navigate = useNavigate()
    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      const isValid = validateForm()
      if (!isValid) return

      setLoading(true)
      if (isEditMode) {
        // 编辑
        setLoading(false)
        setOpen(false)
        // 修改成功
        return onSave({
          name: formData.name,
          description: formData.desc,
          logo: normalizeLogoId(formData.url),
          tags: selectedTags,
        })
      }

      if (!spaceId) {
        setLoading(false)
        return
      }

      // let res = null
      if (tempDataRef.current) {
        // 创建by模板
        if (AppType.FLOW === appType) {
          const templateData = tempDataRef.current.data
          const templateNodes = templateData.nodes || []
          // 复制报告节点中报告模板
          for (let i = 0; i < templateNodes.length; i++) {
            const node = templateNodes[i]
            await copyReportTemplate(node.data)
          }

          // 使用默认模型 清空知识库和工具
          const [workflowConfigRes, assistantConfigRes] = await Promise.all([
            configGetWorkflowLlmGet(),
            configGetAssistantLlmGet(),
          ])
          const workflowModelId = workflowConfigRes.data?.modelId
          const assistantModelId =
            assistantConfigRes.data?.llmList?.find((item) => item.default)
              ?.modelId ?? assistantConfigRes.data?.llmList?.[0]?.modelId

          delete templateData.source

          templateNodes.forEach((node) => {
            if (
              ['rag', 'llm', 'agent', 'qa_retriever'].includes(node.data.type)
            ) {
              node.data.group_params.forEach(
                (group: WorkflowNode['group_params'][number]) =>
                  group.params.forEach((param: WorkflowNodeParam) => {
                    if (
                      param.type === 'bisheng_model' &&
                      workflowModelId !== undefined
                    ) {
                      param.value = workflowModelId
                    } else if (
                      param.type === 'agent_model' &&
                      assistantModelId !== undefined
                    ) {
                      param.value = assistantModelId
                    } else if (
                      param.type === 'knowledge_select_multi' &&
                      param.value.type !== 'tmp'
                    ) {
                      param.value.value = []
                    } else if (param.type === 'qa_select_multi') {
                      param.value = []
                    } else if (param.type === 'add_tool') {
                      param.value = []
                    }
                  })
              )
            }
          })

          const payload: FlowCreate = {
            name: formData.name,
            description: formData.desc || undefined,
            logo: formData.url || undefined,
            data: templateData,
            status: 1,
            flowType: AppTypeToNum[AppType.FLOW],
            guideWord: '',
          }
          const res = await captureAndAlertRequestErrorHoc(
            guardRequest(workflowCreatePost(payload, { space_id: spaceId }))
          )
          if (res && res !== 'canceled' && res.data?.id) {
            navigate({
              to: '/space/build/flow/$id',
              params: { id: String(res.data.id) },
            })
          }
        }
      } else {
        // 创建
        if (appType === AppType.ASSISTANT) {
          const res = await captureAndAlertRequestErrorHoc(
            guardRequest(
              assistantCreateByPromptPost({
                space_id: spaceId,
                req: {
                  name: formData.name,
                  prompt: formData.desc || '',
                  logo: formData.url || '',
                },
              })
            )
          )
          if (res && res !== 'canceled') {
            // @ts-ignore
            window.assistantCreate = true // 标记新建助手
            // navigate('/assistant/' + res.id)
          }
        } else {
          if (appId) {
            navigate({
              to: '/space/build/flow/$id',
              params: { id: String(appId) },
            })
            return
          }
          // 创建工作流
          const payload: FlowCreate = {
            name: formData.name,
            description: formData.desc || undefined,
            logo: formData.url || undefined,
            status: 1,
            flowType: AppTypeToNum[AppType.FLOW],
            guideWord: '',
          }
          const workflow = await captureAndAlertRequestErrorHoc(
            guardRequest(workflowCreatePost(payload, { space_id: spaceId }))
          )
          if (workflow && workflow !== 'canceled' && workflow.data?.id) {
            const navigateToFlow = (id: string) => {
              navigate({
                to: '/space/build/flow/$id',
                params: { id: String(id) },
              })
            }
            // 非Pro版本直接跳转
            if (!isPro) return navigateToFlow(String(workflow.data.id))

            setAppId(String(workflow.data.id))
            const securityCreated = await securityRef.current.create(
              workflow.data.id
            )
            if (securityCreated) navigateToFlow(String(workflow.data.id))
          }
        }
      }
      setLoading(false)
    }

    // 上传头像逻辑
    const uploadAvator = async (file: File | null) => {
      if (!file) {
        resetPreview()
        setFormData((prev) => ({ ...prev, url: '' }))
        setErrors((prev) => ({ ...prev, url: validateField('url', '') }))
        return
      }

      skipLogoLoadRef.current = true
      setLogoLocalFile(file)
      const fileId = await uploadLogoFile(file)
      if (!fileId) {
        skipLogoLoadRef.current = false
        return
      }
      setFormData((prev) => ({ ...prev, url: fileId }))
      setErrors((prev) => ({ ...prev, url: '' }))
    }

    const previewAvatar = useMemo(() => previewUrl, [previewUrl])

    return (
      <>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className='bg-background-login sm:max-w-[625px]'>
            <DialogHeader>
              <DialogTitle>
                {isEditMode ? t('edit') : t('create')}
                {appType === AppType.ASSISTANT ? t('assistant') : t('workflow')}
              </DialogTitle>
            </DialogHeader>
            <div className='mt-2 flex flex-col'>
              <div className='mb-6'>
                <label htmlFor='name' className='atai-label'>
                  {appType === AppType.ASSISTANT
                    ? t('assistantAvatar')
                    : t('workflowAvatar')}
                  {isEditMode && <span className='atai-tip'>*</span>}
                </label>
                <UploadImage
                  value={previewAvatar}
                  filekey='file'
                  accept={['png', 'jpg', 'jpeg', 'svg']}
                  className='mt-3'
                  onSuccess={async (
                    _url: string,
                    _fileName: string,
                    files: File[]
                  ) => {
                    const file = files?.[0]
                    if (file) {
                      await uploadAvator(file)
                      return
                    }
                    resetPreview()
                    setFormData((prev) => ({ ...prev, url: '' }))
                    setErrors((prev) => ({
                      ...prev,
                      url: validateField('url', ''),
                    }))
                  }}
                />
                {errors.url && <p className='atai-tip mt-1'>{errors.url}</p>}
              </div>
              <div className='mb-6'>
                <label htmlFor='name' className='atai-label mb-3 inline-block'>
                  {appType === AppType.ASSISTANT
                    ? t('build_assistantName')
                    : t('name')}
                  <span className='atai-tip'>*</span>
                </label>
                <InputWithCount
                  id='name'
                  name='name'
                  maxLength={50}
                  showCount
                  placeholder={
                    appType === AppType.ASSISTANT
                      ? t('giveAssistantAName')
                      : t('giveWorkflowAName')
                  }
                  value={formData.name}
                  onChange={handleChange}
                />
                {errors.name && <p className='atai-tip mt-1'>{errors.name}</p>}
              </div>
              <div className='mb-6'>
                <label htmlFor='desc' className='atai-label'>
                  {appType === AppType.ASSISTANT
                    ? t('build_roleAndTasks')
                    : t('description')}
                  {appType === AppType.ASSISTANT && (
                    <span className='atai-tip'>*</span>
                  )}
                </label>
                <Textarea
                  id='desc'
                  name='desc'
                  placeholder={
                    appType === AppType.ASSISTANT
                      ? t('build_forExample')
                      : t('enterWorkflowDescription')
                  }
                  maxLength={appType === AppType.SKILL ? 200 : 1000}
                  className='mt-3 min-h-32 pt-3'
                  value={formData.desc}
                  onChange={handleChange}
                />
                {errors.desc && <p className='atai-tip mt-1'>{errors.desc}</p>}
              </div>
            </div>
            {/* 工作流安全审查 */}
            <div className={isEditMode ? '' : 'hidden'}>
              {isPro && (
                <Accordion type='multiple' className='w-full'>
                  <AssistantSetting ref={securityRef} id={appId} type={5} />
                </Accordion>
              )}
            </div>
            <DialogFooter>
              {isEditMode && (
                <Button
                  variant='outline'
                  className='mr-auto px-6'
                  type='button'
                  onClick={() => setPublishDialogOpen(true)}
                >
                  <SendIcon className='mr-2 size-4' />
                  {t('publishToTags')}
                </Button>
              )}
              <DialogClose asChild>
                <Button
                  variant='outline'
                  className='px-11'
                  type='button'
                  onClick={() => setFormData({ name: '', desc: '', url: '' })}
                >
                  {t('cancel')}
                </Button>
              </DialogClose>
              <Button
                disabled={
                  !formData.name ||
                  loading ||
                  (isEditMode && !formData.url.trim())
                }
                type='submit'
                className='px-11'
                onClick={handleSubmit}
              >
                {loading && <LoadIcon className='mr-2' />}
                {t(isEditMode ? 'save' : 'create')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <PublishTagDialog
          open={publishDialogOpen}
          onOpenChange={setPublishDialogOpen}
          resourceId={appId}
          resourceType={appType}
          selectedTags={selectedTags}
          selectedTagKeys={selectedTagKeys}
          onConfirm={(tags) => {
            setSelectedTags(tags)
            setSelectedTagKeys(undefined)
          }}
        />
      </>
    )
  }
)

export default CreateApp
