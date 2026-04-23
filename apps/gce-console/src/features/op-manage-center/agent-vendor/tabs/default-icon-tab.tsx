import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Upload } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import Loading from '@/components/common/loading'
import { Button } from '@gce/ui'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import { createPreviewUrlById, uploadFile } from '@/lib/file-preview'
import {
  agentDefaultIconDeletePost,
  agentDefaultIconListGet,
  agentDefaultIconUploadPost,
} from '@/servers/api/atai-agent-platform/v1/v1'
import { type AgentDefaultIconResponse } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

import { DefaultIconCard } from '../components/default-icon-card'

const ACCEPT_EXTENSIONS = ['png', 'jpg', 'jpeg', 'svg']

const formatBytes = (bytes?: number) => {
  if (!bytes || Number.isNaN(bytes)) return '--'
  if (bytes < 1024) return `${bytes}B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)}KB`
  const mb = kb / 1024
  return `${mb.toFixed(1)}MB`
}

export function DefaultIconTab() {
  const { toast, message } = useToast()
  const { t } = useTranslation()
  const toastRef = useRef(toast)
  toastRef.current = toast
  const { confirm } = useConfirm()
  const inputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [icons, setIcons] = useState<AgentDefaultIconResponse[]>([])
  const [sizeMap, setSizeMap] = useState<Record<number, string>>({})
  const mountedRef = useRef(true)
  const [previewMap, setPreviewMap] = useState<Record<number, string>>({})
  const previewRequestedRef = useRef<Set<number>>(new Set())

  const loadIcons = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await agentDefaultIconListGet()
      if (error) {
        toastRef.current.error(t('page.agentVendor.defaultIcon.message.getListFailed'))
        return
      }
      setIcons(data ?? [])
      setSizeMap({})
    } catch {
      toastRef.current.error(t('page.agentVendor.defaultIcon.message.getListFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    loadIcons()
  }, [loadIcons])

  useEffect(() => {
    const iconIdSet = new Set(icons.map((icon) => icon.id))
    setSizeMap((prev) => {
      const next: Record<number, string> = {}
      Object.keys(prev).forEach((key) => {
        const id = Number(key)
        if (iconIdSet.has(id)) next[id] = prev[id]
      })
      return next
    })
  }, [icons])

  useEffect(() => {
    const idSet = new Set(icons.map((icon) => icon.id))
    setPreviewMap((prev) => {
      const next: Record<number, string> = {}
      Object.entries(prev).forEach(([key, value]) => {
        const id = Number(key)
        if (idSet.has(id)) {
          next[id] = value
        } else if (value) {
          URL.revokeObjectURL(value)
        }
      })
      return next
    })
    previewRequestedRef.current.forEach((id) => {
      if (!idSet.has(id)) previewRequestedRef.current.delete(id)
    })
  }, [icons])

  useEffect(() => {
    const missing = icons.filter((icon) => !previewRequestedRef.current.has(icon.id))
    if (!missing.length) return

    missing.forEach(async (icon) => {
      previewRequestedRef.current.add(icon.id)
      setPreviewMap((prev) => ({ ...prev, [icon.id]: '' }))
      setSizeMap((prev) => ({ ...prev, [icon.id]: '...' }))
      const { url, size } = await createPreviewUrlById(icon.iconPath)
      if (!mountedRef.current) return
      setPreviewMap((prev) => ({ ...prev, [icon.id]: url }))
      setSizeMap((prev) => ({
        ...prev,
        [icon.id]: size ? formatBytes(size) : '--',
      }))
    })
  }, [icons])




  const handleUploadClick = useCallback(() => {
    inputRef.current?.click()
  }, [])

  const handleUploadChange = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return
      const suffix = file.name.split('.').pop()?.toLowerCase() || ''
      if (!ACCEPT_EXTENSIONS.includes(suffix)) {
        toast.error(t('page.agentVendor.defaultIcon.message.formatError'))
        event.target.value = ''
        return
      }

      setUploading(true)
      try {
        const { fileId, error: uploadError } = await uploadFile(file)
        if (uploadError || !fileId) {
          toast.error(t('page.agentVendor.defaultIcon.message.uploadFailed'))
          return
        }
        const { data, error } = await agentDefaultIconUploadPost({
          icon_path: fileId,
          icon_name: fileId,
        })
        if (error) {
          toast.error(t('page.agentVendor.defaultIcon.message.uploadFailed'))
          return
        }
        if (!data) {
          loadIcons()
        } else {
          setIcons((prev) => {
            const next = [data, ...prev.filter((item) => item.id !== data.id)]
            return next
          })
          setSizeMap((prev) => ({
            ...prev,
            [data.id]: formatBytes(file.size),
          }))
        }
        message({
          description: t('page.agentVendor.defaultIcon.message.uploadSuccess'),
          variant: 'success',
        })
      } catch {
        toast.error(t('page.agentVendor.defaultIcon.message.uploadFailed'))
      } finally {
        setUploading(false)
        event.target.value = ''
      }
    },
    [loadIcons, message, t, toast]
  )

  const handleDelete = useCallback(
    (icon: AgentDefaultIconResponse) => {
      confirm({
        desc: t('page.agentVendor.defaultIcon.confirm.deleteDesc'),
        destructive: true,
        async onOk() {
          const { error } = await agentDefaultIconDeletePost({ icon_id: icon.id })
          if (error) {
            toast.error(t('page.agentVendor.defaultIcon.message.deleteFailed'))
            return
          }
          setIcons((prev) => prev.filter((item) => item.id !== icon.id))
          setSizeMap((prev) => {
            const next = { ...prev }
            delete next[icon.id]
            return next
          })
          message({
            description: t('page.agentVendor.defaultIcon.message.deleteSuccess'),
            variant: 'success',
          })
        },
      })
    },
    [confirm, message, t, toast]
  )

  const tipText = useMemo(
    () => t('page.agentVendor.defaultIcon.tip'),
    [t]
  )

  return (
    <div className='flex-1 flex flex-col gap-4 overflow-hidden'>
      <div className='flex items-center justify-between rounded-[12px] border border-border bg-muted/20 px-4 py-3'>
        <div className='flex items-center gap-2 text-sm text-muted-foreground'>
          <span className='inline-flex h-2 w-2 rounded-full bg-primary/60' />
          <span>{tipText}</span>
        </div>
        <div className='flex items-center gap-3'>
          <span className='text-xs text-muted-foreground'>
            {t('page.agentVendor.defaultIcon.uploadedCount', {
              count: icons.length,
            })}
          </span>
          <Button onClick={handleUploadClick} disabled={uploading}>
            <Upload className='h-4 w-4' />
            {uploading
              ? t('page.agentVendor.defaultIcon.uploading')
              : t('page.agentVendor.defaultIcon.uploadIcon')}
          </Button>
          <input
            ref={inputRef}
            className='hidden'
            type='file'
            accept='.png,.jpg,.jpeg,.svg'
            onChange={handleUploadChange}
          />
        </div>
      </div>

      <div className='flex-1 overflow-auto rounded-[12px] border border-border bg-muted/5 p-4'>
        {loading ? (
          <Loading loading className='flex-1' />
        ) : icons.length ? (
          <div className='grid gap-4 grid-cols-[repeat(auto-fill,minmax(120px,1fr))]'>
            {icons.map((icon) => (
              <DefaultIconCard
                key={icon.id}
                icon={icon}
                iconUrl={previewMap[icon.id] ?? ''}
                size={sizeMap[icon.id] ?? '--'}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <div className='flex items-center justify-center py-12 text-sm text-muted-foreground'>
            {t('page.agentVendor.defaultIcon.noIcon')}
          </div>
        )}
      </div>
    </div>
  )
}
