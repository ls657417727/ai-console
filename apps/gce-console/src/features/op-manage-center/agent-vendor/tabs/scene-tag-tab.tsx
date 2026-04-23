import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { Button, ScrollArea } from '@gce/ui'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import {
  agentSceneTagCreatePost,
  agentSceneTagDeletePost,
  agentSceneTagListGet,
  agentSceneTagStatusPost,
  agentSceneTagUpdatePost,
} from '@/servers/api/atai-agent-platform/v1/v1'
import type { AgentSceneTagResponse } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'

import {
  SceneTagDialog,
  type SceneTagFormValues,
  type SceneTagParentDefaultValue,
  type SceneTagParentOption,
} from '../components/scene-tag-dialog'

const TAG_STATUS = {
  ENABLED: 1,
  DISABLED: 0,
} as const

type SceneTagNode = AgentSceneTagResponse & {
  children?: SceneTagNode[]
}

const sortTagsByOrder = <T extends AgentSceneTagResponse>(list: T[]) =>
  [...list].sort((first, second) => first.displayOrder - second.displayOrder)

const flattenTags = (list: AgentSceneTagResponse[] = []) => {
  const result: AgentSceneTagResponse[] = []

  const walk = (items: AgentSceneTagResponse[]) => {
    items.forEach((item) => {
      const tag = { ...item }
      delete tag.children
      result.push(tag)

      if (item.children?.length) {
        walk(item.children)
      }
    })
  }

  walk(list)

  return result
}

const buildTagTree = (list: AgentSceneTagResponse[] = []): SceneTagNode[] => {
  const tagMap = new Map<number, SceneTagNode>()

  flattenTags(list).forEach((tag) => {
    tagMap.set(tag.id, { ...tag, children: [] })
  })

  const roots: SceneTagNode[] = []

  tagMap.forEach((tag) => {
    const parentId = tag.parentId

    if (parentId !== undefined && parentId !== null && tagMap.has(parentId)) {
      tagMap.get(parentId)?.children?.push(tag)
      return
    }

    roots.push(tag)
  })

  const sortTree = (nodes: SceneTagNode[]): SceneTagNode[] =>
    sortTagsByOrder(nodes).map((node) => {
      const children = node.children?.length
        ? sortTree(node.children)
        : undefined

      return { ...node, children }
    })

  return sortTree(roots)
}

const buildParentOptions = (
  tree: SceneTagNode[],
  disabledIds: Set<number>,
): SceneTagParentOption[] =>
  tree
    .filter((tag) => !disabledIds.has(tag.id))
    .map((tag) => {
      const children = tag.children?.length
        ? buildParentOptions(tag.children, disabledIds)
        : undefined

      return {
        id: String(tag.id),
        label: tag.tagName,
        value: String(tag.id),
        children,
      }
    })

const collectBlockedParentIds = (
  tagId: number,
  allTags: AgentSceneTagResponse[],
) => {
  const childrenMap = new Map<number, number[]>()
  const blockedIds = new Set<number>([tagId])

  allTags.forEach((tag) => {
    if (tag.parentId === undefined || tag.parentId === null) return

    const children = childrenMap.get(tag.parentId) ?? []
    children.push(tag.id)
    childrenMap.set(tag.parentId, children)
  })

  const walk = (parentId: number) => {
    childrenMap.get(parentId)?.forEach((childId) => {
      if (blockedIds.has(childId)) return

      blockedIds.add(childId)
      walk(childId)
    })
  }

  walk(tagId)

  return blockedIds
}

const findTagPath = (
  tree: SceneTagNode[],
  targetId?: number,
  currentPath: SceneTagNode[] = [],
): SceneTagNode[] => {
  if (targetId === undefined || targetId === null) return []

  for (const tag of tree) {
    const nextPath = [...currentPath, tag]

    if (tag.id === targetId) {
      return nextPath
    }

    const foundPath = findTagPath(tag.children ?? [], targetId, nextPath)
    if (foundPath.length) {
      return foundPath
    }
  }

  return []
}

export function SceneTagTab() {
  const [enabledTags, setEnabledTags] = useState<AgentSceneTagResponse[]>([])
  const [disabledTags, setDisabledTags] = useState<AgentSceneTagResponse[]>([])
  const [loading, setLoading] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create')
  const [editingTag, setEditingTag] = useState<AgentSceneTagResponse | null>(
    null,
  )
  const [saving, setSaving] = useState(false)

  const { message } = useToast()
  const { confirm } = useConfirm()
  const { t } = useTranslation()
  const messageRef = useRef(message)

  useEffect(() => {
    messageRef.current = message
  }, [message])

  const loadTags = useCallback(async () => {
    setLoading(true)
    const [enabledResponse, disabledResponse] = await Promise.all([
      agentSceneTagListGet({ status: TAG_STATUS.ENABLED }),
      agentSceneTagListGet({ status: TAG_STATUS.DISABLED }),
    ])

    if (enabledResponse.error || disabledResponse.error) {
      messageRef.current({
        title: enabledResponse.error?.message || disabledResponse.error?.message,
        variant: 'error',
      })
      setLoading(false)
      return
    }

    setEnabledTags(sortTagsByOrder(enabledResponse.data ?? []))
    setDisabledTags(sortTagsByOrder(disabledResponse.data ?? []))
    setLoading(false)
  }, [])

  useEffect(() => {
    loadTags()
  }, [loadTags])

  const enabledTree = useMemo(() => buildTagTree(enabledTags), [enabledTags])
  const disabledTree = useMemo(() => buildTagTree(disabledTags), [disabledTags])

  const allTags = useMemo(
    () => flattenTags([...enabledTags, ...disabledTags]),
    [disabledTags, enabledTags],
  )

  const allTagTree = useMemo(() => buildTagTree(allTags), [allTags])

  const blockedParentIds = useMemo(
    () =>
      editingTag
        ? collectBlockedParentIds(editingTag.id, allTags)
        : new Set<number>(),
    [allTags, editingTag],
  )

  const parentOptions = useMemo(
    () => buildParentOptions(allTagTree, blockedParentIds),
    [allTagTree, blockedParentIds],
  )

  const parentDefaultValue = useMemo<SceneTagParentDefaultValue[]>(
    () =>
      findTagPath(allTagTree, editingTag?.parentId).map((tag) => ({
        label: tag.tagName,
        value: String(tag.id),
      })),
    [allTagTree, editingTag?.parentId],
  )

  const openCreateDialog = () => {
    setDialogMode('create')
    setEditingTag(null)
    setDialogOpen(true)
  }

  const openEditDialog = (tag: AgentSceneTagResponse) => {
    setDialogMode('edit')
    setEditingTag(tag)
    setDialogOpen(true)
  }

  const handleDialogSubmit = async (values: SceneTagFormValues) => {
    setSaving(true)

    if (dialogMode === 'create') {
      const { error } = await agentSceneTagCreatePost({
        tagName: values.tagName,
        key: values.key,
        parentId: values.parentId,
        displayOrder: values.displayOrder,
      })

      if (error) {
        message({ title: error.message, variant: 'error' })
        setSaving(false)
        return
      }

      await loadTags()
      message({
        title: t('page.agentVendor.sceneTag.message.createSuccess'),
        variant: 'success',
      })
      setDialogOpen(false)
      setSaving(false)
      return
    }

    if (!editingTag) {
      setSaving(false)
      return
    }

    const { error } = await agentSceneTagUpdatePost({
      id: editingTag.id,
      tagName: values.tagName,
      key: values.key,
      parentId: values.parentId,
      displayOrder: values.displayOrder,
    })

    if (error) {
      message({ title: error.message, variant: 'error' })
      setSaving(false)
      return
    }

    await loadTags()
    message({
      title: t('page.agentVendor.sceneTag.message.editSuccess'),
      variant: 'success',
    })
    setDialogOpen(false)
    setSaving(false)
  }

  const handleStatusChange = async (
    tag: AgentSceneTagResponse,
    status: (typeof TAG_STATUS)[keyof typeof TAG_STATUS],
  ) => {
    const { error } = await agentSceneTagStatusPost({
      tag_id: tag.id,
      status,
    })

    if (error) {
      message({ title: error.message, variant: 'error' })
      return
    }

    await loadTags()
    message({
      title:
        status === TAG_STATUS.ENABLED
          ? t('page.agentVendor.sceneTag.message.enableSuccess')
          : t('page.agentVendor.sceneTag.message.disableSuccess'),
      variant: 'success',
    })
  }

  const handleDelete = (tag: AgentSceneTagResponse) => {
    confirm({
      title: t('page.agentVendor.sceneTag.confirm.deleteTitle'),
      desc: t('page.agentVendor.sceneTag.confirm.deleteDesc', {
        name: tag.tagName,
      }),
      confirmText: t('common.delete'),
      onOk: async () => {
        const { error } = await agentSceneTagDeletePost({ tag_id: tag.id })

        if (error) {
          message({ title: error.message, variant: 'error' })
          return
        }

        await loadTags()
        message({
          title: t('page.agentVendor.sceneTag.message.deleteSuccess'),
          variant: 'success',
        })
      },
    })
  }

  const columns: TableColumn<SceneTagNode>[] = [
    {
      key: 'tagName',
      title: t('page.agentVendor.sceneTag.fields.tagName'),
      dataIndex: 'tagName',
      minWidth: 220,
      render: (value) => (
        <span className=''>{value}</span>
      ),
    },
    {
      key: 'key',
      title: 'key',
      dataIndex: 'key',
      minWidth: 180,
      render: (value) => (
        <span className='text-text-regular'>{value || '-'}</span>
      ),
    },
    {
      key: 'status',
      title: t('page.agentVendor.sceneTag.fields.status'),
      dataIndex: 'status',
      width: 100,
      render: (_value, record) =>
        record?.status === TAG_STATUS.ENABLED ? (
          <span className=''>
            {t('common.enable')}
          </span>
        ) : (
          <span className='text-text-secondary'>
            {t('page.agentVendor.sceneTag.status.disabled')}
          </span>
        ),
    },
    {
      key: 'operate',
      title: t('page.agentVendor.sceneTag.fields.operate'),
      dataIndex: 'operate',
      width: 150,
      fixed: 'right',
      render: (_value, record) => {
        if (!record) return null

        const isEnabled = record.status === TAG_STATUS.ENABLED

        return (
          <div className='flex items-center'>
            <Button
              variant='link'
              className='h-auto p-0'
              onClick={(event) => {
                event.stopPropagation()
                openEditDialog(record)
              }}
            >
              {t('common.edit')}
            </Button>
            {isEnabled ? (
              <Button
                variant='link'
                className='h-auto p-0'
                onClick={(event) => {
                  event.stopPropagation()
                  handleStatusChange(record, TAG_STATUS.DISABLED)
                }}
              >
                {t('common.disable')}
              </Button>
            ) : (
              <Button
                variant='link'
                className='h-auto p-0'
                onClick={(event) => {
                  event.stopPropagation()
                  handleStatusChange(record, TAG_STATUS.ENABLED)
                }}
              >
                {t('common.enable')}
              </Button>
            )}
            <Button
              variant='link'
              className='h-auto p-0 text-error hover:text-error/80'
              onClick={(event) => {
                event.stopPropagation()
                handleDelete(record)
              }}
            >
              {t('common.delete')}
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <ScrollArea className='h-full pr-4'>
      <section className='mb-8'>
        <div className='mb-4 flex items-center justify-between'>
          <div>
            <h3 className='text-base font-semibold text-text-primary'>
              {t('page.agentVendor.sceneTag.enabledTags')}
            </h3>
            <p className='mt-1 text-sm text-text-secondary'>
              {t('page.agentVendor.sceneTag.enabledDesc')}
            </p>
          </div>
          <Button onClick={openCreateDialog}>
            <Plus className='mr-1 size-4' />
            {t('page.agentVendor.sceneTag.actions.addTag')}
          </Button>
        </div>

        <Table
          data={enabledTree}
          columns={columns}
          loading={loading}
          treeTable
          defaultExpandAll
          rowKey='id'
          boxClassName='h-[400px]'
        />
      </section>

      <section>
        <div className='mb-4'>
          <h3 className='text-base font-semibold text-text-primary'>
            {t('page.agentVendor.sceneTag.disabledTags')}
          </h3>
          <p className='mt-1 text-sm text-text-secondary'>
            {t('page.agentVendor.sceneTag.disabledDesc')}
          </p>
        </div>

        <Table
          data={disabledTree}
          columns={columns}
          loading={loading}
          treeTable
          defaultExpandAll
          rowKey='id'
          boxClassName='h-[300px]'
        />
      </section>

      <SceneTagDialog
        open={dialogOpen}
        mode={dialogMode}
        loading={saving}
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
        parentOptions={parentOptions}
        parentDefaultValue={parentDefaultValue}
        onOpenChange={setDialogOpen}
        onSubmit={handleDialogSubmit}
      />
    </ScrollArea>
  )
}
