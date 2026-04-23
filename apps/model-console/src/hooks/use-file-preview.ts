import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createObjectUrl,
  fetchFileBlobById,
  isPreviewUrl,
  revokeObjectUrl,
  uploadFile,
} from '@/lib/file-preview'

export type FilePreviewErrorType = 'load' | 'upload'

export type FilePreviewError = {
  type: FilePreviewErrorType
  error: unknown
}

type UseFilePreviewOptions = {
  contentType?: string
  initialUrl?: string
  onError?: (payload: FilePreviewError) => void
  onLoadError?: (error: unknown) => void
  onUploadError?: (error: unknown) => void
}

export const useFilePreview = (options: UseFilePreviewOptions = {}) => {
  const {
    contentType,
    initialUrl = '',
    onError,
    onLoadError,
    onUploadError,
  } = options
  const onErrorRef = useRef<UseFilePreviewOptions['onError']>(onError)
  const onLoadErrorRef = useRef<UseFilePreviewOptions['onLoadError']>(
    onLoadError
  )
  const onUploadErrorRef = useRef<UseFilePreviewOptions['onUploadError']>(
    onUploadError
  )
  const [previewUrl, setPreviewUrl] = useState(initialUrl)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<FilePreviewError | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  const loadTokenRef = useRef(0)

  useEffect(() => {
    onErrorRef.current = onError
    onLoadErrorRef.current = onLoadError
    onUploadErrorRef.current = onUploadError
  }, [onError, onLoadError, onUploadError])

  const setErrorState = useCallback(
    (payload: FilePreviewError) => {
      setError(payload)
      onErrorRef.current?.(payload)
      if (payload.type === 'load') {
        onLoadErrorRef.current?.(payload.error)
      }
      if (payload.type === 'upload') {
        onUploadErrorRef.current?.(payload.error)
      }
    },
    []
  )

  const clearObjectUrl = useCallback((nextUrl?: string | null) => {
    if (objectUrlRef.current && objectUrlRef.current !== nextUrl) {
      revokeObjectUrl(objectUrlRef.current)
    }
    objectUrlRef.current = null
  }, [])

  const setPreview = useCallback(
    (url: string, isObjectUrl: boolean) => {
      if (isObjectUrl) {
        if (objectUrlRef.current && objectUrlRef.current !== url) {
          revokeObjectUrl(objectUrlRef.current)
        }
        objectUrlRef.current = url
      } else {
        clearObjectUrl()
      }
      setPreviewUrl(url)
    },
    [clearObjectUrl]
  )

  const clear = useCallback(() => {
    loadTokenRef.current += 1
    clearObjectUrl()
    setPreviewUrl('')
    setLoading(false)
    setError(null)
  }, [clearObjectUrl])

  const setLocalFile = useCallback(
    (file?: File | null) => {
      if (!file) {
        clear()
        return ''
      }
      const url = createObjectUrl(file)
      setPreview(url, true)
      return url
    },
    [clear, setPreview]
  )

  const loadById = useCallback(
    async (id?: string | number | null) => {
      if (!id) {
        clear()
        return false
      }
      const requestToken = ++loadTokenRef.current
      setLoading(true)
      setError(null)

      const { blob, error: fetchError } = await fetchFileBlobById(String(id), {
        contentType,
      })

      if (requestToken !== loadTokenRef.current) {
        return false
      }

      if (!blob || fetchError) {
        setLoading(false)
        setPreview('', false)
        setErrorState({
          type: 'load',
          error: fetchError ?? new Error('Failed to fetch file'),
        })
        return false
      }

      const url = createObjectUrl(blob)
      setPreview(url, true)
      setLoading(false)
      return true
    },
    [clear, contentType, setErrorState, setPreview]
  )

  const load = useCallback(
    async (source?: string | number | null) => {
      if (!source) {
        clear()
        return false
      }
      const normalized =
        typeof source === 'string' ? source.trim() : String(source)

      if (!normalized) {
        clear()
        return false
      }

      if (isPreviewUrl(normalized)) {
        loadTokenRef.current += 1
        setLoading(false)
        setError(null)
        const isOwnedObjectUrl = normalized === objectUrlRef.current
        setPreview(normalized, isOwnedObjectUrl)
        return true
      }

      return loadById(normalized)
    },
    [clear, loadById, setPreview]
  )

  const upload = useCallback(
    async (file?: File | null) => {
      if (!file) return undefined
      setUploading(true)
      setError(null)

      const { fileId, error: uploadError } = await uploadFile(file)

      setUploading(false)

      if (!fileId || uploadError) {
        setErrorState({
          type: 'upload',
          error: uploadError ?? new Error('Failed to upload file'),
        })
        return undefined
      }

      return fileId
    },
    [setErrorState]
  )

  useEffect(
    () => () => {
      if (objectUrlRef.current) {
        revokeObjectUrl(objectUrlRef.current)
      }
    },
    []
  )

  return {
    previewUrl,
    loading,
    uploading,
    error,
    loadById,
    load,
    setLocalFile,
    upload,
    clear,
  }
}
