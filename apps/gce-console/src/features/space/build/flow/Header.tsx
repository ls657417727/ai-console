import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentType,
  type ElementRef,
  type ReactNode,
} from 'react'
import { useLocation, useNavigate, useSearch } from '@tanstack/react-router'
import { TabsContext } from '@/contexts/tabsContext'
import {
  workflowChangeVersionPost,
  workflowCreateVersionPost,
  workflowDeleteByVersionIdPost,
  workflowStatusGet,
  workflowUpdateByFlowIdPost,
  workflowUpdatePost,
  workflowVersionsByVersionIdGet,
  workflowVersionsGet,
  type FlowUpdate,
  type FlowVersionCreate,
  type FlowVersionUpdate,
  type WorkflowVersionDetailVO,
} from '@/servers'
import {
  captureAndAlertRequestErrorHoc,
  type RequestResult,
} from '@/servers/request/request'
import {
  ActionButton,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@gce/ui'
import { TrashIcon } from '@phosphor-icons/react'
import { type Edge, type Node, type Viewport } from '@xyflow/react'
import { cloneDeep, isEqual } from 'lodash-es'
import {
  ChevronLeft,
  EllipsisVertical,
  PencilLineIcon,
  Play,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import TipPng from '@/assets/imgs/tip.jpg'
import { flowVersionCompatible } from '@/lib/flowCompatible'
import {
  copyReportTemplate,
  findParallelNodes,
  importFlow,
} from '@/lib/flowUtils'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import { DelIcon } from '@/components/bs-icons/del'
import { LoadIcon } from '@/components/bs-icons/loading'
import SvgIcon from '@/components/common/svg-icon'
import CreateApp from '../create-app'
import ChatTest, { type ChatTestHandle } from './FlowChat/ChatTest'
import Notification from './Notification'
import { AppType } from './app'
import AppAvator from './cardComponent/avatar'
import {
  OnlineState,
  type FlowVersionItem,
  type WorkFlow,
  type WorkflowNode,
} from './flow'
import useFlowStore from './flowStore'
import { getOutputInteractionType } from './utils/output-node'

type FlowCanvasNode = Node<WorkflowNode & Record<string, unknown>>
type FlowCanvasNodeWithBranch = FlowCanvasNode & { branch?: string }

type FlowHeaderState = Omit<WorkFlow, 'nodes'> & {
  nodes: FlowCanvasNode[]
  logo?: string
  status?: number
  flowType?: number
  guideWord?: string
  createdTime?: string
  updatedTime?: string
}

type HeaderProps = {
  flow: FlowHeaderState
  nodes: FlowCanvasNode[]
  onTabChange: (type: 'edit' | 'api' | 'analysis') => void
  preFlow: string
  onPreFlowChange: () => void
  onImportFlow: (
    nodes: FlowCanvasNode[],
    edges: Edge[],
    viewport: Viewport
  ) => void
}

type CreateAppHandle = ElementRef<typeof CreateApp>

type NodeValidator = () => Promise<string[] | undefined> | string[] | undefined

type NodeEventDetail = {
  action: 'update' | 'remove' | 'delete'
  id: string
  validate?: NodeValidator
}

type WindowWithFlowVersion = Window & {
  flow_version?: number
  flow_preview_versions?: Record<number, number>
}

const getFlowVersionCache = (): number | undefined =>
  (window as WindowWithFlowVersion).flow_version

const setFlowVersionCache = (versionId: number) => {
  ; (window as WindowWithFlowVersion).flow_version = versionId
}

const clearFlowVersionCache = () => {
  delete (window as WindowWithFlowVersion).flow_version
}

const getFlowPreviewVersionCache = (flowId: number): number | undefined => {
  if (!Number.isFinite(flowId)) return undefined
  const map = (window as WindowWithFlowVersion).flow_preview_versions
  return map?.[flowId]
}

const setFlowPreviewVersionCache = (flowId: number, versionId: number) => {
  if (!Number.isFinite(flowId)) return
  const win = window as WindowWithFlowVersion
  const map = win.flow_preview_versions ?? {}
  win.flow_preview_versions = {
    ...map,
    [flowId]: versionId,
  }
}

const clearFlowPreviewVersionCache = (flowId: number) => {
  if (!Number.isFinite(flowId)) return
  const win = window as WindowWithFlowVersion
  const map = win.flow_preview_versions
  if (!map || !(flowId in map)) return
  const { [flowId]: _, ...rest } = map
  win.flow_preview_versions = rest
}

// requestInstance returns errors in the payload; normalize to rejected promises.
const guardRequest = async <T,>(
  request: Promise<RequestResult<T>>
): Promise<RequestResult<T>> => {
  const result = await request
  if (result.error) {
    throw result.error
  }
  return result
}

type DialogContentWithCloseProps = ComponentProps<typeof DialogContent> & {
  close?: boolean
}
const DialogContentWithClose =
  DialogContent as ComponentType<DialogContentWithCloseProps>

type VersionNameEditorProps = {
  value: string
  confirmText: string
  maxLength?: number
  onSave: (value: string) => void
}

const VersionNameEditor = ({
  value,
  confirmText,
  maxLength = 30,
  onSave,
}: VersionNameEditorProps) => {
  const [edit, setEdit] = useState(false)
  const [draftValue, setDraftValue] = useState(value)

  useEffect(() => {
    if (!edit) {
      setDraftValue(value)
    }
  }, [value, edit])

  const hasChanged = draftValue !== value

  const resetAndClose = () => {
    setDraftValue(value)
    setEdit(false)
  }

  const saveAndClose = () => {
    const nextValue = draftValue || value
    if (nextValue !== value) {
      onSave(nextValue)
    }
    setDraftValue(nextValue)
    setEdit(false)
  }

  if (!edit) {
    return (
      <p
        className='w-full truncate border border-transparent px-3 py-1 text-sm'
        onClick={() => setEdit(true)}
      >
        {value}
      </p>
    )
  }

  return (
    <div className='flex items-center gap-2'>
      <Input
        autoFocus
        className='h-[30px] w-[96px]'
        maxLength={maxLength}
        value={draftValue}
        onChange={(event) => setDraftValue(event.target.value)}
        onBlur={resetAndClose}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault()
            saveAndClose()
            return
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            resetAndClose()
          }
        }}
      />
      {hasChanged && (
        <Button
          type='button'
          size='sm'
          className='h-[30px] px-2'
          onMouseDown={(event) => event.preventDefault()}
          onClick={saveAndClose}
        >
          {confirmText}
        </Button>
      )}
    </div>
  )
}

const Header = ({
  flow,
  nodes,
  onTabChange,
  preFlow,
  onPreFlowChange,
  onImportFlow,
}: HeaderProps) => {
  const navigate = useNavigate()
  const search = useSearch({ strict: false })
  const { message } = useToast()
  const { activeSpace } = useAuth()
  const { confirm } = useConfirm()
  const testRef = useRef<ChatTestHandle | null>(null)
  const updateAppModalRef = useRef<CreateAppHandle | null>(null)
  const { t } = useTranslation('flow')

  const routerLocation = useLocation() as {
    state?: { flow?: Partial<FlowHeaderState> }
  }
  const loca = routerLocation.state?.flow // 获取传递的 flow 数据

  const flowId = Number(flow.id)
  const spaceId = activeSpace?.id

  const validateNodes = useNodeEvent(flow)
  const addNotification = useFlowStore((state) => state.addNotification)

  // Build server-compliant payloads and keep flowType aligned when provided.
  const buildVersionUpdatePayload = (
    versionId: number,
    update: Omit<FlowVersionUpdate, 'spaceId' | 'versionId'>
  ): FlowVersionUpdate | null => {
    if (!spaceId || !Number.isFinite(flowId)) return null
    const payload: FlowVersionUpdate = { spaceId, versionId, ...update }
    if (typeof flow.flowType === 'number' && payload.flowType === undefined) {
      payload.flowType = flow.flowType
    }
    return payload
  }

  const buildVersionCreatePayload = (
    update: Omit<FlowVersionCreate, 'spaceId' | 'flowId'>
  ): FlowVersionCreate | null => {
    if (!spaceId || !Number.isFinite(flowId)) return null
    const payload: FlowVersionCreate = { spaceId, flowId, ...update }
    if (typeof flow.flowType === 'number' && payload.flowType === undefined) {
      payload.flowType = flow.flowType
    }
    return payload
  }

  const saveVersionData = async (
    versionId: number,
    update: Omit<FlowVersionUpdate, 'spaceId' | 'versionId'>
  ) => {
    const payload = buildVersionUpdatePayload(versionId, update)
    if (!payload) return false
    const result = await captureAndAlertRequestErrorHoc(
      guardRequest(workflowUpdatePost(payload))
    )
    return Boolean(result && result !== 'canceled')
  }

  // Try to infer a created version id from API payloads.
  const getCreatedVersionId = (payload: unknown): number | null => {
    if (typeof payload === 'number' && Number.isFinite(payload)) return payload
    if (payload && typeof payload === 'object' && 'id' in payload) {
      const id = Number((payload as { id?: unknown }).id)
      return Number.isFinite(id) ? id : null
    }
    return null
  }

  const getLatestVersionId = (items: FlowVersionItem[]): number | null => {
    if (!items.length) return null
    return items.reduce(
      (maxId, item) => (item.id > maxId ? item.id : maxId),
      items[0].id
    )
  }

  const handleRunClick = async () => {
    // 记录错误日志
    const errors = await validateNodes()
    if (errors.length) {
      errors.map((el) =>
        addNotification({
          type: 'warning',
          title: '',
          description: el,
        })
      )
      return message({
        description: errors,
        variant: 'warning',
      })
    }

    testRef.current?.run(flow)
  }

  const handleOnlineClick = async () => {
    const errors = await validateNodes()
    if (errors.length) {
      errors.map((el) =>
        addNotification({
          type: 'warning',
          title: '',
          description: el,
        })
      )
      return message({
        description: errors,
        variant: 'warning',
      })
    }

    if (!version || !spaceId || !Number.isFinite(flowId)) return false

    const saved = await saveVersionData(version.id, {
      name: version.name,
      description: version.description ?? '',
      data: {
        nodes: flow.nodes,
        edges: flow.edges,
        viewport: flow.viewport,
      },
    })
    if (!saved) return false
    setFlow({ ...flow })

    // Update workflow status to online.
    const res = await captureAndAlertRequestErrorHoc(
      guardRequest(
        workflowStatusGet({
          space_id: spaceId,
          flow_id: flowId,
          version_id: version.id,
          status: OnlineState.OnLine,
        })
      )
    )
    if (res && res !== 'canceled') {
      message({
        variant: 'success',
        description: `${version?.name} ${t('hasBeenLaunched')}`,
      })
      window.history.state && window.history.state.idx > 0
        ? window.history.back()
        : navigate({ to: '/space/build' })
    }
  }
  const handleOfflineClick = async () => {
    if (!version || !spaceId || !Number.isFinite(flowId)) return

    const res = await captureAndAlertRequestErrorHoc(
      guardRequest(
        workflowStatusGet({
          space_id: spaceId,
          flow_id: flowId,
          version_id: version.id,
          status: OnlineState.OffLine,
        })
      )
    )
    if (res && res !== 'canceled') {
      message({
        variant: 'success',
        description: `${version?.name} ${t('hasBeenOffline')}`,
      })

      flow.status = OnlineState.OffLine
      refrenshVersions()
    }
  }

  const handleSaveClick = async () => {
    if (!version || !spaceId || !Number.isFinite(flowId)) return false

    if (isOnlineVersionFun()) {
      message({
        description: t('currentVersionLaunched'),
        variant: 'warning',
      })
      return !hasChanged
    }
    // temp
    // localStorage.setItem('flow_tmp', JSON.stringify(flow))
    const res = await saveVersionData(version.id, {
      name: version.name,
      description: version.description ?? '',
      data: {
        nodes: flow.nodes,
        edges: flow.edges,
        viewport: flow.viewport,
      },
    })
    res &&
      message({
        variant: 'success',
        description: t('changesSaved'),
      })

    return res
  }

  const handleExportClick = () => {
    setOpen(false)
    const nFlow = cloneDeep(flow)
    // 删除report节点文档key
    // nFlow.nodes.forEach(node => {
    //     if (node.data.type === 'report') {
    //         node.data.group_params[0].params[0].value.version_key = ''
    //     }
    // })
    const jsonString = `data:text/json;chatset=utf-8,${encodeURIComponent(JSON.stringify({ ...nFlow, source: window.location.host }))}`
    const link = document.createElement('a')
    link.href = jsonString
    link.download = `${flow.name || t('defaultWorkflowData')}.json`

    link.click()
  }

  const handleImportClick = () => {
    setOpen(false)
    const runImportFlow = async () => {
      try {
        const flow = await importFlow()
        if (!flow) return
        const newFlow = flowVersionCompatible(flow)
        const { nodes, edges, viewport } = newFlow as {
          nodes: FlowCanvasNode[]
          edges: Edge[]
          viewport: Viewport
        }
        onImportFlow(nodes, edges, viewport)
        setFitView()
      } catch (error) {
        console.error('Import flow error:', error)
        message({ variant: 'error', description: t('invalidJsonFile') })
      }
    }

    confirm({
      desc: t('confirmImport'),
      onOk: runImportFlow,
    })
  }

  const forceUpdateFlow = (_flow: FlowHeaderState | null) => {
    setFlow(null)
    setTimeout(() => {
      setFlow(_flow)
    }, 0)
  }
  // versions
  const [loading, setLoading] = useState(false)
  const { flow: f, setFlow, setFitView } = useFlowStore()
  const {
    versions,
    version,
    lastVersionIndexRef,
    isOnlineVersion,
    isOnlineVersionFun,
    changeName,
    deleteVersion,
    refrenshVersions,
  } = useVersion(flow, spaceId)
  const [selectedVersionId, setSelectedVersionId] = useState<number | null>(
    () => getFlowPreviewVersionCache(flowId) ?? null
  )
  const currentVersion = useMemo(
    () => versions.find((item) => item.isCurrent === 1) ?? version ?? null,
    [versions, version]
  )
  const currentVersionId = currentVersion?.id ?? null
  useEffect(() => {
    // 仅在首次拿到版本时初始化预览选中，避免预览后被外部刷新重置
    if (selectedVersionId === null && currentVersionId !== null) {
      setSelectedVersionId(currentVersionId)
    }
  }, [currentVersionId, selectedVersionId])
  const previewVersionId = selectedVersionId ?? currentVersionId
  useEffect(() => {
    // 版本被删除或列表刷新后，预览版本不存在时回退到当前版本
    if (!versions.length) return
    if (
      previewVersionId !== null &&
      !versions.some((item) => item.id === previewVersionId)
    ) {
      setSelectedVersionId(currentVersionId)
      if (currentVersionId !== null) {
        setFlowPreviewVersionCache(flowId, currentVersionId)
      } else {
        clearFlowPreviewVersionCache(flowId)
      }
    }
  }, [currentVersionId, flowId, previewVersionId, versions])
  const isPreviewVersionDifferentFromCurrent =
    currentVersionId !== null &&
    previewVersionId !== null &&
    currentVersionId !== previewVersionId
  // 仅预览版本，不切换工作流当前使用版本
  const previewVersion = async (
    versionId: number | string,
    showMessage = true
  ) => {
    const nextVersionId = Number(versionId)
    if (!spaceId || !Number.isFinite(flowId) || Number.isNaN(nextVersionId)) {
      return false
    }
    setLoading(true)
    try {
      const res = await captureAndAlertRequestErrorHoc(
        guardRequest(
          workflowVersionsByVersionIdGet(nextVersionId, {
            flow_id: flowId,
            space_id: spaceId,
          })
        )
      )
      if (!res || res === 'canceled') {
        return false
      }

      const versionDetail = res.data as WorkflowVersionDetailVO | undefined
      const versionData = (versionDetail?.data ??
        {}) as Partial<FlowHeaderState>
      const baseFlow = (f ?? flow) as FlowHeaderState
      // 预览选择需先落缓存，避免 forceUpdateFlow 触发重建后回退到当前版本
      setFlowPreviewVersionCache(flowId, nextVersionId)
      setSelectedVersionId(nextVersionId)
      forceUpdateFlow({ ...baseFlow, ...versionData })
      const targetVersion = versions.find((item) => item.id === nextVersionId)
      const versionName = versionDetail?.name ?? targetVersion?.name ?? ''

      if (showMessage) {
        message({
          variant: 'success',
          title: t('previewVersion', { versionName }),
          description: '',
        })
      }
      setFitView()
      return true
    } finally {
      setLoading(false)
    }
  }

  // 显式切换工作流当前使用版本
  const applyCurrentVersion = async (versionId: number | string) => {
    const nextVersionId = Number(versionId)
    if (!spaceId || !Number.isFinite(flowId) || Number.isNaN(nextVersionId)) {
      return
    }

    const targetVersion =
      versions.find((item) => item.id === nextVersionId) ?? null
    const versionName = targetVersion?.name ?? ''

    const runApply = async () => {
      setLoading(true)
      try {
        const res = await captureAndAlertRequestErrorHoc(
          guardRequest(
            workflowChangeVersionPost({
              flow_id: flowId,
              space_id: spaceId,
              version_id: nextVersionId,
            })
          )
        )
        if (!res || res === 'canceled') {
          return
        }

        setFlowVersionCache(nextVersionId)
        await refrenshVersions()
        await previewVersion(nextVersionId, false)
        message({
          variant: 'success',
          title: t('switchToVersion', { versionName }),
          description: '',
        })
      } finally {
        setLoading(false)
      }
    }

    if (flow.status === OnlineState.OnLine) {
      confirm({
        title: t('prompt'),
        desc: t('confirmSwitchOnlineVersion', { versionName }),
        onOk: runApply,
      })
      return
    }

    await runApply()
  }
  // new version
  const handleSaveNewVersion = async () => {
    if (!version || !spaceId || !Number.isFinite(flowId)) return false
    const sourceVersionId = previewVersionId ?? version.id

    // 累加版本 vx ++
    const maxNo = lastVersionIndexRef.current + 1
    const { nodes, edges, viewport } = flow
    // 复制报告节点中报告模板
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i]
      await copyReportTemplate(node.data as WorkflowNode)
    }
    const payload = buildVersionCreatePayload({
      name: `v${maxNo}`,
      description: '',
      data: { nodes, edges, viewport },
      originalVersionId: sourceVersionId,
    })
    if (!payload) return false
    const res = await captureAndAlertRequestErrorHoc(
      guardRequest(workflowCreateVersionPost(payload))
    )
    if (!res || res === 'canceled') return false
    message({
      variant: 'success',
      title: `${t('skills.version')} v${maxNo} ${t('skills.saveSuccessful')}`,
      description: '',
    })
    // 更新版本列表
    const nextVersions = await refrenshVersions()
    // 预览最新版本（不切换工作流当前版本）
    const createdId = getCreatedVersionId(res.data)
    const nextVersionId = createdId ?? getLatestVersionId(nextVersions)
    if (nextVersionId !== null) {
      await previewVersion(nextVersionId, false)
    }
    return true
  }

  const [tabType, setTabType] = useState<'edit' | 'api' | 'analysis'>(() => {
    const tab = (search as { tab?: string }).tab
    if (tab === 'platform-publish') return 'api'
    if (tab === 'analysis') return 'analysis'
    return 'edit'
  })
  const [open, setOpen] = useState(false)

  const { returnPage, blocker, hasChanged } = useBeforeUnload(
    flow,
    nodes,
    preFlow,
    onPreFlowChange
  )
  // 离开并保存
  const handleSaveAndClose = async () => {
    if (isOnlineVersion) {
      const saved = await handleSaveNewVersion()
      saved ? blocker.proceed?.() : blocker.reset?.()
    } else {
      const res = await handleSaveClick()
      res ? blocker.proceed?.() : blocker.reset?.()
    }
  }
  const renderPreviewDisabledTooltip = (
    content: ReactNode,
    disabled: boolean,
    wrapperClassName = 'inline-flex'
  ) => {
    if (!disabled) return content
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={`${wrapperClassName} cursor-not-allowed`}>
            {content}
          </span>
        </TooltipTrigger>
        <TooltipContent>{t('previewActionDisabledTip')}</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <header className='border-border bg-background-main-content text-foreground relative flex items-center justify-between border-b px-8 py-4'>
      {loading && (
        <div className='bg-background/60 fixed top-0 left-0 z-50 flex h-screen w-full items-center justify-center'>
          <LoadIcon className='text-muted-foreground mr-2' />
          <span>
            {t('switchToVersion', { versionName: version?.name ?? '' })}
          </span>
        </div>
      )}
      {/* Left Section with Back Button and Title */}
      <div className='flex items-center'>
        <SvgIcon
          className='cursor-pointer transition-transform hover:scale-110 active:scale-95'
          onClick={returnPage}
          name='left'
          width={32}
          height={32}
        ></SvgIcon>
        <div className='ml-6 flex items-center'>
          <AppAvator
            id={flow.name}
            url={flow.logo || loca?.logo}
            flowType={2}
            className='h-[36px] w-[36px]'
          ></AppAvator>
          <div className='pl-3'>
            <div className='flex items-center gap-3'>
              <span
                id='app-title'
                className='max-w-48 truncate text-[20px] font-medium'
              >
                {flow.name}
              </span>
              <div className='text-text-regular mt-0.5 text-xs'>
                <Badge
                  variant='outline'
                  className='border-border bg-background-main-content text-text-regular font-light'
                >
                  <ShieldCheck size={14} />
                  {t('currentVersion', {
                    versionName: currentVersion?.name ?? '',
                  })}
                </Badge>
              </div>
              <SvgIcon
                className='cursor-pointer text-[#165DFF] transition-transform hover:scale-110 active:scale-95'
                color='#165DFF'
                onClick={() =>
                  updateAppModalRef.current?.edit(AppType.FLOW, {
                    ...flow,
                    logo: flow.logo || loca?.logo,
                  })
                }
                name='edit'
                width={24}
                height={24}
              ></SvgIcon>
            </div>
          </div>
        </div>
      </div>
      <Tabs
        value={tabType}
        onValueChange={(value) => {
          const nextValue = value as 'edit' | 'api' | 'analysis'
          setTabType(nextValue)
          onTabChange(nextValue)
          if (nextValue === 'api') {
            testRef.current?.close()
          }
        }}
        className='absolute left-1/2 min-w-0 -translate-x-1/2'
      >
        <TabsList className='border-border bg-layout h-auto rounded-[21px] border p-[4px] shadow-sm'>
          <TabsTrigger
            value='edit'
            className='text-text-regular data-[state=active]:bg-background-main-content data-[state=active]:text-primary h-[28px] rounded-[40px] px-[16px] text-[14px] leading-none data-[state=active]:font-semibold data-[state=active]:shadow-sm'
          >
            {t('processOrchestration')}
          </TabsTrigger>
          <TabsTrigger
            value='api'
            className='text-text-regular data-[state=active]:bg-background-main-content data-[state=active]:text-primary h-[28px] rounded-[40px] px-[16px] text-[14px] leading-none data-[state=active]:font-semibold data-[state=active]:shadow-sm'
          >
            {t('externalRelease')}
          </TabsTrigger>
          <TabsTrigger
            value='analysis'
            className='text-text-regular data-[state=active]:bg-background-main-content data-[state=active]:text-primary h-[28px] rounded-[40px] px-[16px] text-[14px] leading-none data-[state=active]:font-semibold data-[state=active]:shadow-sm'
          >
            {t('analysisStatistics')}
          </TabsTrigger>
        </TabsList>
      </Tabs>
      {/* Right Section with Options */}
      <div className='relative z-10 flex items-center gap-3'>
        <Notification />
        <Button
          variant='outline'
          className='border-border bg-layout text-foreground hover:bg-muted transition-all hover:opacity-90 active:scale-95'
          type='button'
          onClick={handleRunClick}
        >
          <Play className='mr-1 size-3.5' />
          {t('run')}
        </Button>
        {renderPreviewDisabledTooltip(
          <Button
            variant='outline'
            className='border-border bg-layout text-foreground hover:bg-muted transition-all hover:opacity-90 active:scale-95'
            type='button'
            disabled={isPreviewVersionDifferentFromCurrent}
            onClick={async () => {
              if (!version) return
              await handleSaveClick()
              forceUpdateFlow({ ...flow }) // 更新flow状态, 用于保存时对比差异
            }}
          >
            {t('save')}
          </Button>,
          isPreviewVersionDifferentFromCurrent
        )}
        {version &&
          renderPreviewDisabledTooltip(
            <ActionButton
              className='border-border bg-layout text-foreground hover:bg-muted transition-all hover:opacity-90 active:scale-95'
              type='button'
              iconClassName='bg-background-main-content'
              align='end'
              variant='outline'
              onClick={handleSaveNewVersion}
              disabled={isPreviewVersionDifferentFromCurrent}
              delayDuration={200}
              buttonTipContent={
                <div>
                  <img src={TipPng} alt='' className='w-80' />
                  <p className='mt-4 text-sm'>{t('skills.supportVersions')}</p>
                </div>
              }
              dropDown={
                <div className='max-h-96 overflow-x-hidden overflow-y-auto'>
                  <RadioGroup
                    value={
                      previewVersionId !== null ? `${previewVersionId}` : ''
                    }
                    onValueChange={(vid) => {
                      const nextVersionId = Number(vid)
                      if (Number.isNaN(nextVersionId)) return
                      if (nextVersionId === previewVersionId) return
                      const previousPreviewVersionId = previewVersionId
                      const runPreview = async () => {
                        // 先更新选中态，避免预览请求期间被重建回退到当前版本
                        setFlowPreviewVersionCache(flowId, nextVersionId)
                        setSelectedVersionId(nextVersionId)
                        const previewSuccess =
                          await previewVersion(nextVersionId)
                        if (
                          !previewSuccess &&
                          previousPreviewVersionId !== null
                        ) {
                          setFlowPreviewVersionCache(
                            flowId,
                            previousPreviewVersionId
                          )
                          setSelectedVersionId(previousPreviewVersionId)
                        }
                      }
                      if (hasChanged) {
                        confirm({
                          title: t('prompt'),
                          desc: t('discardChangesAndPreview'),
                          onOk: async () => {
                            await runPreview()
                          },
                        })
                        return
                      }
                      void runPreview()
                    }}
                    className='w-full gap-0 overflow-x-hidden'
                  >
                    {versions.map((vers, index) => (
                      <div
                        key={vers.id}
                        className='group border-border hover:bg-muted relative flex w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden border-b px-4 py-2'
                      >
                        <RadioGroupItem value={vers.id + ''} />
                        <div
                          className={`min-w-0 flex-1 pr-16 ${vers.id === currentVersionId ? 'text-error' : ''
                            }`}
                        >
                          <VersionNameEditor
                            value={vers.name}
                            maxLength={30}
                            confirmText={t('confirm')}
                            onSave={(val) => changeName(vers.id, val)}
                          />
                          <p className='text-muted-foreground mt-2 text-sm'>
                            {vers.updatedTime
                              .replace('T', ' ')
                              .substring(0, 16)}
                          </p>
                        </div>
                        {vers.id !== currentVersionId && (
                          <div className='absolute top-1/2 right-3 hidden -translate-y-1/2 items-center gap-1 group-hover:flex'>
                            <Button
                              className='size-8'
                              type='button'
                              size='icon'
                              variant='outline'
                              title={t('switchCurrentVersion')}
                              onClick={(event) => {
                                event.stopPropagation()
                                void applyCurrentVersion(vers.id)
                              }}
                            >
                              <RefreshCw size={16} />
                            </Button>
                            <Button
                              className='size-8'
                              type='button'
                              size='icon'
                              variant='outline'
                              onClick={(event) => {
                                event.stopPropagation()
                                deleteVersion(vers, index)
                              }}
                            >
                              <TrashIcon size={20} weight='duotone' />
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              }
            >
              {t('skills.saveVersion')}
            </ActionButton>,
            isPreviewVersionDifferentFromCurrent
          )}
        {isOnlineVersion ? (
          <Button
            size='sm'
            className='bg-primary text-primary-foreground hidden h-8 border-transparent px-6 hover:opacity-90'
            onClick={handleOfflineClick}
          >
            {t('takeOffline')}
          </Button>
        ) : (
          <Button
            size='sm'
            className='bg-primary text-primary-foreground hidden h-8 border-transparent px-6 hover:opacity-90'
            onClick={handleOnlineClick}
          >
            {t('goOnline')}
          </Button>
        )}
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              size='icon'
              variant='outline'
              className='border-border bg-background-main-content size-8 transition-transform hover:scale-110 active:scale-95'
            >
              <EllipsisVertical size={16} />
            </Button>
          </PopoverTrigger>
          <PopoverContent className='border-border bg-background-main-content w-auto cursor-pointer p-2'>
            {renderPreviewDisabledTooltip(
              <button
                type='button'
                className='hover:bg-primary/10 w-full rounded-sm py-1.5 pr-8 pl-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50'
                disabled={isPreviewVersionDifferentFromCurrent}
                onClick={handleImportClick}
              >
                {t('importWorkflow')}
              </button>,
              isPreviewVersionDifferentFromCurrent,
              'inline-flex w-full'
            )}
            <div
              className='hover:bg-primary/10 rounded-sm py-1.5 pr-8 pl-2 text-sm'
              onClick={handleExportClick}
            >
              {' '}
              {t('exportWorkflow')}
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <ChatTest ref={testRef} />
      {/* 修改应用弹窗 flow&assistant */}
      <CreateApp
        ref={updateAppModalRef}
        loca={loca}
        onSave={async (
          base: Pick<FlowUpdate, 'name' | 'description' | 'logo'> & {
            tags?: Array<{ id: number }>
          }
        ) => {
          if (!spaceId || !Number.isFinite(flowId)) return
          const payload: FlowUpdate = {
            spaceId,
            name: base.name,
            description: base.description,
            logo: base.logo,
          }
          if (base.tags !== undefined) {
            payload.tags = base.tags.map((tag) => tag.id)
          }
          const res = await captureAndAlertRequestErrorHoc(
            guardRequest(workflowUpdateByFlowIdPost(flowId, payload))
          )
          if (res && res !== 'canceled') {
            const flowSnapshot = (f ?? flow) as FlowHeaderState
            flowSnapshot.name = base.name ?? flowSnapshot.name
            flowSnapshot.description =
              base.description ?? flowSnapshot.description
            flowSnapshot.logo = base.logo ?? flowSnapshot.logo
            const { tags: _ignoredTags, ...nextBase } = base
            setFlow({ ...flowSnapshot, ...nextBase })
          }
        }}
      />
      {/* 离开并保存提示 */}
      <Dialog open={blocker.state === 'blocked'}>
        <DialogContentWithClose className='sm:max-w-[425px]' close={false}>
          <DialogHeader>
            <DialogTitle>{t('prompt')}</DialogTitle>
            <p className='atai-label pt-2'>
              {isOnlineVersion
                ? t('onlineVersionMessage')
                : t('unsavedChangesMessage')}
            </p>
          </DialogHeader>
          <DialogFooter>
            <Button className='leave h-8' onClick={handleSaveAndClose}>
              {isOnlineVersion ? t('saveAsNewVersion') : t('leaveAndSave')}
            </Button>
            <Button
              className='h-8'
              variant='destructive'
              onClick={() => blocker.proceed?.()}
            >
              {t('dontSave')}
            </Button>
            <Button
              className='h-8'
              variant='outline'
              onClick={() => {
                const dom = document.getElementById('flow-page') as HTMLElement
                blocker.reset?.()
                if (dom)
                  dom.className = dom.className.replace('report-hidden', '')
              }}
            >
              {t('cancel')}
            </Button>
          </DialogFooter>
        </DialogContentWithClose>
      </Dialog>
    </header>
  )
}

/** 收集节点事件
 * return validate<func>
 * */
const useNodeEvent = (flow: FlowHeaderState) => {
  const { t } = useTranslation('flow')
  // 收集节点校验事件(表单 变量)
  const nodeValidateEntitiesRef = useRef<Record<string, NodeValidator>>({})

  useEffect(() => {
    const setNodeEvent = (event: Event) => {
      const { action, id, validate } = (event as CustomEvent<NodeEventDetail>)
        .detail
      if (action === 'update' && validate) {
        nodeValidateEntitiesRef.current[id] = validate
      } else {
        delete nodeValidateEntitiesRef.current[id]
      }
    }
    window.addEventListener('node_event', setNodeEvent)
    return () => {
      window.removeEventListener('node_event', setNodeEvent)
    }
  }, [])

  return async (): Promise<string[]> => {
    let errors: string[] = []
    // 使用 map 来收集所有的 Promise
    const promises = Object.keys(nodeValidateEntitiesRef.current).map(
      async (key) => {
        const result = await nodeValidateEntitiesRef.current[key]() // 等待验证结果

        // 如果有错误，合并到 errors 数组中
        if (result && result.length > 0) {
          errors = [...errors, ...result]
        }
      }
    )
    await Promise.all(promises)

    // event func
    const sendEvent = (ids: string[]) => {
      const event = new CustomEvent('nodeErrorBorderEvent', {
        detail: {
          nodeIds: ids,
        },
      })
      window.dispatchEvent(event)
    }

    if (errors.length) return errors
    if (!flow.edges.length) {
      const startNode = flow.nodes.find((node) => node.data.type === 'start')
      if (startNode) {
        sendEvent([startNode.id])
      }
      return [t('missingEndNode')]
    }

    /**
     * branch flows
     * 梳理每条分支线 验证连线逻辑
     */
    type BranchNode = { branch: string; nodeId: string; type?: string }
    type BranchLine = { branch: string; nodeIds: BranchNode[]; end: boolean }
    const branchLines: BranchLine[] = []
    const nodeMap: Record<string, boolean> = {}
    const treeNodeIdSet = new Set<string>()
    const startEdge = flow.edges.find(
      (node) => node.source.indexOf('start') === 0
    )
    if (!startEdge) return [t('pleaseLinkStartNode')]
    const startNodeId = startEdge.source
    const findEdgesByNodeId = (id: string) => {
      return flow.edges.filter((node) => node.source === id)
    }
    const findOutType = (nodeId: string) => {
      if (!nodeId.startsWith('output')) return ''
      const targetNode = flow.nodes.find((node) => node.id === nodeId)
      return getOutputInteractionType(targetNode?.data)
    }

    const traverseTree = (
      nodeId: string,
      branchId: string,
      nodeIds: BranchNode[]
    ) => {
      const edges = findEdgesByNodeId(nodeId)
      edges.forEach((edge, index) => {
        const target = edge.target.split('_')[0]
        const nextBranchId = `${branchId}_${index}`
        const nextNodeIds = [
          ...nodeIds,
          {
            branch: nextBranchId,
            nodeId: edge.target,
            type: findOutType(edge.target),
          },
        ]
        treeNodeIdSet.add(edge.target)

        if (target === 'end') {
          // stop when loop or end
          branchLines.push({
            branch: nextBranchId,
            nodeIds: nextNodeIds,
            end: true,
          })
        } else if (nodeMap[edge.target]) {
          // stop when loop or end
          branchLines.push({ branch: branchId, nodeIds, end: true })
        } else {
          nodeMap[edge.target] = true
          traverseTree(edge.target, nextBranchId, nextNodeIds)
        }
      })

      if (edges.length === 0) {
        branchLines.push({ branch: branchId, nodeIds, end: false })
      }
    }

    traverseTree(startNodeId, '0', [
      { branch: '0', nodeId: startNodeId, type: '' },
    ])

    // 节点连线完整校验
    if (
      treeNodeIdSet.size !==
      flow.nodes.filter((node) => node.type === 'flowNode').length - 1
    ) {
      const ids = flow.nodes.reduce<string[]>((res, node) => {
        if (
          node.type === 'flowNode' &&
          node.data.type !== 'start' &&
          !treeNodeIdSet.has(node.id)
        ) {
          res.push(node.id)
        }
        return res
      }, [])
      sendEvent(ids)
      return [t('unconnectedNodes')]
    }

    // 并行校验
    // input节点s & 分支节点s
    const nodeLMap: Record<string, boolean> = {}
    const [inputNodeLs, , branchNodeLs] = branchLines.reduce(
      ([inputNodes, outputNodes, branchNodes], line) => {
        line.nodeIds.forEach((node) => {
          if (node.nodeId.startsWith('input')) {
            const inputNode = flow.nodes.find(
              (_node) =>
                _node.id === node.nodeId &&
                _node.data.tab?.value === 'dialog_input'
            ) as FlowCanvasNodeWithBranch | undefined
            // It is an input & ouput node and is different from the branch path in ids;
            if (
              inputNode &&
              !inputNodes.some((el) => el.branch === inputNode.branch)
            ) {
              !nodeLMap[node.branch] && inputNodes.push(node)
            }
          } else if (
            node.nodeId.startsWith('output') &&
            node.type === 'input'
          ) {
            !nodeLMap[node.branch] && inputNodes.push(node)
          } else if (
            (node.nodeId.startsWith('output') && node.type === 'choose') ||
            node.nodeId.startsWith('condition')
          ) {
            !nodeLMap[node.branch] && branchNodes.push(node)
          }
          nodeLMap[node.branch] = true
        })
        return [inputNodes, outputNodes, branchNodes]
      },
      [[], [], []] as [BranchNode[], BranchNode[], BranchNode[]]
    )

    const result = findParallelNodes(inputNodeLs, branchNodeLs)
    if (result.length) {
      sendEvent(result)
      return [t('parallelInputOutputNodes')]
    }
    console.log('inputParallelNids, outputParallelNids :>> ', result)

    // 开始到结束流程是否完整
    const errorLine = branchLines.find((line) => !line.end)
    if (errorLine) {
      sendEvent([errorLine.nodeIds[errorLine.nodeIds.length - 1].nodeId])
      return [t('missingEndNode')]
    }

    // 找出分支节点
    const conditionOutputs = flow.nodes.reduce<
      Array<{ name: string; nodeId: string; output: string }>
    >((res, node) => {
      if (node.data.type === 'condition') {
        node.data.group_params[0].params[0].value.forEach(
          (item: { id: string }) => {
            res.push({
              name: node.data.name,
              nodeId: node.id,
              output: item.id,
            })
          }
        )
        res.push({
          name: node.data.name,
          nodeId: node.id,
          output: 'right_handle',
        })
      }
      return res
    }, [])
    // 找出右侧没有链接的condtion节点
    const incompleteNode = conditionOutputs.find((output) => {
      return !flow.edges.some(
        (edge) =>
          edge.source === output.nodeId && edge.sourceHandle === output.output
      )
    })
    if (incompleteNode) {
      sendEvent([incompleteNode.nodeId])
      return [t('unconnectedConditionNode', { nodeName: incompleteNode.name })]
    }

    sendEvent([]) // reduction
    return errors
  }
}

// 版本管理
const useVersion = (flow: FlowHeaderState, spaceId?: number) => {
  const { activeSpace } = useAuth()
  const { t } = useTranslation('flow')
  const { confirm } = useConfirm()
  const [versions, setVersions] = useState<FlowVersionItem[]>([])
  const { version, setVersion } = useContext(TabsContext)
  // 上线版本的版本 id
  const [onlineVid, setOnlineVid] = useState(0)
  const lastVersionIndexRef = useRef(0)
  const flowId = Number(flow.id)

  const updateOnlineVid = (vid?: number) => {
    setOnlineVid(flow.status === OnlineState.OnLine ? (vid ?? 0) : 0)
  }

  const refrenshVersions = async (): Promise<FlowVersionItem[]> => {
    if (!Number.isFinite(flowId) || !activeSpace?.id) return []
    const res = await workflowVersionsGet({
      flow_id: flowId,
      space_id: activeSpace.id,
    })
    if (res.error) return []
    const versionList = res.data?.list ?? []
    const total = res.data?.allVersionNum ?? versionList.length
    setVersions(versionList)
    lastVersionIndexRef.current = Math.max(total - 1, 0)

    const currentvId = getFlowVersionCache()
    if (currentvId) {
      clearFlowVersionCache()
    }
    const currentV = versionList.find((el) =>
      currentvId ? el.id === currentvId : el.isCurrent === 1
    )
    setVersion(currentV ?? null)

    // 记录上线的版本
    const onlineVersion = versionList.find((el) => el.isCurrent === 1)
    updateOnlineVid(onlineVersion?.id)
    return versionList
  }

  useEffect(() => {
    void refrenshVersions()
  }, [])

  // 修改名字
  const handleChangName = (id: number, name: string) => {
    if (!spaceId || !Number.isFinite(flowId)) return
    const payload: FlowVersionUpdate = { spaceId, versionId: id, name }
    if (typeof flow.flowType === 'number') {
      payload.flowType = flow.flowType
    }
    captureAndAlertRequestErrorHoc(guardRequest(workflowUpdatePost(payload)))
    // 乐观更新
    setVersions((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          item.name = name
        }
        return item
      })
    )
  }

  const handleDeleteVersion = (versionItem: FlowVersionItem, index: number) => {
    if (!spaceId) return
    confirm({
      title: t('prompt'),
      desc: `${t('skills.deleteOrNot')} ${versionItem.name} ${t('skills.version')}?`,
      onOk: async () => {
        const res = await captureAndAlertRequestErrorHoc(
          guardRequest(workflowDeleteByVersionIdPost(versionItem.id, spaceId))
        )
        if (res && res !== 'canceled') {
          // 乐观更新
          setVersions((prev) => prev.filter((_, i) => i !== index))
        }
      },
    })
  }

  return {
    versions,
    version,
    isOnlineVersion: version?.id === onlineVid,
    isOnlineVersionFun: () => version?.id === onlineVid,
    lastVersionIndexRef,
    setCurrentVersion(versionId: number) {
      const currentV = versions.find((el) => el.id === versionId) ?? null
      setVersion(currentV)
      return currentV
    },
    refrenshVersions,
    deleteVersion: handleDeleteVersion,
    changeName: handleChangName,
  }
}

type BlockerState = 'blocked' | 'unblocked'

type NavigationBlocker = {
  state: BlockerState
  proceed?: () => void
  reset?: () => void
  block: (action: () => void) => void
}

const useNavigationBlocker = (shouldBlock: boolean): NavigationBlocker => {
  const [state, setState] = useState<BlockerState>('unblocked')
  const pendingActionRef = useRef<(() => void) | null>(null)

  const block = useCallback(
    (action: () => void) => {
      if (!shouldBlock) {
        action()
        return
      }
      pendingActionRef.current = action
      setState('blocked')
    },
    [shouldBlock]
  )

  const proceed = useCallback(() => {
    const action = pendingActionRef.current
    pendingActionRef.current = null
    setState('unblocked')
    action?.()
  }, [])

  const reset = useCallback(() => {
    pendingActionRef.current = null
    setState('unblocked')
  }, [])

  useEffect(() => {
    if (!shouldBlock && state === 'blocked') {
      reset()
    }
  }, [reset, shouldBlock, state])

  return { state, proceed, reset, block }
}

// 离开页面保存提示
const useBeforeUnload = (
  flow: FlowHeaderState | null,
  nodes: FlowCanvasNode[],
  preFlow: string,
  onPreFlowChange: () => void
) => {
  const { t } = useTranslation('flow')
  const navigate = useNavigate()
  // 离开提示保存
  useEffect(() => {
    const fun = (e: BeforeUnloadEvent) => {
      // 系统 重新加载 提示
      const confirmationMessage = `${t('flow.unsavedChangesConfirmation')}`
        ; (e || window.event).returnValue = confirmationMessage // Compatible with different browsers
      return confirmationMessage
    }
    window.addEventListener('beforeunload', fun)
    return () => {
      window.removeEventListener('beforeunload', fun)
    }
  }, [])

  // 检查流程变化（忽略节点位置，只对比数据和边）
  const hasChanged = useMemo(() => {
    // 无新数据时视为未修改
    if (!flow) return false

    try {
      const oldFlowData = JSON.parse(preFlow)
      // 旧数据不存在时视为有修改
      if (!oldFlowData) return true

      // 提取新旧节点数据（忽略位置信息）
      const { edges, nodes } = flow
      const { edges: oldEdges, nodes: oldNodes } = oldFlowData

      // 比较边和节点数据
      return !(
        isEqual(edges, oldEdges) &&
        nodes.every((node, i) => isEqual(node.data, oldNodes[i].data))
      )
    } catch {
      return true // 解析失败视为有修改
    }
  }, [preFlow, nodes, flow])

  const blocker = useNavigationBlocker(hasChanged)

  const returnToList = useCallback(() => {
    window.history.state && window.history.state.idx > 0
      ? window.history.back()
      : navigate({ to: '/space/build' })
  }, [navigate])

  const handleReturn = () => {
    blocker.block(() => {
      onPreFlowChange()
      returnToList()
    })
  }

  return {
    returnPage: handleReturn,
    blocker,
    hasChanged,
  }
}

export default Header
