import { useMemo, useState } from 'react'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@gce/ui'
import {
  AlertCircle,
  BrainCircuit,
  Check,
  FileText,
  Ellipsis,
  LoaderCircle,
  Maximize2,
  Pause,
  PencilLine,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import modelCardImage from '@/assets/imgs/vision-model/model-card.png'
import bgImage from '@/assets/imgs/vision-model/vision-model-bg.png'
import { cn } from '@/lib/utils'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import DialogComp from '@/components/common/dialog'
import {
  ChatPlayground,
  type ChatPlaygroundComposerAction,
  type ChatPlaygroundHistoryItem,
  type ChatPlaygroundMessage,
  type ChatPlaygroundMode,
} from './components/chat'
import { Slider } from './components/chat/slider'
import { ModelExperienceModelPicker } from './components/model-picker'
import type { VisionExperienceMode } from './hooks/use-model-experience-chat'
import type { ModelExperienceAvailableModel } from './types'

type ParameterKey = 'temperature' | 'topP' | 'maxTokens'
type ModelExperienceParamValue = {
  temperature: number
  topP: number
  maxTokens: number
}

type AttachmentUploadStatus = 'uploading' | 'success'

function getAttachmentPreviewFileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`
}

function normalizeHistoryItemLabel(label: React.ReactNode) {
  if (typeof label === 'string') return label
  if (typeof label === 'number') return String(label)
  return ''
}

function ModelExperienceHistoryItem({
  item,
  onRenameSession,
  onDeleteSession,
}: {
  item: ChatPlaygroundHistoryItem
  onRenameSession?: (
    sessionId: string,
    nextName: string
  ) => boolean | Promise<boolean>
  onDeleteSession?: (sessionId: string) => boolean | Promise<boolean>
}) {
  const { t } = useTranslation()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [deleteSubmitting, setDeleteSubmitting] = useState(false)
  const [renameOpen, setRenameOpen] = useState(false)
  const [renameSubmitting, setRenameSubmitting] = useState(false)
  const [renameValue, setRenameValue] = useState('')
  const labelText =
    normalizeHistoryItemLabel(item.label) ||
    t('page.modelExperience.history.untitledSession')
  const handleRenameSubmit = async () => {
    const nextName = renameValue.trim()
    if (!nextName || renameSubmitting) return

    setRenameSubmitting(true)
    try {
      const success = await onRenameSession?.(item.id, nextName)
      if (success !== false) {
        setRenameOpen(false)
      }
    } finally {
      setRenameSubmitting(false)
    }
  }

  const handleDeleteSubmit = async () => {
    if (deleteSubmitting) return

    setDeleteSubmitting(true)
    try {
      const success = await onDeleteSession?.(item.id)
      if (success !== false) {
        setConfirmOpen(false)
      }
    } finally {
      setDeleteSubmitting(false)
    }
  }

  return (
    <>
      <div
        className={cn(
          'group flex items-center gap-1 rounded-[6px] pr-1 transition-colors',
          item.active
            ? 'bg-[#eff3fb] dark:bg-[#253252]'
            : 'hover:bg-[#f7f9fc] dark:hover:bg-[#202636]'
        )}
      >
        <Button
          type='button'
          variant='ghost'
          size='sm'
          disabled={item.disabled}
          onClick={item.onClick}
          className={cn(
            'min-w-0 flex-1 justify-start truncate rounded-[6px] px-2 py-[7px] text-left text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-60',
            item.active ? 'text-text-primary' : 'text-text-regular'
          )}
        >
          {item.label}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              disabled={item.disabled}
              className='text-text-hint hover:text-text-regular size-6 rounded-[4px] opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[#edf1f8] data-[state=open]:opacity-100 dark:hover:bg-[#253252]'
              onClick={(event) => {
                event.stopPropagation()
              }}
            >
              <Ellipsis className='size-3.5' strokeWidth={2.2} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-[120px]'>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault()
                setRenameValue(labelText)
                setRenameOpen(true)
              }}
              className='text-[12px]'
            >
              <PencilLine className='mr-2 size-3.5' strokeWidth={2.1} />
              {t('page.modelExperience.history.rename')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault()
                setConfirmOpen(true)
              }}
              className='text-error hover:!text-error/90 text-[12px]'
            >
              <Trash2 className='mr-2 size-3.5' strokeWidth={2.1} />
              {t('page.modelExperience.history.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <DialogComp
        open={renameOpen}
        setOpen={(open) => {
          if (renameSubmitting) return
          setRenameOpen(open)
        }}
        title={t('page.modelExperience.history.renameDialogTitle')}
        className='w-[448px]'
        boxClassName='px-6 py-5'
        loading={renameSubmitting}
        onSubmit={() => {
          void handleRenameSubmit()
        }}
      >
        <div className='space-y-3'>
          <div className='text-text-primary text-[14px]'>
            {t('page.modelExperience.history.renamePrompt')}
          </div>
          <Input
            autoFocus
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                void handleRenameSubmit()
              }
            }}
            className='border-b1 bg-background text-text-primary h-10 text-[14px]'
          />
        </div>
      </DialogComp>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (deleteSubmitting) return
          setConfirmOpen(open)
        }}
        title={t('page.modelExperience.history.deleteTitle')}
        desc={t('page.modelExperience.history.deleteDesc')}
        confirmText={t('page.modelExperience.history.confirmDelete')}
        destructive
        isLoading={deleteSubmitting}
        handleConfirm={() => {
          void handleDeleteSubmit()
        }}
      />
    </>
  )
}

type ParameterRowProps = {
  label: string
  value: number
  min: number
  max: number
  step: number
  active?: boolean
  tooltip?: string
  hoveredKey: ParameterKey | null
  onHoverChange: (key: ParameterKey | null) => void
  paramKey: ParameterKey
  onValueChange: (value: number) => void
}

function clampNumber(value: number, min: number, max: number) {
  if (Number.isNaN(value)) return min
  if (value < min) return min
  if (value > max) return max
  return value
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : String(value)
}

function StatusBadge({ isStreaming }: { isStreaming?: boolean }) {
  const { t } = useTranslation()
  if (!isStreaming) return null

  return (
    <div className='border-b1 bg-background dark:bg-layout text-text-regular inline-flex h-8 items-center gap-2 rounded-[6px] border px-3 text-[12px]'>
      <BrainCircuit className='size-3.5 text-[#5d62ff]' strokeWidth={2.1} />
      <span>{t('page.modelExperience.message.streaming')}</span>
      <Maximize2 className='text-text-hint size-3.5' strokeWidth={2} />
    </div>
  )
}

function ModelBadgeIcon() {
  return (
    <div className='flex h-8 w-8 items-center justify-center rounded-[4px] border-[0.96px] border-white/70 bg-[#edf5ff] p-[1.729px] dark:border-white/10 dark:bg-[#253252]'>
      <img
        src={modelCardImage}
        alt=''
        className='aspect-square h-full w-full shrink-0 object-contain'
      />
    </div>
  )
}

function ModelExperienceEmptyState({
  title,
  hasModes,
}: {
  title: string
  hasModes: boolean
}) {
  const { t } = useTranslation()
  const guideText = hasModes
    ? t('page.modelExperience.emptyState.guideVision')
    : t('page.modelExperience.emptyState.guideText')

  return (
    <div className='flex h-full flex-col items-center justify-center p-8'>
      <div className='mb-6 flex size-14 items-center justify-center rounded-[14px] bg-[linear-gradient(135deg,#eef2ff_0%,#d4d9ff_100%)] text-[#5d62ff] shadow-sm dark:bg-[linear-gradient(135deg,#253252_0%,#1b2440_100%)] dark:shadow-none'>
        <Sparkles className='size-7' strokeWidth={2} />
      </div>
      <h2 className='text-text-primary text-[22px] font-medium tracking-tight'>
        {t('page.modelExperience.emptyState.welcome', { title })}
      </h2>
      <p className='text-text-regular mt-3 max-w-[435px] text-center text-[14px] leading-[26px]'>
        {t('page.modelExperience.emptyState.noHistory')}
        <br />
        {guideText}
      </p>
    </div>
  )
}

function AttachmentPreviewPanel({
  open,
  files,
  imageOnly = false,
  uploadStatuses = {},
  onClose,
  onPickFiles,
  onRemoveFile,
}: {
  open?: boolean
  files: File[]
  imageOnly?: boolean
  uploadStatuses?: Record<string, AttachmentUploadStatus | undefined>
  onClose?: () => void
  onPickFiles?: (files: File[]) => void
  onRemoveFile?: (index: number) => void
}) {
  const { t } = useTranslation()
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files || []).filter((file) =>
      imageOnly ? file.type.startsWith('image/') : true
    )
    onPickFiles?.(picked)
    event.target.value = ''
  }

  const hasFiles = files.length > 0
  const panelTitle = imageOnly
    ? t('page.modelExperience.visionTools.imageUpload')
    : t('page.modelExperience.attachment.uploadFile')

  return (
    <div
      className={cn(
        'grid transition-all duration-300 ease-in-out',
        open
          ? 'mb-3 grid-rows-[1fr] opacity-100'
          : 'pointer-events-none mb-0 grid-rows-[0fr] opacity-0'
      )}
    >
      <div className='overflow-hidden'>
        <div className='border-b1 text-text-primary flex items-center justify-between border-b px-3 py-2 text-[14px] font-medium'>
          <span>{panelTitle}</span>
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            onClick={onClose}
            className='text-text-regular hover:text-text-primary size-6 rounded-[4px] hover:bg-[#f2f5fb] dark:hover:bg-[#253252]'
          >
            <X className='size-3.5' strokeWidth={2.2} />
          </Button>
        </div>

        <div className='px-3 py-3'>
          {hasFiles ? (
            <div className='flex flex-wrap items-center gap-2'>
              {files.map((file, index) => {
                const isImage = file.type.startsWith('image/')
                const previewUrl = isImage ? URL.createObjectURL(file) : ''
                const uploadStatus =
                  uploadStatuses[getAttachmentPreviewFileKey(file)]

                return (
                  <div
                    key={`${file.name}-${file.lastModified}-${index}`}
                    className='group relative'
                  >
                    <div className='border-b1 bg-background dark:bg-layout flex h-[72px] max-w-[220px] min-w-[180px] items-center gap-2 rounded-[8px] border px-2 py-2'>
                      <div className='bg-layout flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[6px]'>
                        {isImage ? (
                          <img
                            src={previewUrl}
                            alt={file.name}
                            className='h-full w-full object-cover'
                            onLoad={() => {
                              URL.revokeObjectURL(previewUrl)
                            }}
                          />
                        ) : (
                          <FileText
                            className='size-5 text-[#f35a5a]'
                            strokeWidth={2.1}
                          />
                        )}
                      </div>
                      <div className='text-text-primary min-w-0 flex-1 text-[13px]'>
                        <p className='truncate'>{file.name}</p>
                        <div className='text-text-hint mt-1 flex items-center gap-1 text-[12px]'>
                          {uploadStatus === 'uploading' ? (
                            <>
                              <LoaderCircle
                                className='size-3 animate-spin'
                                strokeWidth={2.2}
                              />
                              <span>
                                {t('page.modelExperience.message.uploading')}
                              </span>
                            </>
                          ) : uploadStatus === 'success' ? (
                            <>
                              <Check
                                className='size-3 text-[#22a06b]'
                                strokeWidth={2.4}
                              />
                              <span className='text-[#22a06b]'>
                                {t('common.success')}
                              </span>
                            </>
                          ) : (
                            <>
                              <AlertCircle
                                className='text-text-hint size-3'
                                strokeWidth={2.2}
                              />
                              <span>
                                {t('page.modelExperience.message.loading')}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      type='button'
                      variant='outline'
                      size='icon-sm'
                      onClick={() => onRemoveFile?.(index)}
                      className='border-b1 bg-background dark:bg-layout text-text-regular absolute -top-2 -right-2 size-5 rounded-full border opacity-0 shadow-sm transition-opacity group-hover:opacity-100 dark:shadow-none'
                    >
                      <X className='size-3' strokeWidth={2.2} />
                    </Button>
                  </div>
                )
              })}

              <label className='border-b1 bg-background dark:bg-layout text-text-hint hover:text-text-regular flex h-[72px] w-[72px] cursor-pointer items-center justify-center rounded-[8px] border border-dashed transition-colors hover:border-[#b8c7e8]'>
                <Plus className='size-5' strokeWidth={2.1} />
                <input
                  type='file'
                  multiple
                  accept={imageOnly ? 'image/*' : undefined}
                  className='hidden'
                  onChange={handleFileChange}
                />
              </label>
            </div>
          ) : (
            <label className='border-b1 bg-background dark:bg-layout text-text-regular flex h-[108px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed transition-colors hover:border-[#b8c7e8] hover:bg-[#fafcff] dark:hover:bg-[#202636]'>
              <Upload className='size-6' strokeWidth={2.1} />
              <div className='text-center text-[13px] leading-5'>
                <p className='text-text-primary font-medium'>{panelTitle}</p>
                <p className='text-text-hint'>
                  {t('page.modelExperience.attachment.uploadHint')}
                </p>
              </div>
              <input
                type='file'
                multiple
                accept={imageOnly ? 'image/*' : undefined}
                className='hidden'
                onChange={handleFileChange}
              />
            </label>
          )}
        </div>
      </div>
    </div>
  )
}

function ParameterRow({
  label,
  value,
  min,
  max,
  step,
  active = false,
  tooltip,
  hoveredKey,
  onHoverChange,
  paramKey,
  onValueChange,
}: ParameterRowProps) {
  const inputValue = useMemo(() => formatNumber(value), [value])

  return (
    <div className='relative'>
      <div className='flex items-center justify-between gap-2'>
        <div className='flex-1'>
          <Button
            type='button'
            variant='link'
            size='sm'
            onMouseEnter={() => onHoverChange(paramKey)}
            onMouseLeave={() => onHoverChange(null)}
            className={cn(
              'mb-1 h-auto px-0 text-[14px] font-medium underline decoration-dotted underline-offset-2',
              active || hoveredKey === paramKey
                ? 'text-[#5252ff]'
                : 'text-text-primary'
            )}
          >
            {label}
          </Button>
          <Slider
            value={[value]}
            min={min}
            max={max}
            step={step}
            onValueChange={(next) => onValueChange(next[0] ?? value)}
          />
        </div>

        <div className='mt-3'>
          <Input
            value={inputValue}
            onChange={(event) =>
              onValueChange(clampNumber(Number(event.target.value), min, max))
            }
            className='border-b1 bg-background text-text-primary h-8 w-[72px] text-center text-[14px]'
          />
        </div>
      </div>
      {tooltip && hoveredKey === paramKey ? (
        <div className='border-b1 bg-background dark:bg-layout text-text-regular absolute top-10 left-3 z-20 max-w-[200px] rounded-[6px] border px-3 py-2 text-[12px] leading-5 shadow-[0px_4px_16px_0px_rgba(0,0,0,0.1)] dark:shadow-none'>
          {tooltip}
        </div>
      ) : null}
    </div>
  )
}

export function ModelExperienceParameterTrigger({
  value,
  onChange,
  onOpenChange,
}: {
  value?: ModelExperienceParamValue
  onChange?: (next: ModelExperienceParamValue) => void
  onOpenChange?: (open: boolean) => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [hoveredKey, setHoveredKey] = useState<ParameterKey | null>(null)
  const [innerValue, setInnerValue] = useState<ModelExperienceParamValue>({
    temperature: 0.5,
    topP: 1,
    maxTokens: 1024,
  })
  const currentValue = value ?? innerValue

  const updateValue = (patch: Partial<ModelExperienceParamValue>) => {
    const next = {
      ...currentValue,
      ...patch,
    }

    if (!value) {
      setInnerValue(next)
    }

    onChange?.(next)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        onOpenChange?.(nextOpen)
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type='button'
          variant='ghost'
          size='sm'
          className={cn(
            'text-text-primary hover:text-text-primary inline-flex h-8 items-center gap-1 rounded-[4px] border-0 px-4 py-1.5 text-[14px] transition-colors hover:bg-[#F1F2F9] dark:hover:bg-[#253252]',
            open ? 'bg-[#F1F2F9] dark:bg-[#253252]' : 'bg-transparent'
          )}
        >
          <Settings2 className='text-text-regular size-3.5' strokeWidth={2.1} />
          <span>{t('page.modelExperience.parameters.button')}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align='start'
        sideOffset={8}
        className='border-b1 bg-background dark:bg-layout w-[330px] rounded-[10px] border p-4 shadow-[0px_10px_30px_0px_rgba(15,23,42,0.12)] dark:shadow-none'
      >
        <div className='space-y-3'>
          <div className='border-b1 text-text-primary border-b pb-3 text-[14px] font-medium'>
            {t('page.modelExperience.parameters.title')}
          </div>
          <ParameterRow
            label='temperature'
            value={currentValue.temperature}
            min={0}
            max={1}
            step={0.1}
            tooltip={t('page.modelExperience.parameters.temperatureTooltip')}
            hoveredKey={hoveredKey}
            onHoverChange={setHoveredKey}
            paramKey='temperature'
            onValueChange={(next) => updateValue({ temperature: next })}
          />
          <ParameterRow
            label='top_p'
            value={currentValue.topP}
            min={0}
            max={1}
            step={0.1}
            tooltip={t('page.modelExperience.parameters.topPTooltip')}
            hoveredKey={hoveredKey}
            onHoverChange={setHoveredKey}
            paramKey='topP'
            onValueChange={(next) => updateValue({ topP: next })}
          />
          <ParameterRow
            label='max_tokens'
            value={currentValue.maxTokens}
            min={1}
            max={8192}
            step={1}
            tooltip={t('page.modelExperience.parameters.maxTokensTooltip')}
            hoveredKey={hoveredKey}
            onHoverChange={setHoveredKey}
            paramKey='maxTokens'
            onValueChange={(next) =>
              updateValue(
                Math.round(next)
                  ? { maxTokens: Math.round(next) }
                  : { maxTokens: 1 }
              )
            }
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

export function ModelExperienceFrame({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className='bg-background absolute inset-0 z-0 flex flex-col overflow-hidden p-[12px_15px] md:rounded-xl xl:p-6'>
      {/* 模拟顶部的背景图片装饰 - 保持界面的轻微渐变感 */}
      <div
        className='pointer-events-none absolute top-0 right-[0px] h-[223px] w-[482px] dark:opacity-20'
        style={{
          backgroundImage: `url(${bgImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'top right',
          backgroundRepeat: 'no-repeat',
        }}
      />
      <div className='relative z-10 flex min-h-0 flex-1 flex-col'>
        {children}
      </div>
    </div>
  )
}

type VisionAspectRatioOption = {
  value: string
  label: string
}

type VisionStyleOption = {
  value: string
  label: string
}

const VISION_ASPECT_RATIO_OPTIONS: VisionAspectRatioOption[] = [
  { value: '1:1', label: '1:1 正方形，头像' },
  { value: '2:3', label: '2:3 社交媒体，自拍' },
  { value: '3:4', label: '3:4 经典比例，拍照' },
  { value: '4:3', label: '4:3 文章配图，插画' },
  { value: '9:16', label: '9:16 手机壁纸，人像' },
  { value: '16:9', label: '16:9 桌面壁纸，风景' },
]

const VISION_STYLE_OPTIONS: VisionStyleOption[] = [
  { value: 'photography', label: '人像摄影' },
  { value: 'cinematic', label: '电影写真' },
  { value: 'chinese', label: '中国风' },
  { value: 'anime', label: '动漫' },
  { value: 'render', label: '3D渲染' },
  { value: 'cyberpunk', label: '赛博朋克' },
  { value: 'cg', label: 'CG动画' },
  { value: 'ink', label: '水墨画' },
  { value: 'oil', label: '油画' },
  { value: 'classical', label: '古典' },
  { value: 'watercolor', label: '水彩画' },
  { value: 'cartoon', label: '卡通' },
]

const VISION_TOOL_BUTTON_CLASSNAME =
  'inline-flex h-8 items-center rounded-[8px] border border-b1 bg-background dark:bg-layout px-3 text-[13px] leading-none text-text-regular transition-colors hover:border-[#C9D2FF] hover:bg-[#F7F8FF] dark:hover:bg-[#253252] hover:text-[#4F66FF]'

const VISION_TOOL_BUTTON_ACTIVE_CLASSNAME =
  'border-[#C9D2FF] bg-[#F7F8FF] dark:bg-[#253252] text-[#4F66FF]'

function VisionToolButton({
  active = false,
  children,
}: {
  active?: boolean
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        VISION_TOOL_BUTTON_CLASSNAME,
        active && VISION_TOOL_BUTTON_ACTIVE_CLASSNAME
      )}
    >
      {children}
    </span>
  )
}

function VisionToolPanelTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className='text-text-primary mb-3 text-[14px] font-medium'>
      {children}
    </div>
  )
}

function VisionToolCheck({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        'flex size-4 items-center justify-center rounded-full border text-[10px] leading-none transition-colors',
        checked
          ? 'border-[#5252ff] bg-[#5252ff] text-white'
          : 'border-b1 bg-background dark:bg-layout text-transparent'
      )}
    >
      ✓
    </span>
  )
}

function VisionToolStyleCheck({ checked }: { checked: boolean }) {
  if (!checked) return <span className='size-4' />

  return <span className='text-[12px] text-[#5252ff]'>✓</span>
}
function VisionComposerTools({
  visionMode,
  attachmentPanelOpen,
  onOpenAttachmentPanel,
  visionAspectRatio,
  onVisionAspectRatioChange,
  visionStyle,
  onVisionStyleChange,
}: {
  visionMode?: VisionExperienceMode
  attachmentPanelOpen?: boolean
  onOpenAttachmentPanel?: () => void
  visionAspectRatio: string
  onVisionAspectRatioChange: (value: string) => void
  visionStyle: string
  onVisionStyleChange: (value: string) => void
}) {
  const { t } = useTranslation()
  if (visionMode !== 'text-to-image') return null

  const currentRatio =
    VISION_ASPECT_RATIO_OPTIONS.find(
      (item) => item.value === visionAspectRatio
    ) ?? VISION_ASPECT_RATIO_OPTIONS[0]
  const currentStyle =
    VISION_STYLE_OPTIONS.find((item) => item.value === visionStyle) ??
    VISION_STYLE_OPTIONS[0]

  return (
    <>
      <Button
        type='button'
        variant={attachmentPanelOpen ? 'secondary' : 'outline'}
        size='sm'
        onClick={onOpenAttachmentPanel}
        className='border-0 bg-transparent p-0 hover:bg-transparent'
      >
        <VisionToolButton active={attachmentPanelOpen}>
          {t('page.modelExperience.visionTools.reference')}
        </VisionToolButton>
      </Button>

      <Popover>
        <PopoverTrigger asChild>
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='border-0 bg-transparent p-0 hover:bg-transparent'
          >
            <VisionToolButton>
              {t('page.modelExperience.visionTools.aspectRatio')}
            </VisionToolButton>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align='start'
          sideOffset={8}
          className='border-b1 bg-background dark:bg-layout w-[280px] rounded-[12px] border p-3 shadow-[0px_10px_30px_0px_rgba(15,23,42,0.12)] dark:shadow-none'
        >
          <VisionToolPanelTitle>
            {t('page.modelExperience.visionTools.aspectRatio')}
          </VisionToolPanelTitle>
          <div className='space-y-1'>
            {VISION_ASPECT_RATIO_OPTIONS.map((option) => {
              const checked = option.value === currentRatio.value
              return (
                <button
                  key={option.value}
                  type='button'
                  className='text-text-primary flex w-full items-center gap-3 rounded-[8px] px-2 py-2 text-left text-[12px] transition-colors hover:bg-[#f6f8fc] dark:hover:bg-[#253252]'
                  onClick={() => onVisionAspectRatioChange(option.value)}
                >
                  <VisionToolCheck checked={checked} />
                  <span>{option.label}</span>
                </button>
              )
            })}
          </div>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='border-0 bg-transparent p-0 hover:bg-transparent'
          >
            <VisionToolButton>
              {t('page.modelExperience.visionTools.style')}
            </VisionToolButton>
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align='start'
          sideOffset={8}
          className='border-b1 bg-background dark:bg-layout w-[220px] rounded-[12px] border p-3 shadow-[0px_10px_30px_0px_rgba(15,23,42,0.12)] dark:shadow-none'
        >
          <VisionToolPanelTitle>
            {t('page.modelExperience.visionTools.style')}
          </VisionToolPanelTitle>
          <div className='max-h-[360px] space-y-1 overflow-auto'>
            {VISION_STYLE_OPTIONS.map((option) => {
              const checked = option.value === currentStyle.value
              return (
                <button
                  key={option.value}
                  type='button'
                  className={cn(
                    'flex w-full items-center justify-between rounded-[8px] px-2 py-2 text-left text-[14px] transition-colors',
                    checked
                      ? 'bg-[#f2f5ff] text-[#5252ff] dark:bg-[#253252]'
                      : 'text-text-primary hover:bg-[#f6f8fc] dark:hover:bg-[#253252]'
                  )}
                  onClick={() => onVisionStyleChange(option.value)}
                >
                  <span>{option.label}</span>
                  <VisionToolStyleCheck checked={checked} />
                </button>
              )
            })}
          </div>
        </PopoverContent>
      </Popover>
    </>
  )
}

type ModelExperienceChatSceneProps = {
  title: string
  prompt: string
  onPromptChange: (value: string) => void
  onSend: () => void
  historyItems: ChatPlaygroundHistoryItem[]
  composerActions: ChatPlaygroundComposerAction[]
  messages: ChatPlaygroundMessage[]
  hasMoreMessages?: boolean
  loadingMoreMessages?: boolean
  onLoadMoreMessages?: () => void
  modes?: ChatPlaygroundMode[]
  modelName?: string
  modelId?: string
  modelOptions?: ModelExperienceAvailableModel[]
  modelLoading?: boolean
  onModelChange?: (model: ModelExperienceAvailableModel) => void
  headerTrailing?: React.ReactNode
  submitDisabled?: boolean
  isStreaming?: boolean
  sessionSwitching?: boolean
  modelSwitching?: boolean
  paramUpdating?: boolean
  onStop?: () => void
  onCreateConversation?: () => void
  renderHistoryItem?: (item: ChatPlaygroundHistoryItem) => React.ReactNode
  onRenameSession?: (
    sessionId: string,
    nextName: string
  ) => boolean | Promise<boolean>
  onDeleteSession?: (sessionId: string) => boolean | Promise<boolean>
  visionMode?: VisionExperienceMode
  visionAspectRatio?: string
  onVisionAspectRatioChange?: (value: string) => void
  visionStyle?: string
  onVisionStyleChange?: (value: string) => void
  attachmentPanelOpen?: boolean
  attachmentFiles?: File[]
  attachmentUploadStatuses?: Record<string, AttachmentUploadStatus | undefined>
  onOpenAttachmentPanel?: () => void
  onCloseAttachmentPanel?: () => void
  onAddAttachmentFiles?: (files: File[]) => void
  onRemoveAttachmentFile?: (index: number) => void
}

export function ModelExperienceChatScene({
  title,
  prompt,
  onPromptChange,
  onSend,
  historyItems,
  composerActions,
  messages,
  hasMoreMessages = false,
  loadingMoreMessages = false,
  onLoadMoreMessages,
  modes,
  modelName = '',
  modelId,
  modelOptions = [],
  modelLoading = false,
  onModelChange,
  headerTrailing,
  submitDisabled = false,
  isStreaming = false,
  sessionSwitching = false,
  modelSwitching = false,
  paramUpdating = false,
  onStop,
  onCreateConversation,
  renderHistoryItem,
  onRenameSession,
  onDeleteSession,
  visionMode,
  visionAspectRatio = '1:1',
  onVisionAspectRatioChange,
  visionStyle = 'photography',
  onVisionStyleChange,
  attachmentPanelOpen = false,
  attachmentFiles = [],
  attachmentUploadStatuses = {},
  onOpenAttachmentPanel,
  onCloseAttachmentPanel,
  onAddAttachmentFiles,
  onRemoveAttachmentFile,
}: ModelExperienceChatSceneProps) {
  const { t } = useTranslation()
  const historyItemRenderer =
    renderHistoryItem ??
    ((item: ChatPlaygroundHistoryItem) => (
      <ModelExperienceHistoryItem
        item={item}
        onRenameSession={onRenameSession}
        onDeleteSession={onDeleteSession}
      />
    ))

  return (
    <ChatPlayground
      title={title}
      modes={modes}
      historyItems={historyItems}
      createConversationLabel={t(
        'page.modelExperience.history.newConversation'
      )}
      onCreateConversation={onCreateConversation}
      renderHistoryItem={historyItemRenderer}
      headerLabel={t('page.modelExperience.header.experienceModel')}
      modelName={modelName}
      modelIcon={<ModelBadgeIcon />}
      modelControl={
        <div className='flex min-w-0 items-center gap-4'>
          <div className='flex min-w-0 items-center'>
            <div className='mr-2 shrink-0'>
              <ModelBadgeIcon />
            </div>
            <ModelExperienceModelPicker
              value={modelId}
              label={modelName}
              options={modelOptions}
              loading={modelLoading}
              switching={modelSwitching}
              onChange={onModelChange}
            />
          </div>
          {headerTrailing ? (
            <div className='flex shrink-0 items-center gap-4'>
              <div className='bg-border h-5 w-px shrink-0' />
              {headerTrailing}
            </div>
          ) : null}
        </div>
      }
      headerTrailing={null}
      status={<StatusBadge isStreaming={isStreaming} />}
      messages={messages}
      hasMoreMessages={hasMoreMessages}
      loadingMoreMessages={loadingMoreMessages}
      onLoadMoreMessages={onLoadMoreMessages}
      emptyState={
        <ModelExperienceEmptyState
          title={title}
          hasModes={Boolean(modes?.length)}
        />
      }
      prompt={prompt}
      onPromptChange={onPromptChange}
      onSend={onSend}
      promptPlaceholder={t('page.modelExperience.composer.promptPlaceholder')}
      composerActions={visionMode ? [] : composerActions}
      attachmentLabel={
        visionMode === 'image-understanding'
          ? t('page.modelExperience.visionTools.imageUpload')
          : t('page.modelExperience.attachment.label')
      }
      onAttachmentClick={onOpenAttachmentPanel}
      composerLeading={
        <AttachmentPreviewPanel
          open={attachmentPanelOpen}
          files={attachmentFiles}
          imageOnly={Boolean(visionMode)}
          uploadStatuses={attachmentUploadStatuses}
          onClose={onCloseAttachmentPanel}
          onPickFiles={onAddAttachmentFiles}
          onRemoveFile={onRemoveAttachmentFile}
        />
      }
      composerFooterStart={
        <VisionComposerTools
          visionMode={visionMode}
          attachmentPanelOpen={attachmentPanelOpen}
          onOpenAttachmentPanel={onOpenAttachmentPanel}
          visionAspectRatio={visionAspectRatio}
          onVisionAspectRatioChange={(value) =>
            onVisionAspectRatioChange?.(value)
          }
          visionStyle={visionStyle}
          onVisionStyleChange={(value) => onVisionStyleChange?.(value)}
        />
      }
      composerFooterEnd={null}
      composerSendAction={
        isStreaming ? (
          <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            onClick={onStop}
            className='flex size-7 items-center justify-center rounded-full border-0 bg-transparent p-0 text-[#165dff] transition-colors hover:opacity-90'
          >
            <Pause className='size-4' strokeWidth={2.2} />
          </Button>
        ) : undefined
      }
      submitDisabled={submitDisabled}
      sessionSwitching={sessionSwitching}
      modelSwitching={modelSwitching}
      paramUpdating={paramUpdating}
      layout={{
        historyWidth: 196,
        composerMinHeight: 30,
      }}
      classNames={{
        floatingActionContainer: 'px-4',
        composerCard: 'px-4 py-3',
        composerTextarea: 'min-h-[30px]',
      }}
      className='h-full'
    />
  )
}
