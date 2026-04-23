import { useContext, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Textarea } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { ClearIcon } from '@/components/bs-icons/clear'
import { FormIcon } from '@/components/bs-icons/form'
import ChatAttachmentPreview from '@/components/common/chat-attachment-preview'
import { useToast } from '@/hooks/use-toast'
import { locationContext } from '@/contexts/locationContext'
import { cn } from '@/lib/utils'
import { VoiceInputButton } from '@/components/voice/VoiceInputButton'
import { useVoiceTranscription } from '@/hooks/useVoiceTranscription'
import {
  DEFAULT_ASSISTANT_FILE_MIME,
  toAssistantLocalMessageFiles,
  type AssistantUploadFileRef,
} from '@/features/space/build/assistant/ws-payload'
import { uploadAssistantChatFile } from '../../assistant-chat-media'
import { useMessageStore } from './messageStore'
import { PaperclipIcon } from '@phosphor-icons/react'
import sendingSvg from '@/assets/svgs/sending.svg'

export type ChatBeforeSend = (
  action: string,
  msg: string,
  data?: Record<string, unknown>
) => [Record<string, unknown>, string]

type ChatInputProps = {
  clear?: boolean
  form?: boolean
  inputForm?: ReactNode | null
  wsUrl: string
  onBeforSend: ChatBeforeSend
  onClickClear?: () => void
  version?: string
  allowUpload?: boolean
  allowVoiceInput?: boolean
}

type InputLockState = { locked: boolean; reason: string }

type UploadingFile = {
  id: string
  name: string
  size: number
  progress: number
  filePath?: string
  isUploading: boolean
  type: string
  file: File
}

type UploadedFileWithLocalId = AssistantUploadFileRef & {
  localId: string
}

const parseAccepts = (accepts: string) =>
  accepts
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

export default function ChatInput({
  clear = false,
  form = false,
  inputForm,
  wsUrl,
  onBeforSend,
  onClickClear,
  version: _version,
  allowUpload = false,
  allowVoiceInput = false,
}: ChatInputProps) {
  const { toast } = useToast()
  const { t } = useTranslation('flow')
  const { appConfig } = useContext(locationContext)

  const [formShow, setFormShow] = useState(false)
  const [showWhenLocked, setShowWhenLocked] = useState(false)
  const [inputLock, setInputLock] = useState<InputLockState>({ locked: false, reason: '' })
  const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [attachmentPanelOpen, setAttachmentPanelOpen] = useState(false)

  const uploadedFilesRef = useRef<UploadedFileWithLocalId[]>([])
  const removedUploadIdsRef = useRef<Set<string>>(new Set())
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const {
    messages,
    hisMessages,
    chatId,
    createSendMsg,
    createWsMsg,
    updateCurrentMessage,
    destory,
    setShowGuideQuestion,
    finishPendingMessagesOnClose,
  } = useMessageStore()

  const currentChatIdRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const continueRef = useRef(false)

  const [stop, setStop] = useState({ show: false, disable: false })
  const [autogenStop, setAutogenStop] = useState(false)

  const uploadAccepts = (appConfig as { uploadFileAccepts?: string }).uploadFileAccepts || '*'
  const acceptList = useMemo(() => parseAccepts(uploadAccepts), [uploadAccepts])

  const clearUploadedFiles = () => {
    setUploadingFiles([])
    uploadedFilesRef.current = []
    removedUploadIdsRef.current.clear()
    setUploading(false)
    setAttachmentPanelOpen(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  useEffect(() => {
    if (uploadingFiles.length > 0) {
      setAttachmentPanelOpen(true)
    }
  }, [uploadingFiles.length])

  const appendVoiceText = (text: string) => {
    if (!inputRef.current) return
    const previous = inputRef.current.value.trim()
    const next = previous ? `${previous}\n${text}` : text
    inputRef.current.value = next
    inputRef.current.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }))
    inputRef.current.focus()
  }

  useEffect(() => {
    if (!chatId) return
    continueRef.current = false

    if (form && messages.length === 0 && hisMessages.length === 0) {
      setInputLock({ locked: true, reason: '' })
      setFormShow(true)
      setShowWhenLocked(true)
    } else {
      setFormShow(false)
      setShowWhenLocked(false)
      setInputLock({ locked: false, reason: '' })
    }

    currentChatIdRef.current = chatId
    createWebSocket(chatId).then(() => {
      const [wsMsg] = onBeforSend('', '')
      sendWsMsg(wsMsg)
    })
  }, [chatId, form, hisMessages.length, messages.length, onBeforSend])

  useEffect(() => {
    return () => {
      destory()
      clearUploadedFiles()
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [destory])

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? [])
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    if (!selectedFiles.length) return

    const maxSize = (appConfig.uploadFileMaxSize || 50) * 1024 * 1024
    const validFiles = selectedFiles.filter((file) => {
      if (file.size > maxSize) {
        toast.error(
          t('chat.fileExceedRemoved', {
            name: file.name,
            size: appConfig.uploadFileMaxSize,
          })
        )
        return false
      }
      if (!acceptList.length || uploadAccepts === '*') return true
      return acceptList.some((ext) => file.name.toLowerCase().endsWith(ext))
    })

    if (!validFiles.length) return

    setUploading(true)
    const nextUploadingFiles: UploadingFile[] = validFiles.map((file) => ({
      id: `${file.name}_${Date.now()}_${Math.random()}`,
      name: file.name,
      size: file.size,
      progress: 0,
      isUploading: true,
      type: file.type,
      file,
    }))
    setUploadingFiles((prev) => [...prev, ...nextUploadingFiles])

    const uploadPromises = validFiles.map((file, index) => {
      const localId = nextUploadingFiles[index].id
      return uploadAssistantChatFile(file, (progress) => {
        if (removedUploadIdsRef.current.has(localId)) return
        setUploadingFiles((prev) =>
          prev.map((item) => (item.id === localId ? { ...item, progress } : item))
        )
      })
        .then((uploadedFile) => {
          if (removedUploadIdsRef.current.has(localId)) return
          uploadedFilesRef.current = [
            ...uploadedFilesRef.current,
            {
              localId,
              path: uploadedFile.path,
              name: file.name,
              type: file.type || DEFAULT_ASSISTANT_FILE_MIME,
              id: uploadedFile.id,
              file_id: uploadedFile.file_id,
            },
          ]
          setUploadingFiles((prev) =>
            prev.map((item) =>
              item.id === localId
                ? { ...item, filePath: uploadedFile.path, isUploading: false, progress: 100 }
                : item
            )
          )
        })
        .catch(() => {
          if (removedUploadIdsRef.current.has(localId)) return
          uploadedFilesRef.current = uploadedFilesRef.current.filter((item) => item.localId !== localId)
          setUploadingFiles((prev) => prev.filter((item) => item.id !== localId))
          toast.error(t('chat.fileUploadFailed', { name: file.name }))
        })
    })

    Promise.allSettled(uploadPromises).finally(() => {
      setUploading(false)
    })
  }

  const voiceTranscription = useVoiceTranscription({
    enabled: allowVoiceInput,
    disabled: inputLock.locked || uploading,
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
  const { recording, voiceProcessing, handleVoiceButtonClick } = voiceTranscription

  const openFileDialog = () => {
    if (!allowUpload || inputLock.locked || uploading || voiceProcessing) return
    fileInputRef.current?.click()
  }

  const removeUploadedFile = (fileId: string) => {
    removedUploadIdsRef.current.add(fileId)
    setUploadingFiles((prev) => prev.filter((item) => item.id !== fileId))
    uploadedFilesRef.current = uploadedFilesRef.current.filter((item) => item.localId !== fileId)
  }

  const handleSendClick = async () => {
    if (recording || uploading || voiceProcessing || inputLock.locked) return
    if (!inputRef.current) return
    const value = inputRef.current.value
    const hasText = value.trim().length > 0
    const uploadedFiles = uploadedFilesRef.current.filter((item) => item.path)
    const canSend = hasText || uploadedFiles.length > 0
    if (!canSend) return

    setShowWhenLocked(false)
    setShowGuideQuestion(false)
    setFormShow(false)

    const event = new Event('input', { bubbles: true, cancelable: true })
    inputRef.current.value = ''
    inputRef.current.dispatchEvent(event)

    const contunue = continueRef.current ? 'continue' : ''
    continueRef.current = false
    const [wsMsg, inputKey] = onBeforSend(
      contunue,
      value,
      uploadedFiles.length > 0 ? { files: uploadedFiles } : undefined
    )
    const wsInputs = (wsMsg as { inputs?: Record<string, unknown> }).inputs

    createSendMsg(
      wsInputs ?? { input: value },
      inputKey,
      toAssistantLocalMessageFiles(uploadedFiles)
    )
    setInputLock({ locked: true, reason: '' })
    clearUploadedFiles()
    await createWebSocket(chatId)
    sendWsMsg(wsMsg)

    const messageDom = document.getElementById('message-panne')
    if (messageDom) {
      messageDom.scrollTop = messageDom.scrollHeight
    }
  }

  const wsRef = useRef<WebSocket | null>(null)
  const createWebSocket = (currentChatId: string) => {
    if (wsRef.current) return Promise.resolve('ok')
    const isSecureProtocol = window.location.protocol === 'https:'
    const webSocketProtocol = isSecureProtocol ? 'wss' : 'ws'

    return new Promise<string>((res, rej) => {
      try {
        const ws = new WebSocket(`${webSocketProtocol}://${wsUrl}&chat_id=${currentChatId}`)
        wsRef.current = ws
        ws.onopen = () => {
          res('ok')
        }
        ws.onmessage = (event) => {
          const data = JSON.parse(event.data) as WsResponse

          let errorMsg = ''
          if (data.category === 'error') {
            const message = data.message as { status_message?: string } | undefined
            errorMsg = message?.status_message || 'error'
          }
          if (errorMsg) {
            finishPendingMessagesOnClose()
            updateCurrentMessage({
              type: 'end_cover',
              category: 'tool',
              message: '{}',
            }, true)
            setStop({ show: false, disable: false })
            return setInputLock({ locked: true, reason: errorMsg })
          }

          if (currentChatIdRef.current && currentChatIdRef.current !== data.chat_id) return
          handleWsMessage(data)

          if (['end', 'end_cover'].includes(data.type || '') && data.receiver?.is_self) {
            setAutogenStop(true)
            continueRef.current = true
          }
          if (data.type === 'close') {
            setAutogenStop(false)
          }
        }
        ws.onclose = () => {
          wsRef.current = null
          finishPendingMessagesOnClose()
        }
        ws.onerror = () => {
          wsRef.current = null
          finishPendingMessagesOnClose()
          setStop({ show: false, disable: false })
        }
      } catch (err) {
        console.error(t('chat.createLinkError'), err)
        rej(err)
      }
    })
  }

  const msgClosedRef = useRef(true)
  const handleWsMessage = (data: WsResponse) => {
    if (Array.isArray(data)) return
    if (data.type === 'begin') {
      !continueRef.current && setStop({ show: true, disable: false })
      return
    }
    if (data.type === 'start') {
      msgClosedRef.current = false
      !continueRef.current && setStop({ show: true, disable: false })
      createWsMsg(data)
    } else if (data.type === 'stream') {
      msgClosedRef.current = false
      updateCurrentMessage({
        chat_id: data.chat_id,
        message: data.message,
        thought: data.intermediate_steps,
        category: data.category,
      })
    } else if (data.type === 'end' || data.type === 'end_cover' || data.type === 'over') {
      if (msgClosedRef.current && !['tool', 'flow', 'knowledge'].includes(data.category || '')) {
        createWsMsg(data)
      }
      updateCurrentMessage({
        ...data,
        end: true,
        thought: data.intermediate_steps || '',
        messageId: data.message_id,
        noAccess: false,
        liked: 0,
      })

      if (!msgClosedRef.current) msgClosedRef.current = true
    } else if (data.type === 'close') {
      finishPendingMessagesOnClose()
      if (!msgClosedRef.current) {
        updateCurrentMessage({
          ...data,
          end: true,
          thought: data.intermediate_steps || '',
          messageId: data.message_id,
          noAccess: false,
          liked: 0,
        })
        msgClosedRef.current = true
      }
      setStop({ show: false, disable: false })
      setInputLock({ locked: false, reason: '' })
    }
  }

  const sendWsMsg = (msg: Record<string, unknown>) => {
    try {
      wsRef.current?.send(JSON.stringify(msg))
    } catch (error) {
      toast.error(t('chat.sendMessageFailed'))
    }
  }

  useEffect(() => {
    const handleCustomEvent = (event: Event) => {
      if (!showWhenLocked && inputLock.locked) return
      const detail = (event as CustomEvent<{ send: boolean; message: string }>).detail
      if (!inputRef.current) return
      inputRef.current.value = detail.message
      if (detail.send) handleSendClick()
    }
    document.addEventListener('userResendMsgEvent', handleCustomEvent)
    return () => {
      document.removeEventListener('userResendMsgEvent', handleCustomEvent)
    }
  }, [inputLock.locked, showWhenLocked])

  const handleTextAreaHeight = (event: FormEvent<HTMLTextAreaElement>) => {
    const textarea = event.currentTarget
    const maxHeight = 200
    const minHeight = 56
    textarea.style.height = 'auto'
    const isEmpty = textarea.value.trim().length === 0
    if (isEmpty) {
      textarea.style.height = `${minHeight}px`
      textarea.style.overflowY = 'hidden'
      textarea.scrollTop = 0
      return
    }
    const nextHeight = Math.min(textarea.scrollHeight, maxHeight)
    textarea.style.height = `${nextHeight}px`
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? 'auto' : 'hidden'
  }

  const textareaPadding = allowUpload && allowVoiceInput
    ? 'pr-44'
    : allowUpload
      ? 'pr-36'
      : allowVoiceInput
        ? 'pr-24'
        : 'pr-12'

  return (
    <div className="relative z-10 w-full shrink-0 px-4 pb-4 pt-1 bg-transparent">
      <div className={`relative ${clear ? 'pl-9' : ''}`}>
        {formShow && (
          <div className="relative">
            <div className="absolute left-0 border bottom-2 bg-background-login px-4 py-2 rounded-sm w-[50%] min-w-80 z-40">
              {inputForm}
            </div>
          </div>
        )}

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

        {allowUpload && (
          <ChatAttachmentPreview
            open={attachmentPanelOpen}
            title={t('chat.uploadAttachment')}
            files={uploadingFiles}
            parsingLabel={t('chat.fileParsingShort')}
            uploadingLabel={t('chat.uploadingShort')}
            emptyHint={t('chat.uploadAttachmentHint')}
            onClose={() => setAttachmentPanelOpen(false)}
            onPick={openFileDialog}
            onRemove={(file) => removeUploadedFile(file.id)}
            className="absolute bottom-full left-0 right-0 z-20"
          />
        )}

        <div className="flex absolute left-0 top-4 z-10">
          {clear && (
            <div
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm hover:bg-muted"
              onClick={() => {
                if (!inputLock.locked) onClickClear?.()
                clearUploadedFiles()
                setShowGuideQuestion(true)
              }}
            >
              <ClearIcon className={cn('size-8', inputLock.locked ? 'text-muted-foreground' : 'text-foreground')} />
            </div>
          )}
        </div>

        <div className="flex absolute left-3 top-4 z-10">
          {form && (
            <div
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm hover:bg-muted"
              onClick={() => (showWhenLocked || !inputLock.locked) && setFormShow(!formShow)}
            >
              <FormIcon className={!showWhenLocked && inputLock.locked ? 'text-muted-foreground' : 'text-foreground'} />
            </div>
          )}
        </div>

        <div className="absolute right-3.5 top-[calc(50%-16px)] z-10 flex items-center gap-3">
          {allowUpload && (
            <button
              type="button"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-border bg-background-main-content px-3 text-xs text-foreground transition-colors hover:border-[#b9c8ff] hover:bg-[#eef3ff] hover:text-[#1F6CFF]"
              disabled={inputLock.locked || uploading || voiceProcessing}
              onClick={() => setAttachmentPanelOpen(true)}
              aria-label={t('chat.uploadAttachment')}
              title={t('chat.uploadAttachment')}
            >
              <PaperclipIcon size={20} weight="duotone" className={cn((inputLock.locked || uploading || voiceProcessing) ? 'text-muted-foreground' : 'text-foreground')} />
              <span>{t('chat.attachment')}</span>
            </button>
          )}
          {allowVoiceInput && (
            <VoiceInputButton
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm hover:bg-muted"
              recording={recording}
              voiceProcessing={voiceProcessing}
              disabled={inputLock.locked || uploading || voiceProcessing}
              onClick={handleVoiceButtonClick}
              iconSize={20}
            />
          )}

          {stop.show ? (
            <div
              onClick={() => {
                if (wsRef.current?.readyState === WebSocket.OPEN) {
                  wsRef.current.close()
                }
              }}
              className="flex items-center justify-center size-7 rounded-full transition-all duration-200 bg-black/90 hover:bg-black hover:scale-105 cursor-pointer shadow-sm"
              title={t('chat.stopOutput')}
            >
              <div className="w-2.5 h-2.5 bg-white rounded-sm" />
            </div>
          ) : (
            <div
              id="bs-send-btn"
              className={cn("w-7 h-7 rounded-full transition-all duration-300 flex justify-center items-center",
                (inputLock.locked || uploading || voiceProcessing || recording) ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:opacity-90 hover:scale-105 cursor-pointer'
              )}
              onClick={() => {
                if (!inputLock.locked && !uploading && !voiceProcessing && !recording) handleSendClick()
              }}
            >
              <img src={sendingSvg} alt='Send' className='size-full' />
            </div>
          )}
        </div>

        {
          autogenStop && (
            <div className="absolute w-full flex justify-center bottom-32">
              <div
                className="rounded-full border px-4 py-2 text-sm"
                onClick={() => {
                  if (stop.disable) return
                  setStop({ show: true, disable: true })
                  setAutogenStop(false)
                  sendWsMsg({ action: 'stop' })
                }}
              >
                {t('chat.stop')}
              </div>
            </div>
          )
        }

        <Textarea
          id="bs-send-input"
          ref={inputRef}
          rows={1}
          style={{ height: 56 }}
          disabled={inputLock.locked}
          onInput={handleTextAreaHeight}
          placeholder={inputLock.locked ? inputLock.reason : t('chat.inputPlaceholder')}
          className={`text-md min-h-6 max-h-[200px] resize-none overflow-y-auto rounded-2xl border border-border bg-background-main-content py-4 text-foreground shadow-[0_2px_12px_rgba(0,0,0,0.03)] transition-all duration-300 focus-visible:border-border focus-visible:ring-1 focus-visible:ring-primary/20 ${textareaPadding} ${form ? 'pl-10' : ''}`}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              if (!inputLock.locked && !uploading && !voiceProcessing && !recording) handleSendClick()
            }
          }}
        ></Textarea>
      </div >
      <p className="mt-3 text-center text-xs text-text-hint drop-shadow-sm">{appConfig.dialogTips}</p>
    </div >
  )
}

type WsResponse = {
  category?: string
  type?: string
  chat_id?: string | null
  message?: unknown
  message_id?: string | number | null
  receiver?: { is_self?: boolean } | null
  extra?: string
  intermediate_steps?: string
  [key: string]: unknown
}
