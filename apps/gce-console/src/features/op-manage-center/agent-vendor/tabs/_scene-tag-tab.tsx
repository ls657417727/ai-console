import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import Loading from '@/components/common/loading'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import {
  agentSceneTagCreatePost,
  agentSceneTagDeletePost,
  agentSceneTagListGet,
  agentSceneTagOrderPost,
  agentSceneTagStatusPost,
  agentSceneTagUpdatePost,
} from '@/servers/api/atai-agent-platform/v1/v1'
import type { AgentSceneTagResponse } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

import { SceneTagCard } from '../components/scene-tag-card'
import {
  SceneTagDialog,
  type SceneTagFormValues,
} from '../components/scene-tag-dialog'

const TAG_STATUS = {
  ENABLED: 1,
  DISABLED: 0,
}

const sortByOrder = (list: AgentSceneTagResponse[]) =>
  [...list].sort((a, b) => a.displayOrder - b.displayOrder)

const updateTagInList = (
  list: AgentSceneTagResponse[],
  nextTag: AgentSceneTagResponse
) => list.map((item) => (item.id === nextTag.id ? { ...item, ...nextTag } : item))

const removeTagFromList = (list: AgentSceneTagResponse[], id: number) =>
  list.filter((item) => item.id !== id)

export function SceneTagTab() {
  const { toast, message } = useToast()
  const { t } = useTranslation()
  const toastRef = useRef(toast)
  toastRef.current = toast
  const { confirm } = useConfirm()
  const [loading, setLoading] = useState(false)
  const [enabledTags, setEnabledTags] = useState<AgentSceneTagResponse[]>([])
  const [disabledTags, setDisabledTags] = useState<AgentSceneTagResponse[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create')
  const [editingTag, setEditingTag] = useState<AgentSceneTagResponse | null>(null)
  const [saving, setSaving] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  )

  const loadTags = useCallback(async () => {
    setLoading(true)
    try {
      const [enabledResult, disabledResult] = await Promise.all([
        agentSceneTagListGet({ status: TAG_STATUS.ENABLED }),
        agentSceneTagListGet({ status: TAG_STATUS.DISABLED }),
      ])
      if (enabledResult.error || disabledResult.error) {
        toastRef.current.error(t('page.agentVendor.sceneTag.message.getListFailed'))
        return
      }
      setEnabledTags(sortByOrder(enabledResult.data ?? []))
      setDisabledTags(sortByOrder(disabledResult.data ?? []))
    } catch {
      toastRef.current.error(t('page.agentVendor.sceneTag.message.getListFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadTags()
  }, [loadTags])

  const openCreateDialog = useCallback(() => {
    setDialogMode('create')
    setEditingTag(null)
    setDialogOpen(true)
  }, [])

  const openEditDialog = useCallback((tag: AgentSceneTagResponse) => {
    setDialogMode('edit')
    setEditingTag(tag)
    setDialogOpen(true)
  }, [])

  const handleDialogSubmit = useCallback(
    async (values: SceneTagFormValues) => {
      if (saving) return
      setSaving(true)
      try {
        if (dialogMode === 'create') {
          const { data, error } = await agentSceneTagCreatePost({
            tagName: values.tagName,
            key: values.key,
            parentId: values.parentId,
            displayOrder: values.displayOrder,
          })
          if (error) {
            toast.error(t('page.agentVendor.sceneTag.message.createFailed'))
            return
          }
          if (!data) {
            loadTags()
          } else if (data.status === TAG_STATUS.DISABLED) {
            setDisabledTags((prev) => sortByOrder([...prev, data]))
          } else {
            setEnabledTags((prev) => sortByOrder([...prev, data]))
          }
          message({
            description: t('page.agentVendor.sceneTag.message.createSuccess'),
            variant: 'success',
          })
        } else if (editingTag) {
          const { data, error } = await agentSceneTagUpdatePost({
            id: editingTag.id,
            tagName: values.tagName,
            key: values.key,
            parentId: values.parentId,
            displayOrder: values.displayOrder,
          })
          if (error) {
            toast.error(t('page.agentVendor.sceneTag.message.editFailed'))
            return
          }
          if (!data) {
            loadTags()
          } else if (data.status === TAG_STATUS.DISABLED) {
            setDisabledTags((prev) => sortByOrder(updateTagInList(prev, data)))
            setEnabledTags((prev) => removeTagFromList(prev, data.id))
          } else {
            setEnabledTags((prev) => sortByOrder(updateTagInList(prev, data)))
            setDisabledTags((prev) => removeTagFromList(prev, data.id))
          }
          message({
            description: t('page.agentVendor.sceneTag.message.editSuccess'),
            variant: 'success',
          })
        }
        setDialogOpen(false)
      } finally {
        setSaving(false)
      }
    },
    [dialogMode, editingTag, loadTags, message, saving, t, toast]
  )

  const handleDisable = useCallback(
    (tag: AgentSceneTagResponse) => {
      confirm({
        desc: t('page.agentVendor.sceneTag.confirm.disableDesc'),
        destructive: true,
        async onOk() {
          const { data, error } = await agentSceneTagStatusPost({
            tag_id: tag.id,
            status: TAG_STATUS.DISABLED,
          })
          if (error) {
            toast.error(t('page.agentVendor.sceneTag.message.disableFailed'))
            return
          }
          if (!data) {
            loadTags()
          } else {
            setEnabledTags((prev) => removeTagFromList(prev, data.id))
            setDisabledTags((prev) => sortByOrder([...prev, data]))
          }
          message({
            description: t('page.agentVendor.sceneTag.message.disableSuccess'),
            variant: 'success',
          })
        },
      })
    },
    [confirm, loadTags, message, t, toast]
  )

  const handleEnable = useCallback(
    async (tag: AgentSceneTagResponse) => {
      const { data, error } = await agentSceneTagStatusPost({
        tag_id: tag.id,
        status: TAG_STATUS.ENABLED,
      })
      if (error) {
        toast.error(t('page.agentVendor.sceneTag.message.enableFailed'))
        return
      }
      if (!data) {
        loadTags()
      } else {
        setDisabledTags((prev) => removeTagFromList(prev, data.id))
        setEnabledTags((prev) => sortByOrder([...prev, data]))
      }
      message({
        description: t('page.agentVendor.sceneTag.message.enableSuccess'),
        variant: 'success',
      })
    },
    [loadTags, message, t, toast]
  )

  const handleDelete = useCallback(
    (tag: AgentSceneTagResponse) => {
      confirm({
        desc: t('page.agentVendor.sceneTag.confirm.deleteIrreversibleDesc'),
        destructive: true,
        async onOk() {
          const { error } = await agentSceneTagDeletePost({ tag_id: tag.id })
          if (error) {
            toast.error(t('page.agentVendor.sceneTag.message.deleteFailed'))
            return
          }
          setEnabledTags((prev) => removeTagFromList(prev, tag.id))
          setDisabledTags((prev) => removeTagFromList(prev, tag.id))
          message({
            description: t('page.agentVendor.sceneTag.message.deleteSuccess'),
            variant: 'success',
          })
        },
      })
    },
    [confirm, message, t, toast]
  )

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event
      if (!over || active.id === over.id) return

      const oldIndex = enabledTags.findIndex((item) => item.id === active.id)
      const newIndex = enabledTags.findIndex((item) => item.id === over.id)

      if (oldIndex === -1 || newIndex === -1) return

      const nextOrder = arrayMove(enabledTags, oldIndex, newIndex).map((item, index) => ({
        ...item,
        displayOrder: index + 1,
      }))
      setEnabledTags(nextOrder)

      const { error } = await agentSceneTagOrderPost({
        tag_ids: nextOrder.map((item) => item.id),
      })
      if (error) {
        toast.error(t('page.agentVendor.sceneTag.message.sortFailed'))
        loadTags()
      }
    },
    [enabledTags, loadTags, t, toast]
  )

  const enabledTagIds = useMemo(
    () => enabledTags.map((item) => item.id),
    [enabledTags]
  )

  return (
    <div className='flex-1 flex flex-col gap-6 overflow-hidden'>
      <div className='flex items-center gap-2'>
        <span className='text-base font-medium'>
          {t('page.agentVendor.sceneTag.enabledTags')}
        </span>
        <span className='text-xs text-muted-foreground'>
          {t('page.agentVendor.sceneTag.dragToSort')}
        </span>
      </div>

      <div className='flex-1 overflow-auto rounded-[12px] border border-border bg-muted/10 p-4'>
        {loading ? (
          <Loading loading className='flex-1' />
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'>
              <div
                onClick={openCreateDialog}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-[10px] border border-dashed border-border bg-background px-4 py-3 shadow-sm transition-shadow',
                  'hover:border-primary/50 hover:bg-muted/40 active:scale-[0.98]'
                )}
              >
                <div className='flex h-10 w-10 items-center justify-center rounded-[8px] border border-border bg-muted/30 text-muted-foreground'>
                  <Plus className='h-5 w-5' />
                </div>
                <div className='text-base font-medium text-muted-foreground'>
                  {t('page.agentVendor.sceneTag.actions.add')}
                </div>
              </div>
              <SortableContext items={enabledTagIds} strategy={rectSortingStrategy}>
                {enabledTags.map((tag) => (
                  <SceneTagCard
                    key={tag.id}
                    tag={tag}
                    variant='enabled'
                    draggable
                    onEdit={openEditDialog}
                    onDisable={handleDisable}
                    onDelete={handleDelete}
                  />
                ))}
              </SortableContext>
            </div>
          </DndContext>
        )}
      </div>

      <div className='flex items-center gap-2'>
        <span className='text-base font-medium'>
          {t('page.agentVendor.sceneTag.disabledTags')}
        </span>
        <span className='text-xs text-muted-foreground'>
          {t('page.agentVendor.sceneTag.disabledTip')}
        </span>
      </div>

      <div className='overflow-auto rounded-[12px] border border-border bg-muted/5 p-4'>
        {loading ? (
          <Loading loading className='flex-1' />
        ) : disabledTags.length ? (
          <div className='grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'>
            {disabledTags.map((tag) => (
              <SceneTagCard
                key={tag.id}
                tag={tag}
                variant='disabled'
                onEdit={openEditDialog}
                onEnable={handleEnable}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <div className='flex items-center justify-center py-8 text-sm text-muted-foreground'>
            {t('page.agentVendor.sceneTag.noDisabledTags')}
          </div>
        )}
      </div>

      <SceneTagDialog
        open={dialogOpen}
        mode={dialogMode}
        initialValue={
          editingTag
            ? {
                tagName: editingTag.tagName,
                key: editingTag.key,
                parentId: editingTag.parentId,
                displayOrder: editingTag.displayOrder,
              }
            : undefined
        }
        loading={saving}
        onOpenChange={setDialogOpen}
        onSubmit={handleDialogSubmit}
      />
    </div>
  )
}
