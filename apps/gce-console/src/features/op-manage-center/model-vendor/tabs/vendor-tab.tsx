import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable'

import { cn } from '@/lib/utils'
import EmptyComp from '@/components/common/empty-comp'

import { useToast } from '@/hooks/use-toast'
import { useConfirm } from '@/hooks/use-confirm'

import {
  modelVendorListGet,
  modelVendorCreatePost,
  modelVendorUpdatePost,
  modelVendorDeletePost,
  modelVendorStatusPost,
  modelVendorOrderPost,
} from '@/servers/api/atai-agent-platform/v1/v1'
import { VendorCard, VendorForm, type VendorFormRef } from '../components'
import type { ModelVendorResponse } from '../types'

const VENDOR_STATUS = {
  ENABLED: 1,
  DISABLED: 0,
}

export function VendorTab() {
  const { t } = useTranslation()
  const { toast, message } = useToast()
  const { confirm } = useConfirm()
  const toastRef = useRef(toast)
  toastRef.current = toast

  const [_loading, setLoading] = useState(false)
  const [inUseVendors, setInUseVendors] = useState<ModelVendorResponse[]>([])
  const [disabledVendors, setDisabledVendors] = useState<ModelVendorResponse[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create')
  const [editingVendor, setEditingVendor] = useState<ModelVendorResponse | null>(null)
  const formRef = useRef<VendorFormRef>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  )

  //加载厂商列表
  const loadVendors = useCallback(async () => {
    setLoading(true)
    try {
      const res = await modelVendorListGet({})
      if (res.data) {
        const list = res.data as unknown as ModelVendorResponse[]
        setInUseVendors(list.filter((item) => item.status === VENDOR_STATUS.ENABLED))
        setDisabledVendors(list.filter((item) => item.status === VENDOR_STATUS.DISABLED))
      }
    } catch {
      toastRef.current.error(t('page.opManageCenter.modelVendor.vendor.getVendorListFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadVendors()
  }, [loadVendors])

  //打开创建厂商弹窗
  const openCreateDialog = useCallback(() => {
    setDialogMode('create')
    setEditingVendor(null)
    formRef.current?.reset()
    setDialogOpen(true)
  }, [])

  const openEditDialog = useCallback((vendor: ModelVendorResponse) => {
    setDialogMode('edit')
    setEditingVendor(vendor)
    setDialogOpen(true)
  }, [])

  //处理厂商表单提交
  const handleFormSubmit = useCallback(
    async (values: { name: string; icon: string; type: string }) => {
      try {
        if (dialogMode === 'create') {
          await modelVendorCreatePost({
            name: values.name,
            icon: values.icon,
            type: values.type,
          })
          message({ description: t('page.opManageCenter.modelVendor.vendor.createSuccess'), variant: 'success' })
        } else if (editingVendor) {
          await modelVendorUpdatePost({
            id: editingVendor.id,
            name: values.name,
            icon: values.icon,
          })
          message({ description: t('page.opManageCenter.modelVendor.vendor.updateSuccess'), variant: 'success' })
        }
        setDialogOpen(false)
        loadVendors()
      } catch {
        toast.error(dialogMode === 'create' ? t('page.opManageCenter.modelVendor.vendor.createFailed') : t('page.opManageCenter.modelVendor.vendor.updateFailed'))
      }
    },
    [dialogMode, editingVendor, toast, message, loadVendors, t]
  )

  const handleDisable = useCallback(
    (vendor: ModelVendorResponse) => {
      confirm({
        desc: t('page.opManageCenter.modelVendor.vendor.confirmDisable'),
        destructive: true,
        async onOk() {
          try {
            await modelVendorStatusPost({ vendor_id: vendor.id, status: VENDOR_STATUS.DISABLED })
            message({ description: t('page.opManageCenter.modelVendor.vendor.disableSuccess'), variant: 'success' })
            loadVendors()
          } catch {
            toast.error(t('page.opManageCenter.modelVendor.vendor.disableFailed'))
          }
        },
      })
    },
    [confirm, message, loadVendors, toast, t]
  )

  const handleEnable = useCallback(
    (vendor: ModelVendorResponse) => {
      modelVendorStatusPost({ vendor_id: vendor.id, status: VENDOR_STATUS.ENABLED })
        .then(() => {
          message({ description: t('page.opManageCenter.modelVendor.vendor.enableSuccess'), variant: 'success' })
          loadVendors()
        })
        .catch(() => {
          toast.error(t('page.opManageCenter.modelVendor.vendor.enableFailed'))
        })
    },
    [message, loadVendors, toast, t]
  )

  const handleDelete = useCallback(
    (vendor: ModelVendorResponse) => {
      confirm({
        desc: t('page.opManageCenter.modelVendor.vendor.confirmDelete'),
        destructive: true,
        async onOk() {
          try {
            await modelVendorDeletePost({ vendor_id: vendor.id })
            message({ description: t('page.opManageCenter.modelVendor.vendor.deleteSuccess'), variant: 'success' })
            loadVendors()
          } catch {
            toast.error(t('page.opManageCenter.modelVendor.vendor.deleteFailed'))
          }
        },
      })
    },
    [confirm, message, loadVendors, toast, t]
  )

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event
      if (!over || active.id === over.id) return

      const oldIndex = inUseVendors.findIndex((item) => item.id === active.id)
      const newIndex = inUseVendors.findIndex((item) => item.id === over.id)

      if (oldIndex === -1 || newIndex === -1) return

      const newOrder = arrayMove(inUseVendors, oldIndex, newIndex)
      setInUseVendors(newOrder)

      try {
        await modelVendorOrderPost({ vendor_ids: newOrder.map((v) => v.id) })
      } catch {
        toast.error(t('page.opManageCenter.modelVendor.vendor.sortFailed'))
        loadVendors()
      }
    },
    [inUseVendors, toast, loadVendors, t]
  )

  const inUseVendorIds = useMemo(
    () => inUseVendors.map((item) => item.id),
    [inUseVendors]
  )

  return (
    <div className='flex-1 flex flex-col gap-6 overflow-hidden'>
      <div className='flex items-center gap-2'>
        <span className='text-base font-medium'>{t('page.opManageCenter.modelVendor.vendor.inUseVendors')}</span>
        <span className='text-xs text-muted-foreground'>{t('page.opManageCenter.modelVendor.vendor.dragToSort')}</span>
      </div>

      <div className='flex-1 overflow-auto rounded-[12px] border border-border bg-muted/10 p-4'>
        {inUseVendors.length === 0 ? (
          <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
            <div
              onClick={openCreateDialog}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-[10px] border border-border bg-background px-4 py-3 shadow-sm transition-all',
                'hover:border-primary/50 hover:bg-muted/50 active:scale-[0.98]'
              )}
            >
              <div
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-[8px] border border-border bg-muted/40',
                  'text-muted-foreground'
                )}
              >
                <Plus className='h-5 w-5' />
              </div>
              <div className='text-base font-medium text-muted-foreground'>{t('page.opManageCenter.modelVendor.vendor.add')}</div>
            </div>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={inUseVendorIds} strategy={rectSortingStrategy}>
              <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
                <div
                  onClick={openCreateDialog}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-[10px] border border-border bg-background px-4 py-3 shadow-sm transition-all',
                    'hover:border-primary/50 hover:bg-muted/50 active:scale-[0.98]'
                  )}
                >
                  <div
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-[8px] border border-border bg-muted/40',
                      'text-muted-foreground'
                    )}
                  >
                    <Plus className='h-5 w-5' />
                  </div>
                  <div className='text-base font-medium text-muted-foreground'>{t('page.opManageCenter.modelVendor.vendor.add')}</div>
                </div>
                {inUseVendors.map((vendor) => (
                  <VendorCard
                    key={vendor.id}
                    vendor={vendor}
                    draggable
                    onEdit={openEditDialog}
                    onDisable={handleDisable}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      <div className='flex items-center justify-between'>
        <div className='text-base font-medium'>{t('page.opManageCenter.modelVendor.vendor.disabledVendors')}</div>
      </div>

      <div className='flex-1 overflow-auto rounded-[12px] border border-dashed border-border bg-muted/5 p-4'>
        {disabledVendors.length === 0 ? (
          <EmptyComp title={t('page.opManageCenter.modelVendor.vendor.noDisabledVendors')} description='NO DISABLED VENDOR' />
        ) : (
          <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3'>
            {disabledVendors.map((vendor) => (
              <VendorCard
                key={vendor.id}
                vendor={vendor}
                onEdit={openEditDialog}
                onEnable={handleEnable}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>

      <VendorForm
        ref={formRef}
        mode={dialogMode}
        open={dialogOpen}
        initialData={editingVendor}
        onSubmit={handleFormSubmit}
        onOpenChange={setDialogOpen}
      />
    </div>
  )
}
