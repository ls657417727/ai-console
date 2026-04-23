import { useContext, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCw } from 'lucide-react'
import { Textarea } from '@gce/ui'
import { locationContext } from '@/contexts/locationContext'
import sendIcon from '@/assets/imgs/send-icon.png'
import { useToast } from '@/hooks/use-toast'
import { VoiceInputButton } from '@/components/voice/VoiceInputButton'
import ChatAttachmentPreview from '@/components/common/chat-attachment-preview'
import { useVoiceTranscription } from '@/hooks/useVoiceTranscription'
import { assistantAppShareSpeechToText } from '@/features/space/build/assistant/assistant-chat-media'
import {
  useChatFileUpload,
  type AssistantPayloadMode,
  type UploadedFileRef,
  type UploadMode,
} from '../hooks/useChatFileUpload'
import { PaperclipIcon, StopIcon } from '@phosphor-icons/react'

type ChatInputProps = {
  disabled: boolean
  placeholder: string
  allowUpload?: boolean
  allowVoiceInput?: boolean
  uploadMode?: UploadMode
  assistantPayloadMode?: AssistantPayloadMode
  uploadAccepts?: string
  onSend: (value: string, files?: UploadedFileRef[]) => void
  showStop?: boolean
  stopDisabled?: boolean
  onStop?: () => void
  showRestart?: boolean
  restartDisabled?: boolean
  onRestart?: () => void
  inputForm?: React.ReactNode
}

export default function ChatInput({
  disabled,
  placeholder,
  allowUpload = false,
  allowVoiceInput = false,
  uploadMode = 'flow',
  assistantPayloadMode = 'default',
  uploadAccepts = '*',
  onSend,
  showStop = false,
  stopDisabled = false,
  onStop,
  showRestart = false,
  restartDisabled = false,
  onRestart,
  inputForm,
}: ChatInputProps) {
  const { t } = useTranslation('flow')
  const { toast } = useToast()
  const { appConfig } = useContext(locationContext)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const [value, setValue] = useState('')
  const [attachmentPanelOpen, setAttachmentPanelOpen] = useState(false)

  const {
    files,
    uploading,
    uploadedFiles,
    fileInputRef,
    handleFileChange,
    openFileDialog,
    removeFile,
    clear,
  } = useChatFileUpload(uploadAccepts, disabled, uploadMode, assistantPayloadMode)

  useEffect(() => {
    if (disabled) {
      clear()
      setAttachmentPanelOpen(false)
    }
  }, [clear, disabled])

  useEffect(() => {
    if (files.length > 0) {
      setAttachmentPanelOpen(true)
    }
  }, [files.length])

  const appendVoiceText = (text: string) => {
    setValue((prev) => (prev.trim() ? `${prev.trim()}\n${text}` : text))
    inputRef.current?.focus()
  }

  const { recording, voiceProcessing, handleVoiceButtonClick } = useVoiceTranscription({
    enabled: allowVoiceInput,
    disabled: disabled || uploading,
    transcribe:
      uploadMode === 'assistant' && assistantPayloadMode === 'app_share'
        ? assistantAppShareSpeechToText
        : undefined,
    onText: appendVoiceText,
    onError: (code) => {
      if (code === 'unsupported') {
        toast.error('当前浏览器不支持语音输入')
        return
      }
      if (code === 'permission') {
        toast.error('未获取到麦克风权限')
        return
      }
      if (code === 'record_failed') {
        toast.error('语音录制失败，请重试')
        return
      }
      toast.error('语音识别失败，请重试')
    },
  })

  const handleSend = () => {
    if (disabled || uploading || voiceProcessing || recording) return
    if (!value.trim() && uploadedFiles.length === 0) return
    onSend(value, uploadedFiles)
    setValue('')
    clear()
    setAttachmentPanelOpen(false)
  }

  const showUploadButton = allowUpload && !disabled
  const showVoiceButton = allowVoiceInput && !disabled
  const inputPaddingClass = showUploadButton && showVoiceButton
    ? 'pr-44'
    : showUploadButton
      ? 'pr-36'
      : showVoiceButton
        ? 'pr-24'
        : 'pr-16'
  const hasInputForm = Boolean(inputForm)

  return (
    <div className="relative w-full pt-4 px-[2px]">
      {inputForm && <div className="mb-4">{inputForm}</div>}
      {showRestart && (
        <div className="mt-3 mb-3 flex justify-center">
          <button
            type="button"
            className="flex items-center gap-2 rounded-full border border-[#CBD5FF] dark:border-white/15 bg-white px-4 py-2 text-xs text-[#1F6CFF] dark:text-white dark:bg-input/30 disabled:opacity-40"
            disabled={restartDisabled}
            onClick={onRestart}
          >
            <RefreshCw size={14} />
            {t('chat.runNewWorkflow')}
          </button>
        </div>
      )}

      {!hasInputForm && (
        <div className="relative px-2">
          {allowUpload && (
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={uploadAccepts}
              onChange={handleFileChange}
              className="hidden"
            />
          )}
          {showUploadButton && (
            <ChatAttachmentPreview
              open={attachmentPanelOpen}
              title={t('chat.uploadAttachment')}
              files={files}
              parsingLabel={t('chat.fileParsingShort')}
              uploadingLabel={t('chat.uploadingShort')}
              emptyHint={t('chat.uploadAttachmentHint')}
              onClose={() => setAttachmentPanelOpen(false)}
              onPick={openFileDialog}
              onRemove={(file) => removeFile(file.id)}
              className="absolute bottom-full left-0 right-0 z-20"
            />
          )}
          <Textarea
            ref={inputRef}
            rows={1}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={placeholder}
            className={`focus-visible:ring-0 disabled:bg-input/30 transition min-h-[56px] resize-none rounded-lg border border-black/10 px-4 py-4 text-sm  ${inputPaddingClass}`}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                handleSend()
              }
            }}
          />
          <div className="absolute right-4 top-[calc(50%-16px)] flex items-center gap-2">
            {showUploadButton && (
              <button
                type="button"
                className="inline-flex h-8 items-center gap-1 rounded-full border border-black/10 px-3 text-xs text-[#374151] transition-colors hover:border-[#b9c8ff] hover:bg-[#eef3ff] hover:text-[#1F6CFF] dark:border-white/15 dark:text-white/80 dark:hover:bg-white/5 dark:hover:text-white"
                disabled={disabled || uploading || voiceProcessing}
                onClick={() => setAttachmentPanelOpen(true)}
                aria-label={t('chat.uploadAttachment')}
                title={t('chat.uploadAttachment')}
              >
                <PaperclipIcon size={20} weight="duotone" />
                <span>{t('chat.attachment')}</span>
              </button>
            )}
            {showVoiceButton && (
              <VoiceInputButton
                className="flex h-6 w-6 text-[#6B7280] dark:text-white/70 hover:text-[#1F6CFF] hover:bg-none dark:hover:text-white"
                recording={recording}
                voiceProcessing={voiceProcessing}
                disabled={disabled || uploading || voiceProcessing}
                onClick={handleVoiceButtonClick}
              />
            )}
            {showStop ? (
              <button
                type="button"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-black/80 dark:bg-white/20 disabled:opacity-40 hover:scale-105 transition-all"
                disabled={stopDisabled}
                onClick={onStop}
              >
                <StopIcon size={12} color='#fff' weight="fill" />
              </button>
            ) : (
              <button
                type="button"
                className="flex h-6 w-6 items-center justify-center rounded-full text-white disabled:opacity-40"
                disabled={disabled || uploading || voiceProcessing || recording}
                onClick={handleSend}
              >
                <img src={sendIcon} alt={t('chat.send')} className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>
      )}

      <p className="mt-3 text-center text-xs text-[#9CA3AF] dark:text-white/50">
        {appConfig.dialogTips}
      </p>
    </div>
  )
}
