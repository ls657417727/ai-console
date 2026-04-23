import { useState, useEffect, useCallback } from 'react'
import { assistantInfoGet, workflowVersionsGet } from '@/servers'
import { agentSceneTagListGet } from '@/servers/api/atai-agent-platform/v1/v1'
import {
  Checkbox,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@gce/ui'
import { ChevronRight, Folder, FolderOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { AppType } from '../flow/app'

type TagTreeNode = {
  id: number
  tagName: string
  key: string
  parentId: number
  status: number
  displayOrder: number
  children: TagTreeNode[]
}

export type PublishTagItem = {
  id: number
  name: string
}

type PublishTagDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  resourceId: string
  resourceType: AppType
  selectedTags?: PublishTagItem[]
  selectedTagKeys?: string[]
  onConfirm?: (tags: PublishTagItem[]) => void
}

const guardRequest = async <T,>(
  promise: Promise<{ data?: T; error?: unknown }>
) => {
  const result = await promise
  if (result.error) throw result.error
  return result.data
}

const buildSelectedTagItems = (
  nodes: TagTreeNode[],
  selectedTagIds: Set<number>,
  fallbackTags?: PublishTagItem[]
) => {
  const tagMap = new Map<number, string>(
    (fallbackTags ?? []).map((tag) => [tag.id, tag.name])
  )

  const traverse = (node: TagTreeNode) => {
    tagMap.set(node.id, node.tagName)
    node.children?.forEach(traverse)
  }

  nodes.forEach(traverse)

  return Array.from(selectedTagIds)
    .map((id) => {
      const name = tagMap.get(id)?.trim() ?? ''
      if (!name) return null
      return { id, name }
    })
    .filter((item): item is PublishTagItem => !!item)
}

export default function PublishTagDialog({
  open,
  onOpenChange,
  resourceId,
  resourceType,
  selectedTags,
  selectedTagKeys,
  onConfirm,
}: PublishTagDialogProps) {
  const { t } = useTranslation('flow')
  const { activeSpace } = useAuth()
  const [tagTree, setTagTree] = useState<TagTreeNode[]>([])
  const [selectedTagIds, setSelectedTagIds] = useState<Set<number>>(new Set())
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(false)
  // 父节点映射: childId -> parentId
  const [parentMap, setParentMap] = useState<Map<number, number>>(new Map())
  // 子节点映射: parentId -> childIds[]
  const [childrenMap, setChildrenMap] = useState<Map<number, number[]>>(
    new Map()
  )

  // 构建父子关系映射
  const buildParentMap = (nodes: TagTreeNode[]) => {
    const newParentMap = new Map<number, number>()
    const newChildrenMap = new Map<number, number[]>()

    const traverse = (node: TagTreeNode) => {
      // 添加父子关系
      if (node.parentId !== 0) {
        newParentMap.set(node.id, node.parentId)
        const children = newChildrenMap.get(node.parentId) || []
        children.push(node.id)
        newChildrenMap.set(node.parentId, children)
      }
      // 递归处理子节点
      node.children?.forEach(traverse)
    }

    // 遍历所有根节点
    nodes.forEach((node) => traverse(node))

    setParentMap(newParentMap)
    setChildrenMap(newChildrenMap)
  }

  // 获取所有祖先节点ID
  const getAncestors = (id: number): number[] => {
    const ancestors: number[] = []
    let current = id
    while (parentMap.has(current)) {
      const parent = parentMap.get(current)!
      ancestors.push(parent)
      current = parent
    }
    return ancestors
  }

  // 获取所有后代节点ID
  const getDescendants = (id: number): number[] => {
    const descendants: number[] = []
    const stack = [id]
    while (stack.length > 0) {
      const current = stack.pop()!
      const children = childrenMap.get(current) || []
      children.forEach((child) => {
        descendants.push(child)
        stack.push(child)
      })
    }
    return descendants
  }

  const buildTagMaps = (nodes: TagTreeNode[]) => {
    const keyToId = new Map<string, number>()

    const traverse = (node: TagTreeNode) => {
      keyToId.set(node.key, node.id)
      node.children?.forEach(traverse)
    }

    nodes.forEach(traverse)
    return { keyToId }
  }

  const fetchTags = useCallback(async (): Promise<TagTreeNode[]> => {
    const res = await agentSceneTagListGet({ status: 1 })
    if (!res?.data) return []

    const treeData = res.data as unknown as TagTreeNode[]
    setTagTree(treeData)
    buildParentMap(treeData)

    const allParentIds = treeData
      .filter((node) => node.children && node.children.length > 0)
      .map((node) => node.id)
    setExpandedIds(new Set(allParentIds))
    return treeData
  }, [])

  // 获取当前资源已选中的标签
  const fetchSelectedTags = useCallback(async (): Promise<PublishTagItem[]> => {
    if (!resourceId || !activeSpace?.id) return []

    try {
      if (resourceType === AppType.ASSISTANT) {
        const res = await guardRequest(
          assistantInfoGet({
            assistant_id: Number(resourceId),
            space_id: activeSpace.id,
          })
        )
        if (res) {
          const tags =
            (res as { tags?: Array<{ id: number; name: string }> }).tags ?? []
          return tags.map((tag) => ({
            id: tag.id,
            name: tag.name,
          }))
        }
      } else if (resourceType === AppType.FLOW) {
        const res = await guardRequest(
          workflowVersionsGet({
            flow_id: Number(resourceId),
            space_id: activeSpace.id,
          })
        )
        if (res?.list && res.list.length > 0) {
          const currentVersion =
            res.list.find((v) => v.isCurrent === 1) ?? res.list[0]
          const tags =
            (currentVersion as { tags?: Array<{ id: number; name: string }> })
              .tags ?? []
          return tags.map((tag) => ({
            id: tag.id,
            name: tag.name,
          }))
        }
      }
    } catch (error) {
      console.error('Failed to fetch selected tags:', error)
    }
    return []
  }, [resourceId, resourceType, activeSpace?.id])

  useEffect(() => {
    if (!open) return

    let cancelled = false
    const syncDialogState = async () => {
      setLoading(true)
      try {
        const treeData = await fetchTags()
        const currentSelectedTags =
          selectedTags !== undefined ? selectedTags : await fetchSelectedTags()
        const nextSelectedIds = new Set(currentSelectedTags.map((tag) => tag.id))
        const currentSelectedTagKeys = selectedTagKeys ?? []
        if (currentSelectedTagKeys.length > 0) {
          const { keyToId } = buildTagMaps(treeData)
          currentSelectedTagKeys.forEach((tagKey) => {
            const tagId = keyToId.get(tagKey)
            if (tagId !== undefined) {
              nextSelectedIds.add(tagId)
            }
          })
        }
        if (!cancelled) {
          setSelectedTagIds(nextSelectedIds)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void syncDialogState()

    return () => {
      cancelled = true
    }
  }, [open, fetchTags, fetchSelectedTags, selectedTagKeys, selectedTags])

  // 切换展开/折叠
  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // 切换选中状态
  const toggleSelect = (id: number) => {
    setSelectedTagIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        // 取消选中时，同时取消所有子节点
        next.delete(id)
        const descendants = getDescendants(id)
        descendants.forEach((d) => next.delete(d))
      } else {
        // 选中时，同时选中所有父节点
        next.add(id)
        const ancestors = getAncestors(id)
        ancestors.forEach((a) => next.add(a))
      }
      return next
    })
  }

  // 渲染树形节点
  const renderTreeNode = (node: TagTreeNode, level: number = 0) => {
    const hasChildren = node.children && node.children.length > 0
    const isExpanded = expandedIds.has(node.id)
    const isSelected = selectedTagIds.has(node.id)

    return (
      <div key={node.id}>
        <div
          className='flex h-8 cursor-pointer items-center gap-2 rounded-sm px-2 hover:bg-[#EBF0FF] dark:hover:bg-gray-700'
          style={{ paddingLeft: `${level * 16 + 8}px` }}
        >
          {hasChildren ? (
            <button
              type='button'
              onClick={() => toggleExpand(node.id)}
              className='rounded p-0.5 hover:bg-gray-200'
            >
              <ChevronRight
                className={`size-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
              />
            </button>
          ) : (
            <span className='w-5' />
          )}
          <Checkbox
            checked={isSelected}
            onCheckedChange={() => toggleSelect(node.id)}
          />
          {hasChildren ? (
            isExpanded ? (
              <FolderOpen className='size-4 text-yellow-500' />
            ) : (
              <Folder className='size-4 text-yellow-500' />
            )
          ) : null}
          <span className='text-sm'>{node.tagName}</span>
        </div>
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map((child) => renderTreeNode(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[400px]'>
        <DialogHeader>
          <DialogTitle>{t('selectTags')}</DialogTitle>
        </DialogHeader>
        <div className='max-h-[300px] overflow-y-auto'>
          {tagTree.map((node) => renderTreeNode(node))}
        </div>
        <div className='mt-4 flex justify-end gap-2'>
          <button
            type='button'
            className='border-input bg-background hover:bg-accent rounded-md border px-4 py-2 text-sm'
            onClick={() => onOpenChange(false)}
          >
            {t('cancel')}
          </button>
          <button
            type='button'
            className='bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-4 py-2 text-sm'
            onClick={() => {
              onConfirm?.(
                buildSelectedTagItems(tagTree, selectedTagIds, selectedTags)
              )
              onOpenChange(false)
            }}
            disabled={loading}
          >
            {t('confirm')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
