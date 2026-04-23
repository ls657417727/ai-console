import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { locationContext } from '@/contexts/locationContext'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/use-toast'
import {
  extractWorkspaceErrorMessage,
  uploadWorkspaceFile,
} from '@/features/workspace/api'
import type {
  WorkspaceAttachmentDraft,
  WorkspaceUploadedFile,
} from '@/features/workspace/types'

export type UploadedFileRef = {
  filepath: string
  filename: string
}

type UploadingFileDraft = WorkspaceAttachmentDraft

function parseAccepts(accepts: string) {
  const list = accepts
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
  if (!list.length || list.includes('*') || list.includes('*/*')) return []
  return list
}

function isAcceptedByList(file: File, acceptList: string[]) {
  if (!acceptList.length) return true
  return acceptList.some((ext) => file.name.toLowerCase().endsWith(ext))
}

function createDraftId(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`
}

function buildDraft(file: File): UploadingFileDraft {
  return {
    id: createDraftId(file),
    name: file.name,
    size: file.size,
    type: file.type || undefined,
    file,
    uploadStatus: 'uploading',
    uploadProgress: 0,
    url: URL.createObjectURL(file),
  }
}

function resolveUploadedPath(uploaded: WorkspaceUploadedFile): string {
  const payload = uploaded.payload || {}
  const pathValue =
    uploaded.path ||
    (typeof payload.path === 'string' ? payload.path : undefined) ||
    (typeof payload.file_path === 'string' ? payload.file_path : undefined) ||
    (typeof payload.filePath === 'string' ? payload.filePath : undefined) ||
    (typeof payload.filepath === 'string' ? payload.filepath : undefined)

  return pathValue || ''
}

export const useChatFileUpload = (accepts: string, disabled = false) => {
  const { t } = useTranslation()
  const { message } = useToast()
  const { appConfig } = useContext(locationContext)
  const [drafts, setDrafts] = useState<UploadingFileDraft[]>([])
  const draftsRef = useRef<UploadingFileDraft[]>([])
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const acceptList = useMemo(() => parseAccepts(accepts), [accepts])

  useEffect(() => {
    draftsRef.current = drafts
  }, [drafts])

  const updateDraft = useCallback(
    (draftId: string, updater: (draft: UploadingFileDraft) => UploadingFileDraft) => {
      setDrafts((prev) =>
        prev.map((item) => (item.id === draftId ? updater(item) : item))
      )
    },
    []
  )

  const uploadDraft = useCallback(
    async (draftId: string, file: File) => {
      updateDraft(draftId, (item) => ({
        ...item,
        uploadStatus: 'uploading',
        uploadProgress: 0,
        uploadError: undefined,
      }))

      try {
        const uploaded = await uploadWorkspaceFile(file, {
          onProgress(progress) {
            updateDraft(draftId, (item) => ({
              ...item,
              uploadProgress: progress,
            }))
          },
        })
        if (!uploaded) {
          throw new Error(t('page.workspace.input.uploadFailed'))
        }

        const filePath = resolveUploadedPath(uploaded)
        updateDraft(draftId, (item) => ({
          ...item,
          ...uploaded,
          uploadStatus: 'uploaded',
          uploadProgress: 100,
          uploaded,
          uploadError: undefined,
        }))
      } catch (error) {
        const errorMessage = extractWorkspaceErrorMessage(
          error,
          t('page.workspace.input.uploadFailed')
        )
        updateDraft(draftId, (item) => ({
          ...item,
          uploadStatus: 'failed',
          uploadProgress: 0,
          uploadError: errorMessage,
          uploaded: undefined,
        }))
        throw new Error(errorMessage)
      }
    },
    [t, updateDraft]
  )

  const addFiles = useCallback(
    (selectedFiles: File[] | FileList) => {
      if (disabled) return

      const fileList = Array.from(selectedFiles || [])
      if (!fileList.length) return

      const size = appConfig.uploadFileMaxSize || 100
      const maxBytes = size * 1024 * 1024

      const unsupportedFiles = fileList.filter(
        (file) => !isAcceptedByList(file, acceptList)
      )
      if (unsupportedFiles.length > 0) {
        message({
          variant: 'error',
          description: `${t('page.workspace.input.formatNoSurpot')}: ${unsupportedFiles
            .map((file) => file.name)
            .join(', ')}`,
        })
      }

      const tooLargeFiles = fileList.filter((file) => file.size > maxBytes)
      if (tooLargeFiles.length > 0) {
        message({
          variant: 'error',
          description: `${t('page.workspace.input.filesTooLargeSkipped', {
            size,
          })}${tooLargeFiles.map((file) => file.name).join(', ')}`,
        })
      }

      const validFiles = fileList.filter(
        (file) => isAcceptedByList(file, acceptList) && file.size <= maxBytes
      )
      if (!validFiles.length) return

      const existingIds = new Set(draftsRef.current.map((item) => item.id))
      const draftsToUpload: UploadingFileDraft[] = []
      let duplicateCount = 0
      validFiles.forEach((file) => {
        const draft = buildDraft(file)
        if (existingIds.has(draft.id)) {
          duplicateCount += 1
          if (draft.url?.startsWith('blob:')) {
            URL.revokeObjectURL(draft.url)
          }
          return
        }
        existingIds.add(draft.id)
        draftsToUpload.push(draft)
      })

      if (duplicateCount > 0) {
        message({
          variant: 'error',
          description: t('page.workspace.input.duplicateFilesSkipped', {
            count: duplicateCount,
          }),
        })
      }

      if (!draftsToUpload.length) return

      setDrafts((prev) => [...prev, ...draftsToUpload])

      void Promise.allSettled(
        draftsToUpload.map((draft) => uploadDraft(draft.id, draft.file))
      ).then((results) => {
        const failedCount = results.filter((item) => item.status === 'rejected')
          .length
        if (failedCount > 0) {
          message({
            variant: 'error',
            description: t('page.workspace.input.uploadFailedCount', {
              failed: failedCount,
              total: results.length,
            }),
          })
        }
      })
    },
    [
      acceptList,
      appConfig.uploadFileMaxSize,
      disabled,
      message,
      t,
      uploadDraft,
    ]
  )

  const removeAttachmentDraft = useCallback((draftId: string) => {
    setDrafts((prev) => {
      const target = prev.find((item) => item.id === draftId)
      if (target?.url?.startsWith('blob:')) {
        URL.revokeObjectURL(target.url)
      }
      return prev.filter((item) => item.id !== draftId)
    })
  }, [])

  const retryAttachmentDraft = useCallback(
    (draftId: string) => {
      const target = draftsRef.current.find((item) => item.id === draftId)
      if (!target || target.uploadStatus !== 'failed') return
      void uploadDraft(target.id, target.file).catch((error) => {
        message({
          variant: 'error',
          description: extractWorkspaceErrorMessage(
            error,
            t('page.workspace.input.uploadFailed')
          ),
        })
      })
    },
    [message, t, uploadDraft]
  )

  const clear = useCallback(() => {
    setDrafts((prev) => {
      prev.forEach((item) => {
        if (item.url?.startsWith('blob:')) {
          URL.revokeObjectURL(item.url)
        }
      })
      return []
    })
  }, [])

  useEffect(() => {
    if (disabled) {
      clear()
    }
  }, [clear, disabled])

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(event.target.files ?? [])
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
      addFiles(selectedFiles)
    },
    [addFiles]
  )

  const openFileDialog = useCallback(() => {
    if (disabled) return
    fileInputRef.current?.click()
  }, [disabled])

  const uploading = useMemo(
    () => drafts.some((item) => item.uploadStatus === 'uploading'),
    [drafts]
  )

  const uploadedFiles = useMemo(
    () =>
      drafts
        .filter(
          (item): item is UploadingFileDraft & { uploaded: WorkspaceUploadedFile } =>
            item.uploadStatus === 'uploaded' && Boolean(item.uploaded)
        )
        .map((item) => ({
          filepath: resolveUploadedPath(item.uploaded),
          filename: item.uploaded.name || item.name,
          type:item.type
        }))
        .filter((item) => Boolean(item.filename)),
    [drafts]
  )

  const attachmentDrafts = useMemo<WorkspaceAttachmentDraft[]>(
    () => drafts,
    [drafts]
  )
  return {
    attachmentDrafts,
    uploading,
    uploadedFiles,
    fileInputRef,
    handleFileChange,
    addFiles,
    openFileDialog,
    clear,
    removeAttachmentDraft,
    retryAttachmentDraft,
  }
}
