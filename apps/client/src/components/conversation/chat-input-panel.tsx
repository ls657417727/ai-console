import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react'
import appConfig from '@/config/app'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@gce/ui'
import { Square } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/auth-provider'
import EmptyComp from '@/components/common/empty-comp'
import SvgIcon from '@/components/common/svg-icon'
import type {
  WorkspaceAssistantModel,
  WorkspaceAttachmentDraft,
} from '@/features/workspace/types'
import {
  AttachmentDraftList,
  AttachmentUploadButton,
} from './attachment-upload'
import VoiceInputButton from './voice-input-button'

export type OperateItemType =
  | 'model'
  | 'deepThinking'
  | 'webSearch'
  | 'fileUpload'
  | 'multiTurn'
  | 'voiceInput'

type ChatInputPanelProps = {
  models: WorkspaceAssistantModel[]
  selectedModelId: number | null
  inputValue: string
  attachmentDrafts: WorkspaceAttachmentDraft[]
  searchEnabled: boolean
  knowledgeEnabled: boolean
  deepThinkingEnabled: boolean
  sending: boolean
  uploadingAttachments: boolean
  canSend: boolean
  disabled?: boolean
  disableCapabilitySwitch: boolean
  setInputValue: (value: string) => void
  setSelectedModelId: (value: number | null) => void
  setSearchEnabled: (value: boolean) => void
  setKnowledgeEnabled: (value: boolean) => void
  setDeepThinkingEnabled: (value: boolean) => void
  addAttachmentFiles: (files: File[] | FileList) => void
  removeAttachmentDraft: (id: string) => void
  retryAttachmentDraft: (id: string) => void
  clearAttachmentDrafts: () => void
  sendMessage: () => void
  stopGenerating: () => void
  stopDisabled?: boolean
  placeholder?: string
  requireModelSelection?: boolean
  showDialogTips?: boolean
  highlightKey?: number
  /**
   *  model	是否开启模型选择
   *  deepThinking	是否开启深度思考
   *  webSearch	是否开启联网搜索
   *  fileUpload	是否支持上传文件
   *  multiTurn	是否支持多轮对话
   *  voiceInput	是否支持语音输入
   */
  interactionConfig?: OperateItemType[]
}
/**AI对话框里面的操作按钮样式 */
export const inputButtonClassName = (active: boolean) =>
  cn(
    'inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap dark:bg-muted rounded-[4px] px-4 py-[6px] text-sm  transition-colors disabled:cursor-not-allowed disabled:opacity-60',
    active
      ? 'bg-[#E5EDFA] text-primary hover:bg-[#E1EDFA] '
      : ' bg-[#F6F8FA] text-text-primary  hover:bg-[#E5EDFA]'
  )

const hasTransferFiles = (event: DragEvent<HTMLDivElement>) =>
  Array.from(event.dataTransfer?.types || []).includes('Files')
// ChatInputPanel: 负责渲染 Chat Input Panel 相关界面与交互。
export default function ChatInputPanel({
  models,
  selectedModelId,
  inputValue,
  attachmentDrafts,
  searchEnabled,
  knowledgeEnabled,
  deepThinkingEnabled,
  sending,
  uploadingAttachments,
  canSend,
  disabled = false,
  disableCapabilitySwitch,
  setInputValue,
  setSelectedModelId,
  setSearchEnabled,
  setKnowledgeEnabled,
  setDeepThinkingEnabled,
  addAttachmentFiles,
  removeAttachmentDraft,
  retryAttachmentDraft,
  clearAttachmentDrafts,
  sendMessage,
  stopGenerating,
  stopDisabled = false,
  placeholder,
  requireModelSelection = true,
  showDialogTips = true,
  highlightKey = 0,
  interactionConfig = [
    'model',
    'deepThinking',
    'webSearch',
    'fileUpload',
    'multiTurn',
    'voiceInput',
  ],
}: ChatInputPanelProps) {
  const { aiPortalConfig } = useAuth()
  const { t } = useTranslation()
  const [isVoiceTranscribing, setIsVoiceTranscribing] = useState(false)
  const [isDragActive, setIsDragActive] = useState(false)
  const [highlightActive, setHighlightActive] = useState(false)
  const dragEnterCounterRef = useRef(0)
  const canUploadFiles = interactionConfig.includes('fileUpload')
  const uploadDisabled = sending || disabled

  useEffect(() => {
    if (!highlightKey || disabled) {
      setHighlightActive(false)
      return
    }

    setHighlightActive(true)
    const timer = window.setTimeout(() => {
      setHighlightActive(false)
    }, 2500)

    return () => window.clearTimeout(timer)
  }, [disabled, highlightKey])

  // 文件拖拽上传仅在开启 fileUpload 能力且输入区可操作时生效。
  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!canUploadFiles || uploadDisabled || !hasTransferFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    dragEnterCounterRef.current += 1
    setIsDragActive(true)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!canUploadFiles || uploadDisabled || !hasTransferFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'copy'
    if (!isDragActive) {
      setIsDragActive(true)
    }
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!canUploadFiles || uploadDisabled || !hasTransferFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    dragEnterCounterRef.current = Math.max(0, dragEnterCounterRef.current - 1)
    if (dragEnterCounterRef.current === 0) {
      setIsDragActive(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!canUploadFiles || uploadDisabled || !hasTransferFiles(event)) return
    event.preventDefault()
    event.stopPropagation()
    dragEnterCounterRef.current = 0
    setIsDragActive(false)

    const files = Array.from(event.dataTransfer.files || [])
    if (files.length) {
      addAttachmentFiles(files)
    }
  }

  return (
    <>
      <div
        className={cn(
          'relative overflow-hidden rounded-[8px] border border-[#D7DAEA] p-px shadow-none transition-all duration-300 focus-within:border-[#696AF7] hover:border-[#696AF7] focus-within:shadow-[0_2px_12px_0_rgba(27,77,187,0.16)] dark:border-[b1]',
          highlightActive &&
            'border-[#696AF7] shadow-[0_2px_12px_0_rgba(27,77,187,0.16)]'
        )}
      >
        <div
          className={cn(
            'bg-card relative px-4 py-4',
            isDragActive && canUploadFiles && !uploadDisabled && 'bg-[#F7F8FF]'
          )}
          onDragEnter={handleDragEnter}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {isDragActive && canUploadFiles && !uploadDisabled ? (
            <div className='pointer-events-none absolute inset-2 z-20 flex items-center justify-center rounded-[8px] border border-dashed border-[#696AF7] bg-[#F7F8FF]/95 text-sm text-[#5252FF]'>
              {uploadingAttachments
                ? t('page.workspace.input.uploadingFile')
                : t('uploadFile.dropFileHere')}
            </div>
          ) : null}
          <AttachmentDraftList
            attachmentDrafts={attachmentDrafts}
            removeAttachmentDraft={removeAttachmentDraft}
            retryAttachmentDraft={retryAttachmentDraft}
            clearAttachmentDrafts={clearAttachmentDrafts}
          />

          <Textarea
            value={inputValue}
            disabled={disabled}
            placeholder={placeholder ?? aiPortalConfig?.inputPlaceholder}
            className='rd-0! max-h-80 min-h-16 resize-none rounded-none border-0 bg-transparent! px-0 py-0 text-base shadow-none focus-visible:ring-0'
            onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
              setInputValue(event.target.value)
            }
            onPaste={(event: ClipboardEvent<HTMLTextAreaElement>) => {
              const files = Array.from(
                event.clipboardData.files || []
              ) as File[]
              if (files.length) {
                canUploadFiles && addAttachmentFiles(files)
              }
            }}
            onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
              if (event.key !== 'Enter' || event.shiftKey) return
              if (event.nativeEvent.isComposing) return
              event.preventDefault()
              if (canSend) sendMessage()
            }}
          />

          <div className='mt-3 flex flex-wrap items-center justify-between gap-2'>
            <div className='no-scrollbar flex min-w-0 items-center gap-3 overflow-auto'>
              <div className='flex shrink-0 gap-3'>
                {interactionConfig.includes('model') && (
                  <Select
                    disabled={disabled}
                    value={
                      selectedModelId ? String(selectedModelId) : undefined
                    }
                    onValueChange={(value: string) =>
                      setSelectedModelId(Number(value))
                    }
                  >
                    <SelectTrigger className='bg-layout w-auto max-w-[280px] min-w-0 cursor-pointer overflow-hidden rounded-[4px] border-0 px-3 py-[6px] shadow-none focus-visible:border-0 focus-visible:ring-0 data-[state=open]:border-0 data-[state=open]:ring-0'>
                      <div className='flex w-full min-w-10 items-center gap-1.5 truncate text-sm'>
                        {/* deepThinkingEnabled */true ? (
                          <SvgIcon
                            name='workspace-model'
                            className='size-5 shrink-0'
                          />
                        ) : null}
                        <SelectValue
                          placeholder={t(
                            'page.workspace.input.modelPlaceholder'
                          )}
                        />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      {models.map((model) => (
                        <SelectItem
                          key={model.modelId}
                          value={String(model.modelId)}
                          className='max-w-[240px]'
                        >
                          <span className='block truncate'>
                            {model.modelName}
                          </span>
                        </SelectItem>
                      ))}
                      {models.length === 0 && <EmptyComp></EmptyComp>}
                    </SelectContent>
                  </Select>
                )}

                {interactionConfig.includes('deepThinking') && (
                  <button
                    type='button'
                    className={inputButtonClassName(deepThinkingEnabled)}
                    onClick={() => setDeepThinkingEnabled(!deepThinkingEnabled)}
                    disabled={disableCapabilitySwitch || disabled}
                  >
                    <SvgIcon name='deep-seek' size={20} />
                    {t('page.workspace.input.deepThinking')}
                  </button>
                )}

                {interactionConfig.includes('webSearch') && (
                  <button
                    type='button'
                    className={inputButtonClassName(searchEnabled)}
                    onClick={() => setSearchEnabled(!searchEnabled)}
                    disabled={disableCapabilitySwitch || disabled}
                  >
                    <SvgIcon name='global' size={20} />
                    {t('page.workspace.input.webSearch')}
                  </button>
                )}

                {/* <button
                  type='button'
                  className={inputButtonClassName(knowledgeEnabled)}
                  onClick={() => setKnowledgeEnabled(!knowledgeEnabled)}
                  disabled={disableCapabilitySwitch}
                >
                  <BookOpen className='size-5' />
                  {t('menu.knowledge')}
                </button> */}
              </div>
            </div>

            <div className='ml-auto flex shrink-0 items-center gap-4'>
              {canUploadFiles && (
                <AttachmentUploadButton
                  addAttachmentFiles={addAttachmentFiles}
                  disabled={uploadDisabled}
                />
              )}
              {interactionConfig.includes('voiceInput') && (
                <VoiceInputButton
                  disabled={sending || disabled}
                  onTranscribingChange={setIsVoiceTranscribing}
                  onTranscript={(text) => {
                    const base = inputValue.trim()
                    setInputValue(base ? `${base}\n${text}` : text)
                  }}
                />
              )}

              <button
                type='button'
                className='inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-gradient-to-r from-[#6b8fff] to-[#9b7bff] text-white transition disabled:cursor-not-allowed disabled:opacity-60'
                onClick={sending ? stopGenerating : sendMessage}
                disabled={
                  sending
                    ? stopDisabled
                    : disabled ||
                    !canSend ||
                    (requireModelSelection && !selectedModelId) ||
                    isVoiceTranscribing
                }
                title={
                  sending
                    ? t('page.workspace.input.stop')
                    : t('page.workspace.input.send')
                }
              >
                {sending ? (
                  <Square className='size-3.5' />
                ) : (
                  <SvgIcon name='send' size={32} className='!size-8' />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {requireModelSelection && !selectedModelId ? (
        <div className='text-muted-foreground mt-2 flex min-h-5 items-center justify-between text-xs'>
          <span>
            {!selectedModelId
              ? t('page.workspace.input.selectModelFirst')
              : null}
          </span>
        </div>
      ) : null}

      {showDialogTips && appConfig.dialogTips ? (
        <p className='text-muted-foreground pt-1 text-center text-xs'>
          {appConfig.dialogTips}
        </p>
      ) : null}
    </>
  )
}
