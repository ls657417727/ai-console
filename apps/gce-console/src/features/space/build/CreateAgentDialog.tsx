import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  assistantCreateByPromptPost,
  assistantGenerateByDescriptionPost,
  workflowCreatePost,
} from '@/servers'
import {
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  ScrollArea,
  Spinner,
  Textarea,
} from '@gce/ui'
import { useNavigate } from '@tanstack/react-router'
import agentImg_1 from '@/assets/imgs/agent_1.png'
import agentImg_2 from '@/assets/imgs/agent_2.png'
import agentImg_3 from '@/assets/imgs/agent_3.png'
import agentImg_4 from '@/assets/imgs/ai_option_1.png'
import { useAuth } from '@/context/auth-provider'
import { useFilePreview } from '@/hooks/use-file-preview'
import { useToast } from '@/hooks/use-toast'
import { useTranslation } from 'react-i18next'
import UploadImage from '@/components/upload/upload-image'

const CREATE_METHODS = ['quick', 'prompt', 'workflow', 'template'] as const
type CreateMethod = (typeof CREATE_METHODS)[number]

const NAME_MAX = 15
const DESC_MAX = 1000

type CreateAgentDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialTab?: CreateMethod
}

const CreateTile = ({ title, des }: { title: string; des: string }) => {
  return (
    <div className="p-5 rounded-sm bg-[linear-gradient(90deg,#527BFF_0%,#A6C5FF_100%)] text-white flex items-center justify-between">
      <div className="flex flex-col gap-2">
        <h3 className="text-[16px]">{title}</h3>
        <p className="text-sm">{des}</p>
      </div>
      <img src={agentImg_1} className="w-[90px] h-[60px]" />
    </div>
  )
}

export default function CreateAgentDialog({
  open,
  onOpenChange,
  initialTab,
}: CreateAgentDialogProps) {
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const { toast } = useToast()
  const { t } = useTranslation('flow')

  const [createTab, setCreateTab] = useState<'quick' | 'prompt' | 'workflow' | 'template'>('workflow')
  const [agentName, setAgentName] = useState('')
  const [agentDesc, setAgentDesc] = useState('')
  const [assistantPrompt, setAssistantPrompt] = useState('')
  const [quickDesc, setQuickDesc] = useState('')
  const [agentIconId, setAgentIconId] = useState('')
  const [creating, setCreating] = useState(false)

  const {
    previewUrl: agentIconPreview,
    setLocalFile: setAgentIconLocalFile,
    upload: uploadAgentIcon,
    clear: clearAgentIconPreview,
  } = useFilePreview({
    onUploadError: () => {
      toast.error(t('uploadIconFailed'))
    },
  })

  useEffect(() => {
    if (open) {
      if (initialTab && CREATE_METHODS.includes(initialTab)) {
        setCreateTab(initialTab)
      } else {
        setCreateTab('workflow')
      }
      resetCreateForm()
    }
  }, [open, initialTab])

  const canSubmit = useMemo(() => {
    if (createTab === 'workflow') {
      return agentName.trim().length > 0 && !!agentIconId
    }
    if (createTab === 'prompt') {
      return agentName.trim().length > 0 && !!agentIconId && assistantPrompt.trim().length > 0
    }
    if (createTab === 'quick') {
      return quickDesc.trim().length > 0
    }
    return false
  }, [agentIconId, agentName, assistantPrompt, createTab, quickDesc])

  const createMethods = useMemo(
    () => [
      {
        key: 'quick',
        title: t('buildPage.createMethods.quick.title'),
        desc: t('buildPage.createMethods.quick.desc'),
        logo: agentImg_4,
      },
      {
        key: 'prompt',
        title: t('buildPage.createMethods.prompt.title'),
        desc: t('buildPage.createMethods.prompt.desc'),
        logo: agentImg_3,
      },
      {
        key: 'workflow',
        title: t('buildPage.createMethods.workflow.title'),
        desc: t('buildPage.createMethods.workflow.desc'),
        logo: agentImg_2,
      },
    ],
    [t]
  )

  const resetCreateForm = useCallback(() => {
    setAgentName('')
    setAgentDesc('')
    setAssistantPrompt('')
    setQuickDesc('')
    setAgentIconId('')
    clearAgentIconPreview()
  }, [clearAgentIconPreview])

  const uploadIcon = async (file: File | undefined) => {
    if (!file) return
    const fileId = await uploadAgentIcon(file)
    if (!fileId) return
    setAgentIconLocalFile(file)
    setAgentIconId(fileId)
    return fileId
  }

  const handleCreate = async () => {
    if (!canSubmit || creating || !activeSpace?.id) return
    setCreating(true)
    try {
      if (createTab === 'workflow') {
        const payload = {
          name: agentName.trim(),
          description: agentDesc.trim() || undefined,
          logo: agentIconId,
          release_status: 3,
          flowType: 2,
          guide_word: '',
        }
        const { data, error } = await workflowCreatePost(payload, { space_id: activeSpace.id })
        if (error) return
        toast.success(t('buildPage.createSuccess'))
        onOpenChange(false)
        resetCreateForm()
        if (!data?.id) return
        navigate({
          to: '/space/build/flow/$id',
          params: { id: String(data.id) },
        })
        return
      }
      if (createTab === 'prompt') {
        const { data, error } = await assistantCreateByPromptPost({
          space_id: activeSpace.id as number,
          req: {
            name: agentName.trim(),
            prompt: assistantPrompt.trim(),
            logo: agentIconId,
          },
        })
        if (error) return
        toast.success(t('buildPage.createSuccess'))
        onOpenChange(false)
        resetCreateForm()
        const assistantId = (data as any)?.id
        if (!assistantId) return
        // @ts-ignore
        window.assistantCreate = true
        navigate({
          to: '/space/build/assistant/$id',
          params: { id: String(assistantId) },
        })
        return
      }
      if (createTab === 'quick') {
        const { data, error } = await assistantGenerateByDescriptionPost({
          space_id: activeSpace.id as number,
          description: quickDesc.trim(),
        })
        if (error) return
        toast.success(t('buildPage.createSuccess'))
        onOpenChange(false)
        resetCreateForm()
        const assistantId =
          (data as any)?.id ?? (data as any)?.assistantId ?? (data as any)?.assistant_id
        if (!assistantId) return
        // @ts-ignore
        window.assistantCreate = true
        navigate({
          to: '/space/build/assistant/$id',
          params: { id: String(assistantId) },
        })
      }
    } finally {
      setCreating(false)
    }
  }

  const renderCreateContent = () => {
    if (createTab === 'prompt') {
      return (
        <div className="flex-1 flex flex-col gap-4">
          <CreateTile title={t('buildPage.promptCreateTitle')} des={t('buildPage.promptCreateDesc')}></CreateTile>
          <div className="space-y-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-sm">
                <label className="font-medium text-[#1D2129] dark:text-text-primary">
                  {t('buildPage.assistantName')} <span className="text-[#ff4d4f] dark:text-[#FF6B6B]">*</span>
                </label>
              </div>
              <Input
                placeholder={t('buildPage.assistantNamePlaceholder')}
                value={agentName}
                maxLength={NAME_MAX}
                showCount
                onChange={(e) => setAgentName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-sm">
                <label className="font-medium text-[#1D2129] dark:text-text-primary">
                  {t('buildPage.prompt')} <span className="text-[#ff4d4f] dark:text-[#FF6B6B]">*</span>
                </label>
              </div>
              <Textarea
                className="min-h-[160px]"
                placeholder={t('buildPage.promptPlaceholder')}
                value={assistantPrompt}
                maxLength={DESC_MAX}
                showCount
                onChange={(e) => setAssistantPrompt(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="font-medium text-sm text-[#1D2129] dark:text-text-primary">
                {t('buildPage.assistantIcon')} <span className="text-[#ff4d4f] dark:text-[#FF6B6B]">*</span>
              </label>
              <div className="flex items-center gap-4">
                <UploadImage
                  value={agentIconPreview}
                  filekey="file"
                  accept={['png', 'jpg', 'jpeg', 'svg']}
                  onSuccess={async (_url: string, _fileName: string, files: File[]) => {
                    const file = files?.[0]
                    if (file) {
                      await uploadIcon(file)
                      return
                    }
                    clearAgentIconPreview()
                    setAgentIconId('')
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )
    }

    if (createTab === 'quick') {
      return (
        <div className="flex-1 flex flex-col gap-4">
          <CreateTile title={t('buildPage.quickCreateTitle')} des={t('buildPage.quickCreateDesc')}></CreateTile>
          <div className="space-y-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-sm">
                <label className="font-medium text-[#1D2129] dark:text-text-primary">
                  {t('buildPage.assistantDesc')} <span className="text-[#ff4d4f] dark:text-[#FF6B6B]">*</span>
                </label>
              </div>
              <Textarea
                className="min-h-[160px]"
                placeholder={t('buildPage.assistantDescPlaceholder')}
                value={quickDesc}
                showCount
                maxLength={DESC_MAX}
                onChange={(e) => setQuickDesc(e.target.value)}
              />
            </div>
          </div>
        </div>
      )
    }

    if (createTab !== 'workflow') {
      return <div className="flex-1 min-h-[300px] rounded-sm bg-muted/40" />
    }

    return (
      <div className="flex-1 flex flex-col gap-4">
        <CreateTile title={t('buildPage.workflowCreateTitle')} des={t('buildPage.workflowCreateDesc')}></CreateTile>
        <div className="space-y-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-sm">
              <label className="font-medium text-[#1D2129] dark:text-text-primary">
                {t('buildPage.agentName')} <span className="text-[#ff4d4f] dark:text-[#FF6B6B]">*</span>
              </label>
            </div>
            <Input
              placeholder={t('buildPage.agentNamePlaceholder')}
              value={agentName}
              showCount
              maxLength={NAME_MAX}
              onChange={(e) => setAgentName(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-sm">
              <label className="font-medium text-[#1D2129] dark:text-text-primary">{t('buildPage.agentDesc')}</label>
            </div>
            <Textarea
              className="min-h-[120px]"
              placeholder={t('buildPage.agentDescPlaceholder')}
              value={agentDesc}
              showCount
              maxLength={DESC_MAX}
              onChange={(e) => setAgentDesc(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="font-medium text-sm text-[#1D2129] dark:text-text-primary">
              {t('buildPage.agentIcon')} <span className="text-[#ff4d4f] dark:text-[#FF6B6B]">*</span>
            </label>
            <div className="flex items-center gap-4">
              <UploadImage
                value={agentIconPreview}
                filekey="file"
                accept={['png', 'jpg', 'jpeg', 'svg']}
                onSuccess={async (_url: string, _fileName: string, files: File[]) => {
                  const file = files?.[0]
                  if (file) {
                    await uploadIcon(file)
                    return
                  }
                  clearAgentIconPreview()
                  setAgentIconId('')
                }}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(open) => {
        onOpenChange(open)
        if (!open) resetCreateForm()
      }}
    >
      <DialogContent className="max-w-[900px]">
        <DialogHeader>
          <DialogTitle className="mb-3">{t('buildPage.createAgent')}</DialogTitle>
        </DialogHeader>
        <div className="flex gap-4 min-h-[360px]">
          <div className="w-[360px] flex flex-col gap-2">
            {createMethods.map((item) => {
              const active = createTab === item.key
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`text-left rounded-sm p-4 transition-all box-border ${active ? 'bg-[#EBF1FE]' : 'bg-[#F6F8FA] dark:bg-[var(--layout)] hover:bg-[#EBF1FEaa]'}`}
                  onClick={() => setCreateTab(item.key as any)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-4">
                      <img src={item.logo} className="w-[36px] h-[33px]" alt="" />
                      <div className="flex-1">
                        <div className="text-sm font-medium">{item.title}</div>
                        <div className="text-xs text-text-regular mt-1">{item.desc}</div>
                      </div>
                    </div>
                    <div
                      className={`inline-flex size-[18px] items-center justify-center rounded-full border-2 ${active ? 'border-primary' : 'border-[#D0D6E3] dark:border-[#2B3244]'}`}
                    >
                      {active && <div className="size-[10px] bg-primary rounded-full"></div>}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {renderCreateContent()}
        </div>

        <DialogFooter className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('cancel')}
          </Button>
          <Button onClick={handleCreate} disabled={!canSubmit || creating}>
            {creating && <Spinner className="mr-1 h-4 w-4" />}
            {t('buildPage.createNow')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
