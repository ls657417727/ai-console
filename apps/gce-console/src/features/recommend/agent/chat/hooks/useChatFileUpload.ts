import { useCallback, useContext, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/use-toast'
import { locationContext } from '@/contexts/locationContext'
import {
  uploadAssistantAppShareChatFile,
  uploadAssistantChatFile,
  type UploadedAssistantChatFile,
} from '@/features/space/build/assistant/assistant-chat-media'
import { DEFAULT_ASSISTANT_FILE_MIME } from '@/features/space/build/assistant/ws-payload'
import { uploadFlowChatFile } from '@/features/space/build/flow/FlowChat/chatFileUpload'

export type UploadedFileRef = {
  path: string
  name: string
  type: string
  id?: string
  file_id?: string
  localId?: string
}

export type UploadMode = 'flow' | 'assistant'
export type AssistantPayloadMode = 'default' | 'app_share'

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

const parseAccepts = (accepts: string) =>
  accepts
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

export const useChatFileUpload = (
  accepts: string,
  disabled = false,
  uploadMode: UploadMode = 'flow',
  assistantPayloadMode: AssistantPayloadMode = 'default'
) => {
  const { t } = useTranslation('flow')
  const { message } = useToast()
  const { appConfig } = useContext(locationContext)
  const [files, setFiles] = useState<UploadingFile[]>([])
  const uploadedRef = useRef<UploadedFileRef[]>([])
  const removedUploadIdsRef = useRef<Set<string>>(new Set())
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const acceptList = useMemo(() => parseAccepts(accepts), [accepts])

  const clear = useCallback(() => {
    setFiles([])
    uploadedRef.current = []
    removedUploadIdsRef.current.clear()
    setUploading(false)
  }, [])

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(event.target.files ?? [])
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      if (!selectedFiles.length) return

      const maxSize = (appConfig.uploadFileMaxSize || 50) * 1024 * 1024
      const validFiles = selectedFiles.filter((file) => {
        if (file.size > maxSize) {
          message({
            variant: 'info',
            description: t('chat.fileExceedRemoved', {
              name: file.name,
              size: appConfig.uploadFileMaxSize,
            }),
          })
          return false
        }
        if (!acceptList.length || accepts === '*' || acceptList.includes('*')) return true
        return acceptList.some((ext) => file.name.toLowerCase().endsWith(ext))
      })

      if (!validFiles.length) return

      setUploading(true)
      const uploadingFiles: UploadingFile[] = validFiles.map((file) => ({
        id: `${file.name}_${Date.now()}`,
        name: file.name,
        size: file.size,
        progress: 0,
        isUploading: true,
        type: file.type,
        file,
      }))
      setFiles((prev) => [...prev, ...uploadingFiles])

      const uploadPromises = validFiles.map((file, index) => {
        const localId = uploadingFiles[index].id
        const uploader = uploadMode === 'assistant'
          ? assistantPayloadMode === 'app_share'
            ? (current: File, onProgress: (progress: number) => void) =>
                uploadAssistantAppShareChatFile(current, onProgress)
            : (current: File, onProgress: (progress: number) => void) =>
                uploadAssistantChatFile(current, onProgress)
          : (current: File, onProgress: (progress: number) => void) =>
              uploadFlowChatFile(current, onProgress)
        return uploader(file, (progress) => {
          if (removedUploadIdsRef.current.has(localId)) return
          setFiles((prev) =>
            prev.map((item) =>
              item.id === localId ? { ...item, progress } : item
            )
          )
        })
          .then((uploadResult: UploadedAssistantChatFile | string) => {
            if (removedUploadIdsRef.current.has(localId)) return
            const normalized = typeof uploadResult === 'string'
              ? { path: uploadResult }
              : uploadResult
            uploadedRef.current = [
              ...uploadedRef.current,
              {
                localId,
                path: normalized.path,
                name: file.name,
                type: file.type || DEFAULT_ASSISTANT_FILE_MIME,
                id: normalized.id,
                file_id: normalized.file_id,
              },
            ]
            setFiles((prev) =>
              prev.map((item) =>
                item.id === localId
                  ? { ...item, filePath: normalized.path, isUploading: false, progress: 100 }
                  : item
              )
            )
          })
          .catch(() => {
            if (removedUploadIdsRef.current.has(localId)) return
            uploadedRef.current = uploadedRef.current.filter(
              (item) => item.localId !== localId
            )
            setFiles((prev) => prev.filter((item) => item.id !== localId))
            message({
              variant: 'error',
              description: t('chat.fileUploadFailed', { name: file.name }),
            })
          })
      })

      Promise.allSettled(uploadPromises)
        .finally(() => {
          setUploading(false)
        })
    },
    [acceptList, accepts, appConfig.uploadFileMaxSize, assistantPayloadMode, message, t, uploadMode]
  )

  const openFileDialog = useCallback(() => {
    if (disabled) return
    fileInputRef.current?.click()
  }, [disabled])

  const removeFile = useCallback((fileId: string) => {
    removedUploadIdsRef.current.add(fileId)
    setFiles((prev) => prev.filter((item) => item.id !== fileId))
    uploadedRef.current = uploadedRef.current.filter((item) => item.localId !== fileId)
  }, [])

  return {
    files,
    uploading,
    uploadedFiles: uploadedRef.current,
    fileInputRef,
    handleFileChange,
    openFileDialog,
    removeFile,
    clear,
  }
}
