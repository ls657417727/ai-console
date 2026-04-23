import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Search, X } from 'lucide-react'

import { Button, Checkbox, Input, ScrollArea } from '@gce/ui'
import { cn, getImageUrlById } from '@/lib/utils'
import DialogComp from '@/components/common/dialog'
import EmptyComp from '@/components/common/empty-comp'
import {
  llmGetAllLlmGet,
  modelVendorListGet,
} from '@/servers/api/atai-agent-platform/v1/v1'

import type {
  LLMServerWithModelsInfo,
  ModelVendorResponse,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import Loading from './loading'
import BookPNG from '@/assets/imgs/book-icon.png'
type ModelSelectItem = {
  id: number
  name: string
  vendorId: number
  updatedTime?: string
  createdTime?: string
}

interface ModelSelectProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  value?: string[]
  onChange?: (value: string[], models: ModelSelectItem[]) => void
  mode?: 'single' | 'multiple'
  required?: boolean
}

const VendorIcon = memo(({ icon, name }: { icon?: string; name: string }) => {
  const [url, setUrl] = useState('')

  useEffect(() => {
    if (!icon) {
      setUrl('')
      return
    }
    getImageUrlById(icon).then(setUrl)
  }, [icon])

  if (!url) {
    return (
      <div className='flex h-8 w-8 items-center justify-center rounded-sm border bg-muted text-xs font-medium uppercase text-muted-foreground'>
        {name.slice(0, 1)}
      </div>
      //  <img src={BookPNG} className='h-8 w-8'></img>
    )
  }

  return (
    <img
      src={url}
      alt={name}
      className='h-8 w-8 rounded-sm border object-cover'
    />
  )
})

export function ModelSelect({
  open,
  onOpenChange,
  value = [],
  onChange,
  mode = 'multiple',
  required = false,
}: ModelSelectProps) {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(false)
  const [vendors, setVendors] = useState<ModelVendorResponse[]>([])
  const [allModels, setAllModels] = useState<ModelSelectItem[]>([])
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>(value)

  useEffect(() => {
    setInternalSelectedIds(value)
  }, [value])

  useEffect(() => {
    if (!open) return

    const fetchData = async () => {
      setLoading(true)

      const [vendorRes, modelRes] = await Promise.all([
        modelVendorListGet({}),
        // @ts-ignore
        llmGetAllLlmGet({ status: 0 }),
      ])

      const validVendors = !vendorRes.error && vendorRes.data
        ? vendorRes.data.filter((v) => v.status === 1)
        : []
      setVendors(validVendors)

      const nextModels = !modelRes.error && modelRes.data
        ? (modelRes.data as LLMServerWithModelsInfo[])
          .flatMap((server) => {
            if (!server.vendorId) return []
            return (server.models ?? [])
              .filter((model) => model.status === 0)
              .map((model) => ({
                id: model.id ?? 0,
                name: model.modelName ?? '',
                vendorId: server.vendorId as number,
              }))
          })
          .filter((model) => model.id && model.name)
        : []
      setAllModels(nextModels)

      if (validVendors.length === 0) {
        setSelectedVendorId(null)
      } else {
        const selectedModel = value.length > 0
          ? nextModels.find((model) => value.includes(String(model.id)))
          : undefined

        if (selectedModel) {
          setSelectedVendorId(selectedModel.vendorId)
        } else {
          setSelectedVendorId((prev) => prev ?? validVendors[0].id)
        }
      }

      setLoading(false)
    }

    fetchData()
  }, [open, value])

  const vendorModelCounts = useMemo(() => {
    const counts: Record<number, number> = {}
    allModels.forEach((model) => {
      if (searchQuery) {
        if (model.name.toLowerCase().includes(searchQuery.toLowerCase())) {
          counts[model.vendorId] = (counts[model.vendorId] || 0) + 1
        }
      } else {
        counts[model.vendorId] = (counts[model.vendorId] || 0) + 1
      }
    })
    return counts
  }, [allModels, searchQuery])

  const filteredModels = useMemo(() => {
    if (!selectedVendorId) return []
    return allModels.filter((model) => {
      const matchVendor = model.vendorId === selectedVendorId
      const matchSearch = searchQuery
        ? model.name.toLowerCase().includes(searchQuery.toLowerCase())
        : true
      return matchVendor && matchSearch
    })
  }, [allModels, selectedVendorId, searchQuery])

  const selectedModels = useMemo(() => {
    return allModels.filter((m) => internalSelectedIds.includes(String(m.id)))
  }, [allModels, internalSelectedIds])

  const handleToggleModel = useCallback(
    (modelId: string) => {
      let newIds: string[]
      if (mode === 'single') {
        newIds = [modelId]
      } else if (internalSelectedIds.includes(modelId)) {
        newIds = internalSelectedIds.filter((id) => id !== modelId)
      } else {
        newIds = [...internalSelectedIds, modelId]
      }
      setInternalSelectedIds(newIds)
    },
    [internalSelectedIds, mode]
  )

  const handleRemove = useCallback((modelId: string) => {
    setInternalSelectedIds((prev) => prev.filter((id) => id !== modelId))
  }, [])

  const handleSubmit = useCallback(() => {
    if (required && internalSelectedIds.length === 0) {
      return
    }
    onChange?.(internalSelectedIds, selectedModels)
    onOpenChange(false)
  }, [internalSelectedIds, onChange, onOpenChange, required, selectedModels])

  return (
    <DialogComp
      open={open}
      setOpen={onOpenChange}
      title={t('common.selectModel')}
      className='h-[600px] flex flex-col'
      boxClassName='flex flex-1 flex-col overflow-hidden p-0'
      footer={false}
    >
      <div className='flex flex-1 overflow-hidden'>
        <div className='flex min-w-[600px] flex-1 flex-col border-r'>
          <div className='flex h-[65px] items-center border-b px-4'>
            <div className='relative flex-1'>
              <Search className='absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground' />
              <Input
                placeholder={t('common.searchModelName')}
                className='pl-9'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className='flex flex-1 overflow-hidden'>
            <ScrollArea className='w-[200px] border-r bg-muted/10'>
              <div className='flex flex-col gap-1 p-2'>
                {vendors.map((vendor) => {
                  const count = vendorModelCounts[vendor.id] || 0
                  if (searchQuery && count === 0) return null

                  return (
                    <button
                      key={vendor.id}
                      onClick={() => setSelectedVendorId(vendor.id)}
                      className={cn(
                        'flex w-full items-center justify-between rounded-sm px-3 py-2 text-sm transition-colors hover:bg-muted',
                        selectedVendorId === vendor.id
                          ? 'border border-border bg-background shadow-sm'
                          : 'transparent'
                      )}
                    >
                      <div className='flex items-center gap-2 overflow-hidden'>
                        <VendorIcon icon={vendor.icon} name={vendor.name} />
                        <span className='truncate font-medium'>{vendor.name}</span>
                      </div>
                      <span className='text-xs text-muted-foreground'>{count}</span>
                    </button>
                  )
                })}
              </div>
            </ScrollArea>

            <ScrollArea className='flex-1 bg-background p-4'>
              {loading ? (
                <Loading loading={loading} />
              ) : filteredModels.length === 0 ? (
                <EmptyComp title={t('common.noModel')} />
              ) : (
                <div className='grid grid-cols-1 gap-3'>
                  {filteredModels.map((model) => {
                    const isSelected = internalSelectedIds.includes(String(model.id))
                    return (
                      <div
                        key={model.id}
                        onClick={() => handleToggleModel(String(model.id))}
                        className={cn(
                          'flex cursor-pointer items-center justify-between rounded-sm border p-3 transition-all hover:bg-muted/50',
                          isSelected ? 'border-primary bg-primary/5' : 'border-border'
                        )}
                      >
                        <div className='flex flex-col gap-1'>
                          <span className='font-medium'>{model.name}</span>
                          <span className='text-xs text-muted-foreground'>
                            {model.updatedTime || model.createdTime} {t('common.updated')}
                          </span>
                        </div>
                        {mode === 'multiple' ? (
                          <Checkbox checked={isSelected} />
                        ) : (
                          <div
                            className={cn(
                              'h-4 w-4 rounded-full border border-primary',
                              isSelected && 'bg-primary'
                            )}
                          >
                            {isSelected && (
                              <div className='flex h-full items-center justify-center'>
                                <div className='h-2 w-2 rounded-full bg-background' />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>

        <div className='flex min-w-[280px] flex-1 flex-col bg-muted/10'>
          <div className='flex h-[65px] items-center justify-between border-b px-4'>
            <span className='font-medium'>
              {t('common.selected')} ({internalSelectedIds.length})
            </span>
            {internalSelectedIds.length > 0 && (
              <Button
                variant='ghost'
                className='text-error hover:text-error/80'
                onClick={() => setInternalSelectedIds([])}
              >
                {t('common.clearAll')}
              </Button>
            )}
          </div>

          <ScrollArea className='flex-1 p-4'>
            <div className='flex flex-col gap-2'>
              {selectedModels.map((model) => (
                <div
                  key={model.id}
                  className='group flex items-start justify-between gap-2 rounded-sm border bg-background p-3 shadow-sm'
                >
                  <div className='min-w-0 flex flex-col gap-1'>
                    <span className='whitespace-nowrap text-sm font-medium'>
                      {model.name}
                    </span>
                    <span className='whitespace-nowrap text-xs text-muted-foreground'>
                      {model.updatedTime || model.createdTime} {t('common.updated')}
                    </span>
                  </div>
                  <button
                    onClick={() => handleRemove(String(model.id))}
                    className='shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100'
                  >
                    <X className='h-4 w-4' />
                  </button>
                </div>
              ))}

              {selectedModels.length === 0 && (
                <div className='py-8 text-center text-sm text-muted-foreground'>
                  {t('common.noSelection')}
                </div>
              )}
            </div>
          </ScrollArea>

          <div className='border-t bg-background p-4'>
            <div className='flex justify-end gap-2'>
              <Button variant='outline' onClick={() => onOpenChange(false)}>
                {t('common.cancel')}
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={required && internalSelectedIds.length === 0}
              >
                {t('common.confirm')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </DialogComp>
  )
}
