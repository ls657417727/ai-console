import { useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { locationContext } from '@/contexts/locationContext'
import { cn, Spinner } from '@gce/ui'
import { LogOut, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import SvgIcon from '@/components/common/svg-icon'
import ChatInputPanel, {
  inputButtonClassName,
  type OperateItemType,
} from '@/components/conversation/chat-input-panel'
import {
  useChatFileUpload,
  type UploadedFileRef,
} from '../hooks/useChatFileUpload'
import GuideQuestions from './GuideQuestions'

export type ChatInputCapability =
  | 'deepThinking'
  | 'webSearch'
  | 'fileUpload'
  | 'multiTurn'
  | 'voice_input'

export type ChatInputInteractionConfig = {
  deepThinking?: boolean
  webSearch?: boolean
  fileUpload?: boolean
  multiTurn?: boolean
  voice_input?: boolean
}

export type ChatInputSendOptions = {
  interactionConfig?: ChatInputInteractionConfig
}

type ChatInputOverrideRequest = {
  requestId: number
  value: string
}

type ChatInputProps = {
  disabled: boolean
  placeholder: string
  flowId?: number
  flowType?: number
  guideQuestions?: string[]
  onGuideSelect?: (question: string) => void
  allowUpload?: boolean
  uploadAccepts?: string
  interactionState?: ChatInputInteractionConfig
  onInteractionStateChange?: (value: ChatInputInteractionConfig) => void
  interactionConfig?: ChatInputCapability[]
  disableCapabilitySwitch?: boolean
  onSend: (
    value: string,
    files?: UploadedFileRef[],
    options?: ChatInputSendOptions
  ) => void
  showStop?: boolean
  stopDisabled?: boolean
  onStop?: () => void
  inputForm?: ReactNode
  onNewChat?: () => void
  inputOverrideRequest?: ChatInputOverrideRequest | null
  showQuickActions?: boolean
  highlightKey?: number
}

export default function ChatInput({
  disabled,
  placeholder,
  guideQuestions = [],
  onGuideSelect,
  allowUpload = false,
  uploadAccepts = '*',
  interactionState,
  onInteractionStateChange,
  interactionConfig = [],
  disableCapabilitySwitch = false,
  onSend,
  showStop = false,
  stopDisabled = false,
  onStop,
  inputForm,
  onNewChat,
  inputOverrideRequest = null,
  showQuickActions = true,
  highlightKey,
  flowType,
  flowId,
}: ChatInputProps) {
  const { t } = useTranslation()
  const { appConfig } = useContext(locationContext)
  const [value, setValue] = useState('')
  const [isVoiceTranscribing, setIsVoiceTranscribing] = useState(false)
  const inputDisabled = disabled
  const nav = useNavigate()
  const {
    attachmentDrafts,
    uploading,
    uploadedFiles,
    addFiles,
    clear,
    removeAttachmentDraft,
    retryAttachmentDraft,
  } = useChatFileUpload(uploadAccepts, inputDisabled)

  useEffect(() => {
    if (inputDisabled) {
      clear()
    }
  }, [clear, inputDisabled])

  useEffect(() => {
    if (!inputOverrideRequest) return
    setValue(inputOverrideRequest.value)
  }, [inputOverrideRequest])

  const canSend = useMemo(
    () => Boolean(value.trim() || uploadedFiles.length > 0),
    [uploadedFiles.length, value]
  )

  const interactionSet = useMemo(
    () => new Set(interactionConfig),
    [interactionConfig]
  )
  const currentInteractionState = useMemo<Required<ChatInputInteractionConfig>>(
    () => ({
      deepThinking: interactionState?.deepThinking ?? true,
      webSearch: interactionState?.webSearch ?? false,
      fileUpload: interactionState?.fileUpload ?? allowUpload,
      multiTurn: interactionState?.multiTurn ?? true,
      voice_input: interactionState?.voice_input ?? true,
    }),
    [allowUpload, interactionState]
  )
  const capabilitySwitchDisabled =
    disableCapabilitySwitch || inputDisabled || uploading || isVoiceTranscribing

  const buildSendOptions = (): ChatInputSendOptions => {
    const nextInteraction: ChatInputInteractionConfig = {}
    if (interactionSet.has('deepThinking')) {
      nextInteraction.deepThinking = currentInteractionState.deepThinking
    }
    if (interactionSet.has('webSearch')) {
      nextInteraction.webSearch = currentInteractionState.webSearch
    }
    if (interactionSet.has('multiTurn')) {
      nextInteraction.multiTurn = currentInteractionState.multiTurn
    }
    if (interactionSet.has('voice_input')) {
      nextInteraction.voice_input = currentInteractionState.voice_input
    }
    if (interactionSet.has('fileUpload')) {
      nextInteraction.fileUpload = currentInteractionState.fileUpload
    }

    return {
      interactionConfig:
        Object.keys(nextInteraction).length > 0 ? nextInteraction : undefined,
    }
  }

  const handleSend = () => {
    if (inputDisabled || uploading || isVoiceTranscribing || showStop) return
    if (!canSend) return

    onSend(value, uploadedFiles, buildSendOptions())
    setValue('')
    clear()
  }

  const panelInteractionConfig = useMemo<OperateItemType[]>(() => {
    const next = new Set<OperateItemType>()
    if (interactionSet.has('deepThinking')) {
      next.add('deepThinking')
    }
    if (interactionSet.has('webSearch')) next.add('webSearch')
    if (interactionSet.has('multiTurn')) next.add('multiTurn')
    if (interactionSet.has('voice_input')) next.add('voiceInput')
    if (interactionSet.has('fileUpload')) next.add('fileUpload')
    return Array.from(next)
  }, [interactionSet])

  const statusMessage =
    uploading || isVoiceTranscribing ? (
      <span className='inline-flex items-center gap-1'>
        <Spinner className='size-3.5' />
        {uploading
          ? t('page.workspace.input.uploadingFile')
          : t('page.workspace.input.voiceTranscribing')}
      </span>
    ) : null

  return (
    <div className='w-full'>
      {inputForm ? <div className='mb-4'>{inputForm}</div> : null}
      {/* <GuideQuestions
        questions={guideQuestions ?? []}
        disabled={disabled}
        onSelect={(q: any) => {
          if (disabled) return
          if (onGuideSelect) {
            onGuideSelect(q)
            return
          }
          setValue(q)
        }}
      /> */}
      {showQuickActions ? (
        <div className='mb-[10px] flex gap-4'>
          <button
            type='button'
            className={cn(inputButtonClassName(false), 'bg-background border')}
            onClick={() => {
              nav({
                to: '/agent-square',
              })
            }}
          >
            <LogOut className='text-text-regular size-5' />

            {t('page.workspace.input.out')}
          </button>
          <button
            type='button'
            className={inputButtonClassName(true)}
            onClick={() => {
              setValue('')
              if (onNewChat) {
                onNewChat()
                return
              }
              nav({
                to: '/agent-chat',
                search: {
                  type: flowType,
                  agentId: flowId,
                },
              })
            }}
          >
            <Plus className='size-5' />
            {t('page.workspace.input.new')}
          </button>
        </div>
      ) : null}

      <ChatInputPanel
        models={[]}
        selectedModelId={1}
        inputValue={value}
        attachmentDrafts={attachmentDrafts}
        searchEnabled={currentInteractionState.webSearch}
        knowledgeEnabled={false}
        deepThinkingEnabled={currentInteractionState.deepThinking}
        sending={showStop}
        uploadingAttachments={uploading}
        canSend={canSend}
        disabled={inputDisabled}
        disableCapabilitySwitch={capabilitySwitchDisabled}
        setInputValue={setValue}
        setSelectedModelId={() => {}}
        setSearchEnabled={(next) =>
          onInteractionStateChange?.({
            ...currentInteractionState,
            webSearch: next,
          })
        }
        setKnowledgeEnabled={() => {}}
        setDeepThinkingEnabled={(next) =>
          onInteractionStateChange?.({
            ...currentInteractionState,
            deepThinking: next,
          })
        }
        addAttachmentFiles={addFiles}
        removeAttachmentDraft={removeAttachmentDraft}
        retryAttachmentDraft={retryAttachmentDraft}
        clearAttachmentDrafts={clear}
        sendMessage={handleSend}
        stopGenerating={onStop || (() => {})}
        stopDisabled={stopDisabled}
        placeholder={placeholder}
        requireModelSelection={false}
        showDialogTips={Boolean(appConfig.dialogTips)}
        interactionConfig={panelInteractionConfig}
        highlightKey={highlightKey}
      />
    </div>
  )
}
