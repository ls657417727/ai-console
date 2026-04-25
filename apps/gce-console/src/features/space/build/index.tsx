import { useEffect, useMemo, useRef, useState } from 'react'
import { Clock, Star } from 'lucide-react'
import dayjs from 'dayjs'
import userImg from '@/assets/imgs/user.png'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import AutoPagination from '@/components/pagination/auto-pagination'
import { TableLayout } from '@/components/table/table-layout'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { ConfirmDialog } from '@/components/common/confirm-dialog'
import EmptyComp from '@/components/common/empty-comp'
import { useAuth } from '@/context/auth-provider'
import { useFilePreview } from '@/hooks/use-file-preview'
import { useToast } from '@/hooks/use-toast'
import { useTable } from '@/hooks/use-table'
import { useTranslation } from 'react-i18next'
import {
  agentSquareCollectPost,
  assistantDeletePost,
  workflowCopyPost,
  workflowDeleteFlowByFlowIdPost,
  workflowListGet,
  type WorkflowListGetParams,
  type WorkflowPageVO,
} from '@/servers'
import {
  Button,
  Input,
  ScrollArea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@gce/ui'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { PlusIcon } from '@phosphor-icons/react'
import CreateAgentDialog from './CreateAgentDialog'

const PAGE_SIZE = 9

const FLOW_TYPE_KEY_MAP: Record<number, string> = {
  1: 'skill',
  2: 'workflow',
  3: 'assistant',
}

const STATUS_KEY_MAP: Record<number, string> = {
  1: 'unreleased',
  2: 'online',
  3: 'unreleased',
  4: 'modified',
  5: 'offline',
}

const DEFAULT_TAG_STYLE = { backgroundColor: '#F5F6FB', color: '#4E5969' }

const FLOW_TYPE_STYLE_MAP: Record<number, { backgroundColor: string; color: string }> = {
  1: { backgroundColor: '#E6F9F3', color: '#1F9D8A' },
  2: { backgroundColor: '#E8F3FF', color: '#2F77F1' },
  3: { backgroundColor: '#EEE7FD', color: '#7A45EB' },
}

const STATUS_STYLE_MAP: Record<number, { backgroundColor: string; color: string }> = {
  1: { backgroundColor: '#F2F3F5', color: '#4E5969' },
  2: { backgroundColor: '#E8F7EE', color: '#1D7A3D' },
  3: { backgroundColor: '#F2F3F5', color: '#4E5969' },
  4: { backgroundColor: '#E8F3FF', color: '#2F77F1' },
  5: { backgroundColor: '#FFF1F0', color: '#CF1322' },
}



type AppCardProps = {
  data: WorkflowCardData
  onEdit: () => void
  onCopy: () => void
  onCollect: () => void
  onDelete: () => void
}

type WorkflowCardData = WorkflowPageVO & {
  isCollected?: boolean
}

const AppCard = ({ data, onEdit, onCopy, onCollect, onDelete }: AppCardProps) => {
  const { t } = useTranslation('flow')
  const navigate = useNavigate()
  const logo = data.logo
  const { previewUrl: logoUrl, load: loadLogoPreview } = useFilePreview({
    onLoadError: (err) => {
      console.error('Failed to load workflow logo', err)
    },
  })

  useEffect(() => {
    const logoSource = logo ? String(logo) : ''
    void loadLogoPreview(logoSource)
  }, [loadLogoPreview, logo])

  const updatedTime = data.updatedTime
    ? dayjs(data.updatedTime).format('YYYY-MM-DD HH:mm:ss')
    : '-'

  const statusStyle = STATUS_STYLE_MAP[data.releaseStatus] ?? DEFAULT_TAG_STYLE
  const flowTypeStyle = FLOW_TYPE_STYLE_MAP[data.flowType] ?? DEFAULT_TAG_STYLE
  const isCollected = Boolean(data.isCollected)
  const isOnline = data.releaseStatus === 2
  const tagNames = useMemo(() => {
    if (!Array.isArray(data.tags)) return []
    return data.tags
      .map((tag) => {
        if (typeof tag === 'string') return tag
        return ''
      })
      .map((item) => item.trim())
      .filter((item) => item.length > 0)
  }, [data.tags])
  const MAX_VISIBLE_TAGS = 2
  const visibleTags = tagNames.slice(0, MAX_VISIBLE_TAGS)
  const overflowCount = Math.max(0, tagNames.length - visibleTags.length)
  const allTagsText = tagNames.join('、')
  const flowTypeLabel = FLOW_TYPE_KEY_MAP[data.flowType]
    ? t(`buildPage.flowType.${FLOW_TYPE_KEY_MAP[data.flowType]}`)
    : ''
  const statusLabel = STATUS_KEY_MAP[data.releaseStatus]
    ? t(`buildPage.status.${STATUS_KEY_MAP[data.releaseStatus]}`)
    : ''

  return (
    <div
      className="group w-full h-[316px] rounded-[10px] box-border p-3 overflow-hidden border border-border bg-card text-foreground flex flex-col justify-between cursor-pointer hover:shadow relative"
      onClick={onEdit}
    >
      <div className='h-full w-full flex flex-col justify-between overflow-hidden relative'>
        <div className="flex flex-col gap-2">
          <div className="w-full h-[130px] rounded-[8px] overflow-hidden mb-2 bg-muted">
            {logoUrl && <img className="size-full object-cover" src={logoUrl} alt="" />}
          </div>
          <h1 className="text-[16px] font-medium">{data.name}</h1>
          <div className="flex items-center flex-nowrap gap-2 min-w-0 overflow-hidden">
            {flowTypeLabel && (
              <div
                className="rounded-sm py-[3px] px-2 text-[12px] shrink-0"
                style={flowTypeStyle}
              >
                {flowTypeLabel}
              </div>
            )}
            {statusLabel && (
              <div
                className="rounded-sm py-[3px] px-2 text-[12px] shrink-0"
                style={statusStyle}
              >
                {statusLabel}
              </div>
            )}
            {data.latestVersionName && (
              <div
                className="rounded-sm py-[3px] px-2 text-[12px] shrink-0"
                style={{ backgroundColor: '#F2F3F5', color: '#4E5969' }}
              >
                {data.latestVersionName}
              </div>
            )}
            {visibleTags.map((tag, index) => (
              <div
                key={`${tag}_${index}`}
                className="rounded-sm py-[3px] px-2 text-[12px] max-w-[100px] truncate"
                style={DEFAULT_TAG_STYLE}
                title={tag}
              >
                {tag}
              </div>
            ))}
            {overflowCount > 0 && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className="rounded-sm py-[3px] px-2 text-[12px] shrink-0 cursor-default"
                    style={DEFAULT_TAG_STYLE}
                  >
                    +{overflowCount}
                  </div>
                </TooltipTrigger>
                <TooltipContent>{allTagsText}</TooltipContent>
              </Tooltip>
            )}
          </div>
          <p className="text-[12px] text-muted-foreground line-clamp-2 h-[35px]">{data.description}</p>
        </div>
        <div className="flex items-center justify-between text-[12px] text-muted-foreground group-hover:opacity-0">
          <div className="flex items-center gap-1">
            <Clock size={14}></Clock>
            <span>{t('buildPage.updatedAt', { time: updatedTime })}</span>
          </div>
          <div className="flex items-center gap-1">
            <img src={userImg} alt="" className="size-[14px]" />
            <span>{data.creatorName || '-'}</span>
          </div>
        </div>
        <div className="absolute w-full flex gap-3 bottom-0 group-hover:opacity-100 opacity-0">
          {isOnline && (
            <Button
              className="flex-1 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] hover:opacity-80"
              onClick={(e) => {
                e.stopPropagation()
                if (!data.id || !data.flowType) return
                navigate({
                  to: '/recommend/agent/view/$flowType/$id',
                  params: { flowType: String(data.flowType), id: String(data.id) },
                })
              }}
            >
              {t('buildPage.experienceNow')}
            </Button>
          )}
          <Button
            className="flex-1"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation()
              onCopy()
            }}
          >
            {t('copy')}
          </Button>
          <Button className="flex-1" variant="outline" onClick={(e) => {
            e.stopPropagation()
            onCollect()
          }}>
            <Star className={isCollected ? 'mr-1 size-4 fill-yellow-500 text-yellow-500' : 'mr-1 size-4'}></Star>
            {isCollected ? t('buildPage.collected') : t('buildPage.collect')}
          </Button>
          <Button className="flex-1" variant="destructive" onClick={(e) => {
            e.stopPropagation()
            onDelete()
          }}>{t('delete')}</Button>
        </div>
      </div>
    </div>
  )
}

const CREATE_METHODS = ['quick', 'prompt', 'workflow', 'template'] as const
type CreateMethod = (typeof CREATE_METHODS)[number]

export default function Build() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/space/build/' })
  const { activeSpace } = useAuth()
  const { toast, message } = useToast()
  const { t } = useTranslation('flow')
  const [createOpen, setCreateOpen] = useState(false)
  const [initialCreateTab, setInitialCreateTab] = useState<CreateMethod | undefined>()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<WorkflowCardData | null>(null)
  const [deleteInput, setDeleteInput] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)
  const requestKeyRef = useRef('')
  const latestWorkflowRef = useRef<WorkflowCardData[]>([])

  useEffect(() => {
    if (search.actionType === 'create') {
      setCreateOpen(true)
      if (
        search.createMethod &&
        CREATE_METHODS.includes(search.createMethod as CreateMethod)
      ) {
        setInitialCreateTab(search.createMethod as CreateMethod)
      } else {
        setInitialCreateTab(undefined)
      }
    }
  }, [search.actionType, search.createMethod])

  const defaultParams = useMemo<WorkflowListGetParams>(() => ({
    current: 1,
    size: PAGE_SIZE,
    space_id: activeSpace?.id ?? 0,
    space_type: activeSpace?.type ?? 0,
    name: undefined,
    flow_type: undefined,
    release_status: undefined,
    sort_by: undefined,
  }), [activeSpace?.id, activeSpace?.type])

  const {
    pagination,
    data: workflowData,
    loading,
    search: searchTable,
    reset: resetTable,
    setData,
  } = useTable({
    pageSize: PAGE_SIZE,
    apiParams: defaultParams,
    apiFn: async (params: WorkflowListGetParams) => {
      if (!params.space_id || !params.space_type) {
        return { error: true, data: { content: [], page: { total: 0 } } }
      }
      const requestKey = JSON.stringify(params)
      requestKeyRef.current = requestKey
      const { data, error } = await workflowListGet({
        ...params,
        space_id: params.space_id as number,
        space_type: params.space_type as number,
      })
      if (requestKeyRef.current !== requestKey) {
        return { error: true, data }
      }
      if (!error && Array.isArray(data?.content)) {
        const prevMap = new Map(latestWorkflowRef.current.map((item) => [item.id, item]))
        const normalizedContent = data.content.map((item) => {
          const prevItem = prevMap.get(item.id)
          return {
            ...item,
            isCollected: item.isCollected ?? prevItem?.isCollected,
          }
        })
        return { error, data: { ...data, content: normalizedContent } }
      }
      return { error, data }
    },
  })

  useEffect(() => {
    latestWorkflowRef.current = workflowData
  }, [workflowData])

  const prevSpaceRef = useRef<{ id?: number; type?: number } | null>(null)
  const shouldInitRef = useRef(!activeSpace?.id)
  useEffect(() => {
    if (!activeSpace?.id) {
      shouldInitRef.current = true
      prevSpaceRef.current = null
      return
    }
    const prev = prevSpaceRef.current
    if (shouldInitRef.current) {
      shouldInitRef.current = false
      prevSpaceRef.current = { id: activeSpace.id, type: activeSpace.type }
      resetTable(defaultParams)
      return
    }
    if (!prev) {
      prevSpaceRef.current = { id: activeSpace.id, type: activeSpace.type }
      return
    }
    if (prev.id === activeSpace.id && prev.type === activeSpace.type) return
    prevSpaceRef.current = { id: activeSpace.id, type: activeSpace.type }
    resetTable(defaultParams)
  }, [activeSpace?.id, activeSpace?.type, resetTable, defaultParams])

  if (!activeSpace) return <SelectSpacePlaceholder />

  const flowTypeOptions = useMemo(
    () => [
      { value: 1, label: t('buildPage.flowType.skill') },
      { value: 2, label: t('buildPage.flowType.workflow') },
      { value: 3, label: t('buildPage.flowType.assistant') },
    ],
    [t]
  )

  const statusOptions = useMemo(
    () => [
      { value: 2, label: t('buildPage.status.online') },
      { value: 3, label: t('buildPage.status.unreleased') },
      { value: 4, label: t('buildPage.status.modified') },
      { value: 5, label: t('buildPage.status.offline') },
    ],
    [t]
  )

  const sortByOptions = useMemo(
    () => [
      { value: 'created_time', label: t('buildPage.sortBy.createdTime') },
      { value: 'updated_time', label: t('buildPage.sortBy.updatedTime') },
    ],
    [t]
  )

  const searchOptions: TableFormSearchConfig<WorkflowListGetParams> = {
    searchFields: [
      { label: t('buildPage.search.name'), key: 'name', type: 'input' },
      { label: t('buildPage.search.type'), key: 'flow_type', type: 'select', options: flowTypeOptions },
      { label: t('buildPage.search.status'), key: 'release_status', type: 'select', options: statusOptions },
      { label: t('buildPage.search.sort'), key: 'sort_by', type: 'select', options: sortByOptions },
    ],
  }

  const handleEdit = async (item: WorkflowCardData) => {
    if (item.flowType === 3) {
      navigate({
        to: '/space/build/assistant/$id',
        params: { id: String(item.id) },
      })
      return
    }
    navigate({
      to: '/space/build/flow/$id',
      params: { id: String(item.id) },
    })
  }

  const handleCopy = async (item: WorkflowCardData) => {
    if (!item.id) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    if (!activeSpace?.id) {
      toast.error(t('buildPage.selectSpaceFirst'))
      return
    }
    const { error } = await workflowCopyPost({
      flowId: item.id,
      flowType: item.flowType,
      spaceId: activeSpace.id,
    }, { space_id: activeSpace.id })
    if (error) return
    message({
      title: t('buildPage.copySuccessTitle'),
      variant: 'success',
      description: t('buildPage.copySuccessDesc'),
    })
    searchTable()
  }

  const handleCollect = async (item: WorkflowCardData) => {
    if (!item.id) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    const { error } = await agentSquareCollectPost({
      flowId: item.id,
      flowType: item.flowType,
    })
    if (error) return
    let nextCollected = !item.isCollected
    setData((prev) =>
      prev.map((entry) => {
        if (entry.id !== item.id) return entry
        nextCollected = !entry.isCollected
        return {
          ...entry,
          isCollected: nextCollected,
        }
      })
    )
    toast.success(nextCollected ? t('buildPage.collectSuccess') : t('buildPage.uncollectSuccess'))
  }

  const deleteTargetName = deleteTarget?.name?.trim() ?? ''
  const deleteInputValue = deleteInput.trim()
  const deleteNameMatched = deleteTargetName.length > 0 && deleteInputValue === deleteTargetName

  const resetDeleteState = () => {
    setDeleteTarget(null)
    setDeleteInput('')
    setDeleteError('')
    setDeleteLoading(false)
  }

  const handleDeleteDialogOpenChange = (open: boolean) => {
    setDeleteOpen(open)
    if (!open) {
      resetDeleteState()
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget?.id) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    if (!activeSpace?.id) {
      toast.error(t('buildPage.selectSpaceFirst'))
      return
    }
    if (!deleteInputValue) {
      setDeleteError(t('buildPage.deleteInputRequired'))
      return
    }
    if (!deleteNameMatched) {
      setDeleteError(t('buildPage.deleteInputMismatch'))
      return
    }

    setDeleteLoading(true)
    const { error } = deleteTarget.flowType === 3
      ? await assistantDeletePost({
        assistant_id: deleteTarget.id,
        space_id: activeSpace.id,
      })
      : await workflowDeleteFlowByFlowIdPost(deleteTarget.id, activeSpace.id)
    setDeleteLoading(false)
    if (error) return
    toast.success(t('deleteSuccess'))
    setDeleteOpen(false)
    resetDeleteState()
    searchTable()
  }

  const handleDelete = (item: WorkflowCardData) => {
    if (!item.id) {
      toast.error(t('buildPage.missingAgentId'))
      return
    }
    if (!activeSpace?.id) {
      toast.error(t('buildPage.selectSpaceFirst'))
      return
    }
    setDeleteTarget(item)
    setDeleteInput('')
    setDeleteError('')
    setDeleteLoading(false)
    setDeleteOpen(true)
  }

  return (
    <>
      <TableLayout
        loading={loading}
        tableSearchRender={
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <h1 className="text-[20px] leading-[20px] ">
                {t('buildPage.title')}
              </h1>
              <p className="text-[13px] leading-[13px] text-[#4B618F]">
                快速创建与管理您的智能体。支持可视化编排工作流，集成多维能力插件，助力将底层大模型能力转化为可实战的智能助手应用。
              </p>
            </div>
            <div className='flex items-center justify-between'>
              <Button
                onClick={() => setCreateOpen(true)}
                className='rounded-sm'
              >
                <PlusIcon weight="bold" />
                {t('buildPage.createAgent')}
              </Button>
              <SearchForm
                options={searchOptions}
                onSearch={(values) => {
                  searchTable({
                    ...defaultParams,
                    name: values.name?.trim() || undefined,
                    flow_type: values.flow_type ? Number(values.flow_type) : undefined,
                    release_status: values.release_status ? Number(values.release_status) : undefined,
                    sort_by: values.sort_by?.trim() || undefined,
                  })
                }}
                onReset={() => {
                  resetTable()
                }}
              />
            </div>
          </div>
        }
      >
        <ScrollArea type='always' className="min-h-0 flex-1 box-border pl-1 pr-4 mb-4">
          {workflowData.length ? (
            <div className="grid gap-[16px] grid-cols-[repeat(auto-fill,minmax(360px,1fr))]">
              {workflowData.map((item) => (
                <AppCard
                  key={`${item.id}_${item.flowType}`}
                  data={item}
                  onEdit={() => handleEdit(item)}
                  onCopy={() => handleCopy(item)}
                  onCollect={() => handleCollect(item)}
                  onDelete={() => handleDelete(item)}
                />
              ))}
            </div>
          ) : (
            <div className="h-full w-full flex items-center justify-center">
              <EmptyComp loading={loading} />
            </div>
          )}
        </ScrollArea>

        <AutoPagination
          className="justify-end pt-2"
          showJumpInput={false}
          page={pagination.current}
          pageSize={pagination.pageSize}
          total={pagination.total}
          onChange={pagination.onChange}
        />
      </TableLayout>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={handleDeleteDialogOpenChange}
        title={t('delete')}
        desc={
          <div className="flex flex-col gap-3">
            <p>{t('buildPage.deleteConfirmTip', { name: deleteTarget?.name || '' })}</p>
            <div className="flex flex-col gap-2">
              <div className="text-sm text-text-secondary">
                <span className="text-error mr-1">*</span>
                {t('buildPage.deleteInputLabel')}
              </div>
              <Input
                placeholder={t('buildPage.deleteInputPlaceholder')}
                value={deleteInput}
                onChange={(event) => {
                  setDeleteInput(event.target.value)
                  if (deleteError) setDeleteError('')
                }}
              />
              {deleteError && <div className="text-xs text-error">{deleteError}</div>}
            </div>
          </div>
        }
        destructive
        confirmText={t('delete')}
        cancelBtnText={t('cancel')}
        disabled={deleteLoading || !deleteTarget}
        isLoading={deleteLoading}
        handleConfirm={handleDeleteConfirm}
      />

      <CreateAgentDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        initialTab={initialCreateTab}
      />
    </>
  )
}
