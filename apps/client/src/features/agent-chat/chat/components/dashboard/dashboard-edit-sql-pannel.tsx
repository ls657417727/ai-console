import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import AceEditor from 'react-ace'
import ace from 'ace-builds/src-noconflict/ace'
import 'ace-builds/src-noconflict/ext-language_tools'
import 'ace-builds/src-noconflict/mode-sql'
import 'ace-builds/src-noconflict/theme-textmate'
import 'ace-builds/src-noconflict/theme-tomorrow_night'
import { Button } from '@gce/ui/components/button'
import { Input } from '@gce/ui/components/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@gce/ui/components/select'
import { Tabs, TabsList, TabsTrigger } from '@gce/ui/components/tabs'
import { useTranslation } from 'react-i18next'
import {
  ChevronDown,
  ChevronRight,
  Columns2,
  Database,
  Loader2,
  Table2,
} from 'lucide-react'
import {
  portalDashboardChatMessagesGet,
  portalDashboardDatabasesGet,
  portalDashboardQueryEditSqlPost,
  portalDashboardQuerySaveSqlPost,
  portalDashboardQuerySqlListGet,
} from '@/servers'
import { useTheme } from '@/context/theme-provider'
import { useToast } from '@/hooks/use-toast'
import { cn, copyText } from '@/lib/utils'
import TableCom from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { ChatChartCard, formatSqlForDisplay } from '@/components/chat-chart'
import Loading from '@/components/common/loading'
import TooltipComp from '@/components/common/tooltip'
import type {
  DashboardEditSqlPannelLayoutMode,
  DashboardEditSqlPannelTreeNode,
  DashboardEditSqlPannelItem,
  DashboardEditSqlPannelDataSource,
  DashboardEditSqlPannelProps,
} from './dashboard'
import { DEFAULT_PAGE_SIZE, EMPTY_SOURCE, MOCK_DASHBOARD_DATA } from './contance'

import {
  filterTreeNodes,
  resolveTableColumns,
  findDefaultExpandedIds,
  getDashboardSqlPanelChartPayload,
  getDashboardSqlPanelId,
  getDashboardSqlPanelSql,
  getDashboardSqlPanelTable,
  getDashboardSqlPanelTitle,
  normalizeDashboardChatMessageOptions,
  normalizeDashboardDatabaseTree,
  normalizeDashboardQueryResultPanel,
  normalizeDashboardSqlPanels,
} from './dashboard-utils'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'
import SvgIcon from '@/components/common/svg-icon'

const SQL_KEYWORD_COMPLETIONS = [
  'SELECT',
  'FROM',
  'WHERE',
  'AND',
  'OR',
  'ORDER BY',
  'GROUP BY',
  'HAVING',
  'LIMIT',
  'OFFSET',
  'JOIN',
  'LEFT JOIN',
  'RIGHT JOIN',
  'INNER JOIN',
  'OUTER JOIN',
  'ON',
  'AS',
  'DISTINCT',
  'COUNT',
  'SUM',
  'AVG',
  'MIN',
  'MAX',
  'CASE',
  'WHEN',
  'THEN',
  'ELSE',
  'END',
  'IN',
  'LIKE',
  'BETWEEN',
  'IS NULL',
  'IS NOT NULL',
  'DESC',
  'ASC',
]

const DASHBOARD_ASIDE_DEFAULT_WIDTH = 276
const DASHBOARD_ASIDE_MIN_WIDTH = 220
const DASHBOARD_ASIDE_MAX_WIDTH = 420

type SqlCompletionItem = {
  caption: string
  value: string
  meta: string
  score: number
}

function buildSqlCompletionItems() {
  return SQL_KEYWORD_COMPLETIONS.map((keyword) => ({
    caption: keyword,
    value: keyword,
    meta: 'keyword',
    score: 1000,
  }))
}

function applySqlEditorMode(editor: any) {
  editor?.getSession?.().setMode('ace/mode/sql')
}

function applySqlCompleters(editor: any, completionItems: SqlCompletionItem[]) {
  const languageTools = ace.require('ace/ext/language_tools')

  const customCompleter = {
    getCompletions: (
      _editor: unknown,
      _session: unknown,
      _pos: unknown,
      prefix: string,
      callback: (error: null, results: SqlCompletionItem[]) => void
    ) => {
      const keyword = prefix.trim().toLowerCase()

      const results = !keyword
        ? completionItems.slice(0, 80)
        : completionItems.filter((item) => {
          const normalizedCaption = item.caption.toLowerCase()
          const normalizedValue = item.value.toLowerCase()
          return (
            normalizedCaption.includes(keyword) ||
            normalizedValue.includes(keyword)
          )
        })

      callback(null, results)
    },
  }

  editor.completers = [
    customCompleter,
    languageTools?.textCompleter,
    languageTools?.keyWordCompleter,
    languageTools?.snippetCompleter,
  ].filter(Boolean)
}

function normalizeBackendSqlPanel(panel: DashboardEditSqlPannelItem) {
  const sql = getDashboardSqlPanelSql(panel)
  if (!sql) return panel

  return {
    ...panel,
    sql: formatSqlForDisplay(sql),
  }
}

export default function DashboardEditSqlPannel({
  className,
  flowId,
  dialogId,
  refreshKey,
  dataSource,
  loading = false,
  activePanelId,
  defaultActivePanelId,
  onActivePanelChange,
  selectorValue,
  defaultSelectorValue,
  onSelectorValueChange,
  selectedNodeId,
  defaultSelectedNodeId,
  layoutMode,
  defaultLayoutMode = 'vertical',
  onLayoutModeChange,
  onSqlChange,
  runLoading = false,
  saveLoading = false,
  readOnlySql = false,
  footerText,
}: DashboardEditSqlPannelProps) {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const { message } = useToast()
  const messageRef = useRef(message)
  const tRef = useRef(t)
  const [remoteData, setRemoteData] =
    useState<DashboardEditSqlPannelDataSource | null>(null)
  const [internalLoading, setInternalLoading] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')
  const [expandedIds, setExpandedIds] = useState<string[]>([])
  const [tablePage, setTablePage] = useState(1)
  const [internalLayoutMode, setInternalLayoutMode] =
    useState<DashboardEditSqlPannelLayoutMode>(defaultLayoutMode)
  const [asideWidth, setAsideWidth] = useState(DASHBOARD_ASIDE_DEFAULT_WIDTH)
  const asideResizeRef = useRef<{
    startX: number
    startWidth: number
  } | null>(null)
  const [internalActivePanelId, setInternalActivePanelId] =
    useState(defaultActivePanelId || '')
  const [internalSelectorValue, setInternalSelectorValue] =
    useState(defaultSelectorValue || '')
  const [internalSelectedNodeId, setInternalSelectedNodeId] =
    useState(defaultSelectedNodeId || '')
  const [sqlDraftMap, setSqlDraftMap] = useState<Record<string, string>>({})
  const [internalRunLoading, setInternalRunLoading] = useState(false)
  const [internalSaveLoading, setInternalSaveLoading] = useState(false)
  const [chatMessagesLoading, setChatMessagesLoading] = useState(false)
  const [sqlListLoading, setSqlListLoading] = useState(false)
  const selectorInitializedRef = useRef(false)

  useEffect(() => {
    messageRef.current = message
    tRef.current = t
  }, [message, t])

  useEffect(() => {
    let disposed = false
    const load = async () => {
      if (dataSource) return
      if (!flowId) return

      setInternalLoading(true)
      const databaseResult = await portalDashboardDatabasesGet({
        flow_id: flowId,
      })
      if (!disposed && !databaseResult.error) {
        setRemoteData((prev) => ({
          ...(prev || EMPTY_SOURCE),
          databaseTree: normalizeDashboardDatabaseTree(databaseResult.data || []),
        }))
      }
      if (!dialogId) {
        if (!disposed) {
          setChatMessagesLoading(false)
          setInternalLoading(false)
        }
        return
      }
      setChatMessagesLoading(true)
      const messageResult = await portalDashboardChatMessagesGet({
        chat_id: dialogId,
      })
      if (!disposed) {
        setChatMessagesLoading(false)
      }
      if (!disposed && !messageResult.error) {
        const nextSelectorOptions = normalizeDashboardChatMessageOptions(
          messageResult.data
        )
        const nextSelectorValue =
          nextSelectorOptions.reduce((maxOption, option) => {
            const currentId = option.messageId ?? Number(option.value)
            const maxId = maxOption?.messageId ?? Number(maxOption?.value)
            if (!maxOption) return option
            if (!Number.isFinite(currentId)) return maxOption
            if (!Number.isFinite(maxId)) return option
            return currentId > maxId ? option : maxOption
          }, nextSelectorOptions[0])?.value || ''
        setRemoteData((prev) => ({
          ...(prev || EMPTY_SOURCE),
          selectorOptions: nextSelectorOptions,
          // panels: nextSelectorOptions.length ? undefined : [],
        }))
        if (selectorValue === undefined) {
          setInternalSelectorValue(nextSelectorValue)
          // setInternalSelectorValue('7586') //有数据的测试
        }
        setInternalActivePanelId('')
        setSqlDraftMap({})
        selectorInitializedRef.current = Boolean(nextSelectorValue)
      }

      if (!disposed && (databaseResult.error || messageResult.error)) {
        messageRef.current({
          variant: 'error',
          description: tRef.current('page.agent.dashboard.editor.loadFailed'),
        })
      }

      if (!disposed) {
        setInternalLoading(false)
      }
    }

    load()

    return () => {
      disposed = true
    }
  }, [dataSource, dialogId, flowId, refreshKey, selectorValue])

  const sourceData = useMemo(() => {
    if (dataSource) return dataSource
    if (remoteData) return remoteData
    if (!flowId) return MOCK_DASHBOARD_DATA
    return EMPTY_SOURCE
  }, [dataSource, flowId, remoteData])

  const panels = useMemo(() => sourceData.panels || [], [sourceData.panels])

  const treeNodes = useMemo(
    () => sourceData.databaseTree || [],
    [sourceData.databaseTree]
  )
  const selectorOptions = useMemo(
    () => sourceData.selectorOptions || [],
    [sourceData.selectorOptions]
  )
  const mergedLoading = loading || internalLoading || chatMessagesLoading || sqlListLoading
  const contentLoading = loading || chatMessagesLoading || sqlListLoading
  const mergedRunLoading = internalRunLoading || runLoading
  const mergedSaveLoading = internalSaveLoading || saveLoading
  const mergedLayoutMode = layoutMode || internalLayoutMode
  const mergedSelectorValue = selectorValue || internalSelectorValue
  const mergedSelectedNodeId = selectedNodeId || internalSelectedNodeId
  const mergedActivePanelId = activePanelId || internalActivePanelId

  useEffect(() => {
    const syncExpandedIds = () => {
      setExpandedIds(findDefaultExpandedIds(treeNodes))
    }

    syncExpandedIds()
  }, [treeNodes])

  useEffect(() => {
    const initSelectorValue = () => {
      if (selectorValue !== undefined) {
        selectorInitializedRef.current = true
        return
      }
      if (selectorInitializedRef.current) return
      if (internalSelectorValue) {
        selectorInitializedRef.current = true
        return
      }
      const nextValue =
        sourceData.selectorValue ||
        selectorOptions.reduce((maxOption, option) => {
          const currentId = option.messageId ?? Number(option.value)
          const maxId = maxOption?.messageId ?? Number(maxOption?.value)
          if (!maxOption) return option
          if (!Number.isFinite(currentId)) return maxOption
          if (!Number.isFinite(maxId)) return option
          return currentId > maxId ? option : maxOption
        }, selectorOptions[0])?.value ||
        ''
      if (nextValue) {
        setInternalSelectorValue(nextValue)
        selectorInitializedRef.current = true
      }
    }

    initSelectorValue()
  }, [
    internalSelectorValue,
    selectorOptions,
    selectorValue,
    sourceData.selectorValue,
  ])

  useEffect(() => {
    let disposed = false

    const loadSqlList = async (isDisposed: () => boolean) => {
      if (dataSource) return
      if (!flowId) return
      if (!mergedSelectorValue) return

      const messageId = Number(mergedSelectorValue)
      if (!Number.isFinite(messageId)) return

      setSqlListLoading(true)
      setSqlDraftMap({})
      const { error, data } = await portalDashboardQuerySqlListGet({
        message_id: messageId,
      })

      if (isDisposed()) return

      if (error) {
        messageRef.current({
          variant: 'error',
          description: tRef.current('page.agent.dashboard.editor.loadFailed'),
        })
        setRemoteData((prev) => ({
          ...(prev || EMPTY_SOURCE),
          panels: [],
        }))
        setSqlListLoading(false)
        return
      }
      setRemoteData((prev) => ({
        ...(prev || EMPTY_SOURCE),
        panels: normalizeDashboardSqlPanels(data || []).map(normalizeBackendSqlPanel),
        selectorValue: mergedSelectorValue,
      }))
      setSqlListLoading(false)
    }

    loadSqlList(() => disposed)

    return () => {
      disposed = true
    }
  }, [dataSource, flowId, mergedSelectorValue, refreshKey])

  useEffect(() => {
    const syncActivePanel = () => {
      if (!panels.length) return
      const exists = panels.some(
        (panel) => getDashboardSqlPanelId(panel) === mergedActivePanelId
      )
      if (exists) return

      const nextPanelId = defaultActivePanelId || getDashboardSqlPanelId(panels[0])
      if (activePanelId === undefined) {
        setInternalActivePanelId(nextPanelId)
      }
      onActivePanelChange?.(nextPanelId, panels[0])
    }

    syncActivePanel()
  }, [
    activePanelId,
    defaultActivePanelId,
    mergedActivePanelId,
    onActivePanelChange,
    panels,
  ])

  useEffect(() => {
    setTablePage(1)
  }, [mergedActivePanelId])

  const activePanel =
    panels.find(
      (panel) => getDashboardSqlPanelId(panel) === mergedActivePanelId
    ) || panels[0]
  const activePanelIdValue = getDashboardSqlPanelId(activePanel)
  const currentSql = activePanel
    ? sqlDraftMap[activePanelIdValue] ?? getDashboardSqlPanelSql(activePanel)
    : ''

  const filteredTreeNodes = useMemo(
    () => filterTreeNodes(treeNodes, searchKeyword),
    [searchKeyword, treeNodes]
  )

  const updateLayoutMode = (nextMode: DashboardEditSqlPannelLayoutMode) => {
    if (layoutMode === undefined) {
      setInternalLayoutMode(nextMode)
    }
    onLayoutModeChange?.(nextMode)
  }

  const updateSelectorValue = (nextValue: string) => {
    selectorInitializedRef.current = true
    if (selectorValue === undefined) {
      setInternalSelectorValue(nextValue)
    }
    onSelectorValueChange?.(nextValue)
  }

  const updateActivePanel = (nextPanelId: string) => {
    const nextPanel = panels.find(
      (panel) => getDashboardSqlPanelId(panel) === nextPanelId
    )
    if (!nextPanel) return
    if (activePanelId === undefined) {
      setInternalActivePanelId(nextPanelId)
    }
    onActivePanelChange?.(nextPanelId, nextPanel)
  }

  const handleSqlChange = (nextSql: string) => {
    if (!activePanel) return
    setSqlDraftMap((prev) => ({
      ...prev,
      [activePanelIdValue]: nextSql,
    }))
    onSqlChange?.(nextSql, activePanel)
  }

  const handleToggleNode = (nodeId: string) => {
    setExpandedIds((prev) =>
      prev.includes(nodeId)
        ? prev.filter((item) => item !== nodeId)
        : [...prev, nodeId]
    )
  }

  const getActiveRecordId = () => {
    if (!activePanel) return null
    return activePanel.recordId || null
  }

  const getActiveMessageId = () => {
    const selectedOption = selectorOptions.find(
      (option) => option.value === mergedSelectorValue
    )
    const messageId = selectedOption?.messageId ?? Number(mergedSelectorValue)
    return Number.isFinite(messageId) ? messageId : undefined
  }

  const updateRemotePanel = (nextPanel: DashboardEditSqlPannelItem) => {
    setRemoteData((prev) => ({
      ...(prev || EMPTY_SOURCE),
      panels: (prev?.panels || panels).map((panel) =>
        getDashboardSqlPanelId(panel) === getDashboardSqlPanelId(nextPanel)
          ? nextPanel
          : panel
      ),
    }))
  }

  const handleRun = async () => {
    if (!activePanel) return

    setInternalRunLoading(true)
    const messageId = getActiveMessageId()
    const recordId = getActiveRecordId()
    if (!messageId) return
    const { error, data } = await portalDashboardQueryEditSqlPost({
      recordId: recordId || undefined,
      messageId,
      editedSql: currentSql,
    })
    setInternalRunLoading(false)
    if (error || !data) return
    const nextPanel = normalizeDashboardQueryResultPanel(activePanel, data)
    const nextSql = data.sql ? formatSqlForDisplay(data.sql) : currentSql
    if (data.sql) {
      setSqlDraftMap((prev) => ({
        ...prev,
        [getDashboardSqlPanelId(nextPanel)]: nextSql,
      }))
    }
    updateRemotePanel({
      ...nextPanel,
      sql: nextSql,
      recordId: data.recordId || activePanel.recordId,
    })
    message({
      variant: 'success',
      description: t('page.agent.dashboard.editor.runSuccess'),
    })

    // 刷新列表
  }

  const handleSave = async () => {
    if (!activePanel) return
    const messageId = getActiveMessageId()
    const recordId = getActiveRecordId()
    if (!messageId) return
    setInternalSaveLoading(true)

    const { error, data } = await portalDashboardQuerySaveSqlPost({
      messageId,
      editedSql: currentSql,
      recordId: recordId || undefined,
    })
    setInternalSaveLoading(false)
    if (error || !data) return
    const nextSql = formatSqlForDisplay(currentSql)
    setSqlDraftMap((prev) => ({
      ...prev,
      [activePanelIdValue]: nextSql,
    }))
    updateRemotePanel({
      ...activePanel,
      recordId: data.recordId || activePanel.recordId,
      sql: nextSql,
    })
    message({
      variant: 'success',
      description: t('page.agent.dashboard.editor.saveSuccess'),
    })


  }

  // handleAsideResizeStart: 记录左侧栏拖拽起点和初始宽度。
  const renderButtonOp = ({
    label,
    icon,
    loading: buttonLoading,
    disabled,
    onClick,
    variant,
    className,
  }: {
    label: string
    icon: string
    loading: boolean
    disabled: boolean
    onClick: () => void
    variant?: 'outline'
    className: string
  }) => (
    <Button
      type='button'
      variant={variant}
      className={className}
      onClick={onClick}
      disabled={disabled}
    >
      {buttonLoading ? (
        <Loader2 className='mr-1.5 size-4 animate-spin' />
      ) : (
        <SvgIcon name={icon} className='mr-1.5 size-4'></SvgIcon>
      )}
      {label}
    </Button>
  )

  const handleAsideResizeStart = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    asideResizeRef.current = {
      startX: event.clientX,
      startWidth: asideWidth,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  // handleAsideResizeMove: 拖动时按最小/最大宽度限制更新左侧栏宽度。
  const handleAsideResizeMove = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    const resizeState = asideResizeRef.current
    if (!resizeState) return

    event.preventDefault()
    const nextWidth = Math.min(
      DASHBOARD_ASIDE_MAX_WIDTH,
      Math.max(
        DASHBOARD_ASIDE_MIN_WIDTH,
        resizeState.startWidth + event.clientX - resizeState.startX
      )
    )
    setAsideWidth(nextWidth)
  }

  // handleAsideResizeEnd: 清理左侧栏拖拽状态。
  const handleAsideResizeEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    asideResizeRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const renderPreviewPanels = (className?: string) => (
    <div className={
      cn('flex min-h-0 flex-col gap-4 rounded-[4px]', className)
    }>

      <DashboardTablePanel
        panel={activePanel}
        currentPage={tablePage}
        onPageChange={setTablePage}
        className={mergedLayoutMode === 'horizontal' ? 'mt-4' : ''}
      />
      <DashboardChartPanel
        dashboardRowChart={mergedLayoutMode === 'horizontal' && activePanel.visualization?.type === 'dashboard'}
        panel={activePanel}
      />
    </div>
  )

  return (
    <section
      className={cn(
        // 'flex h-full min-h-[780px] gap-4 overflow-hidden rounded-[8px] bg-[#EAF1FD] p-4 dark:bg-[#0A1220]',
        'flex h-full min-h-[480px] gap-4 overflow-hidden px-8 ',
        className
      )}
    >
      <div className='relative shrink-0' style={{ width: asideWidth }}>
        <aside className='flex h-full flex-col rounded-[4px] bg-background p-4'>
          <Select
            value={mergedSelectorValue || undefined}
            onValueChange={updateSelectorValue}
          >
            <SelectTrigger className='text-sm text-text-primary shadow-none focus-visible:ring-0 dark:border-white/10 dark:bg-[#0D1420] [&>span]:overflow-hidden [&>span]:text-clip [&>span]:whitespace-nowrap'>
              <SelectValue
                className='overflow-hidden text-clip whitespace-nowrap'
                placeholder={t('page.agent.dashboard.editor.selectorPlaceholder')}
              />
            </SelectTrigger>
            <SelectContent className='w-[var(--radix-select-trigger-width)] max-w-[var(--radix-select-trigger-width)] overflow-hidden'>
              {selectorOptions.map((option) => (
                <SelectItem
                  className='w-full overflow-hidden whitespace-nowrap [&_span]:overflow-hidden [&_span]:whitespace-nowrap'
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className='relative mt-3'>
            <Input
              value={searchKeyword}
              onChange={(event) => setSearchKeyword(event.target.value)}
              placeholder={t('page.agent.dashboard.editor.searchPlaceholder')}
              className='pr-8 h-8 text-sm'
            />
            <span className='z-1 cursor-pointer absolute top-1/2 -translate-y-1/2 right-2 text-text-regular' >
              <SvgIcon className=' size-5' name='search' />
            </span>

          </div>

          <div className='min-h-0 flex-1 overflow-auto pr-1 mt-3'>
            <div className='space-y-1'>
              {filteredTreeNodes.length ? (
                filteredTreeNodes.map((node) => (
                  <DashboardTreeNode
                    key={node.id}
                    node={node}
                    level={0}
                    expandedIds={expandedIds}
                    selectedNodeId={mergedSelectedNodeId}
                    onToggle={handleToggleNode}
                  />
                ))
              ) : (
                <div className='rounded-[6px] border border-dashed border-[#D8E0EC] px-3 py-8 text-center text-sm text-text-regular dark:border-white/10'>
                  {t('page.agent.dashboard.editor.emptyMatchedTable')}
                </div>
              )}
            </div>
          </div>
        </aside>

        <div
          role='separator'
          aria-orientation='vertical'
          aria-label='调整左侧栏宽度'
          aria-valuemin={DASHBOARD_ASIDE_MIN_WIDTH}
          aria-valuemax={DASHBOARD_ASIDE_MAX_WIDTH}
          aria-valuenow={asideWidth}
          className='group/aside-resize absolute -right-1 top-0 h-full w-2 cursor-col-resize'
          onPointerDown={handleAsideResizeStart}
          onPointerMove={handleAsideResizeMove}
          onPointerUp={handleAsideResizeEnd}
          onPointerCancel={handleAsideResizeEnd}
        >
          <span className='absolute right-1 top-0 h-full w-px bg-[#B8C3D9] opacity-0 transition group-hover/aside-resize:opacity-100 dark:bg-white/30' />
        </div>
      </div>

      <main className='flex min-w-0 flex-1 flex-col gap-4'>
        <div className='flex flex-wrap items-center gap-3 rounded-[4px] justify-between  bg-background p-4'>
          <div className='flex gap-2 items-center'>
            {renderButtonOp({
              label: t('page.agent.dashboard.actions.run'),
              icon: 'play',
              loading: mergedRunLoading,
              disabled: mergedLoading || mergedRunLoading,
              onClick: handleRun,
              className: 'h-8 rounded-[4px] bg-[#165DFF] px-4 text-sm font-medium text-white shadow-none hover:bg-[#165DFF]/90',
            })}
            {renderButtonOp({
              label: t('page.agent.dashboard.actions.save'),
              icon: 'save',
              loading: mergedSaveLoading,
              disabled: mergedLoading || mergedSaveLoading,
              onClick: handleSave,
              variant: 'outline',
              className: 'h-8 rounded-[4px] border-[#D4DEEE] bg-white px-4 text-sm font-medium text-text-primary shadow-none hover:bg-[#F5F8FF] dark:border-white/10 dark:bg-[#161E2B] dark:hover:bg-[#1C2533]',
            })}
          </div>

          <div className='flex items-center gap-4'>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className={cn(
                'size-6 rounded-[4px] text-text-regular',
                mergedLayoutMode === 'vertical' &&
                'bg-[#EDEFFC]  dark:bg-layout'
              )}
              onClick={() => updateLayoutMode('vertical')}
            >
              {/* <Rows3 className='size-4' />
                 */}
              <SvgIcon name='y-axis' className='size-5'></SvgIcon>
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              className={cn(
                'size-6 rounded-[4px] text-text-regular',
                mergedLayoutMode === 'horizontal' &&
                'bg-[#EDEFFC]  dark:bg-layout'
              )}
              onClick={() => updateLayoutMode('horizontal')}
            >
              {/* <Columns2 className='size-4' /> */}
              <SvgIcon name='x-axis' className='size-5'></SvgIcon>
            </Button>
          </div>
        </div>

        <div className='flex min-h-0 flex-1 flex-col rounded-[6px] '>
          <div className='flex bg-background items-center justify-between gap-4 px-4 pt-4 dark:border-white/10'>
            <Tabs
              value={getDashboardSqlPanelId(activePanel) || '__empty__'}
              onValueChange={updateActivePanel}
              className='min-w-0 flex-1'
            >
              <TabsList className='h-auto w-full justify-start gap-8 overflow-x-auto rounded-none bg-transparent p-0 dark:bg-transparent border-none'>
                {panels.map((panel, index) => (
                  <TabsTrigger
                    key={getDashboardSqlPanelId(panel)}
                    value={getDashboardSqlPanelId(panel)}
                    className='h-10 rounded-none border-b-2 border-transparent px-0 pb-1 pt-0 text-[15px] font-normal text-text-regular shadow-none data-[state=active]:border-[#165DFF] data-[state=active]:bg-transparent data-[state=active]:shadow-none'
                  >
                    <LineClampTooltip className='max-w-[150px] truncate'>
                      {getDashboardSqlPanelTitle(panel, index) ||
                        getDashboardSqlPanelSql(panel)}
                    </LineClampTooltip>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>


          </div>

          <div
            className={cn(
              'min-h-0 flex-1 overflow-hidden',
              // mergedLayoutMode === 'vertical' ? 'overflow-auto' : 'overflow-hidden'
            )}
          >
            {contentLoading ? (
              <div className='relative h-full rounded-[6px] border border-dashed border-[#D8E0EC] bg-[#F8FAFD] dark:border-white/10 dark:bg-[#0D1420]'>
                <Loading loading className='bg-transparent' />
              </div>
            ) : panels.length === 0 ? (
              <EmptyState
                text={
                  selectorOptions.length === 0
                    ? t('page.agent.dashboard.editor.emptyEditableSql', {
                      defaultValue: '暂无可编辑 SQL',
                    })
                    : t('page.agent.dashboard.editor.emptyAnalysis')
                }
              />
            ) : mergedLayoutMode === 'horizontal' ? (
              <div className='grid h-full min-h-0 grid-cols-[minmax(0,48%)_minmax(0,52%)] gap-4 overflow-auto  no-scrollbar'>
                <div className=''>
                  <DashboardSqlEditorPanel
                    panel={activePanel}
                    sql={currentSql}
                    readOnly={readOnlySql}
                    isDark={resolvedTheme === 'dark'}
                    onChange={handleSqlChange}
                    className='rounded-none'
                  />
                </div>
                <div className='min-h-0 overflow-auto no-scrollbar'>
                  {renderPreviewPanels('rounded-none')}
                </div>
              </div>
            ) : (
              <div className='h-full min-h-0 overflow-auto no-scrollbar'>
                <div className='h-[60%] mb-4'>
                  <DashboardSqlEditorPanel
                    panel={activePanel}
                    sql={currentSql}
                    readOnly={readOnlySql}
                    isDark={resolvedTheme === 'dark'}
                    onChange={handleSqlChange}
                  />
                </div>
                <div className='min-h-[300px]'>
                  {renderPreviewPanels('pb-0')}
                </div>
              </div>
            )}
          </div>


          <div className={
            cn('p-4 text-center text-xs text-text-regular bg-background',
              // mergedLayoutMode === 'vertical' && 'pt-0'
            )
          }>
            {footerText ||
              sourceData.footerText ||
              t('page.agent.dashboard.editor.footer')}
          </div>
        </div>


      </main>
    </section>
  )
}
function EmptyState({ text }: { text: string }) {
  return (
    <div className='flex h-full min-h-[200px] items-center justify-center rounded-[6px] border border-dashed border-[#D8E0EC] bg-[#F8FAFD] text-sm text-text-regular dark:border-white/10 dark:bg-[#0D1420]'>
      {text}
    </div>
  )
}
function DashboardTreeNode({
  node,
  level,
  expandedIds,
  selectedNodeId,
  onToggle,
}: {
  node: DashboardEditSqlPannelTreeNode
  level: number
  expandedIds: string[]
  selectedNodeId?: string
  onToggle: (nodeId: string) => void
}) {
  const { t } = useTranslation()
  const { message } = useToast()
  const hasChildren = Boolean(node.children?.length)
  const expanded = expandedIds.includes(node.id)
  const selected = selectedNodeId === node.id
  const treeIcon =
    node.type === 'database' ? (
      <Database className='size-4 shrink-0 text-[#2F7CF8]' />
    ) : node.type === 'field' ? (
      <Columns2 className='size-4 shrink-0 text-[#8A6DE9]' />
    ) : (
      <Table2 className='size-4 shrink-0 text-[#53C28B]' />
    )
  return (
    <div>
      <div
        className={cn(
          'group flex h-8 w-full items-center rounded-[6px] text-sm transition-colors',
          selected
            ? 'bg-[#E8F0FF] text-[#165DFF] dark:bg-[#13233F]'
            : 'text-text-regular hover:bg-[#F5F8FF] hover:text-text-primary dark:hover:bg-[#172130]'
        )}
        style={{ paddingLeft: `${level * 14 + 8}px` }}
      >
        <button
          type='button'
          className='flex h-full min-w-0 flex-1 items-center gap-2 text-left'
          onClick={() => {
            onToggle(node.id)
          }}
        >
          {hasChildren ? (
            expanded ? (
              <ChevronDown className='size-4 shrink-0' />
            ) : (
              <ChevronRight className='size-4 shrink-0' />
            )
          ) : (
            <span className='size-4 shrink-0' />
          )}
          {treeIcon}
          <span className='min-w-0 flex-1 truncate'>{node.label}</span>
        </button>
        <TooltipComp content={t('page.agent.dashboard.editor.copyName', { defaultValue: '复制名称' })}>
          <button
            type='button'
            className='mr-1 hidden size-6 shrink-0 items-center justify-center rounded-[4px] text-text-regular hover:bg-black/5 hover:text-text-primary group-hover:flex dark:hover:bg-white/10'
            onClick={(event) => {
              event.stopPropagation()
              void copyText(node.label).then((success) => {
                message({
                  variant: success ? 'success' : 'error',
                  description: success ? t('common.copySuccess') : '复制失败',
                })
              })
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== ' ') return
              event.preventDefault()
              event.stopPropagation()
              void copyText(node.label).then((success) => {
                message({
                  variant: success ? 'success' : 'error',
                  description: success ? t('common.copySuccess') : '复制失败',
                })
              })
            }}
          >
            <SvgIcon name='copy' className='size-4' />
          </button>
        </TooltipComp>
      </div>

      {hasChildren && expanded ? (
        <div className='mt-1 space-y-1'>
          {node.children?.map((childNode) => (
            <DashboardTreeNode
              key={childNode.id}
              node={childNode}
              level={level + 1}
              expandedIds={expandedIds}
              selectedNodeId={selectedNodeId}
              onToggle={onToggle}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
function DashboardTablePanel({
  panel,
  currentPage,
  onPageChange,
  className = ''
}: {
  panel?: DashboardEditSqlPannelItem
  currentPage: number
  className?: string
  onPageChange: (page: number) => void
}) {
  const { t } = useTranslation()

  const table = getDashboardSqlPanelTable(panel)
  // 如果是仪表盘 visualization.type === 'dashboard'返回null
  if (panel?.visualization?.type === 'dashboard') {
    return null
  }
  if (!table) {
    return <EmptyState text={t('page.agent.dashboard.editor.emptyTable')} />
  }
  const columns = resolveTableColumns(table)
  const pageSize = table.pageSize || DEFAULT_PAGE_SIZE
  const total = table.total || table.rows.length
  type DashboardTableRow = Record<string, unknown> & { __rowKey: string }
  const tableData: DashboardTableRow[] = table.rows.map((row, rowIndex) => ({
    ...row,
    __rowKey: `${getDashboardSqlPanelId(panel)}-${rowIndex}`,
  }))
  const tableColumns: TableColumn<DashboardTableRow>[] = columns.map((column) => ({
    key: column,
    title: column,
    dataIndex: column as keyof DashboardTableRow,
    className: 'text-text-regular',
  }))

  return (
    <div className={cn('flex flex-col', className)}>
      <TableCom
        data={tableData}
        columns={tableColumns}
        rowKey='__rowKey'
        boxClassName='min-h-0 gap-0 max-h-[340px]'
        className='text-sm '
      // emptyText={t('page.agent.dashboard.editor.emptyTable')}
      // pagination={{
      //   current: currentPage,
      //   total,
      //   pageSize,
      //   showSizeChanger: false,
      //   onChange: onPageChange,
      // }}
      />
    </div>
  )
}
function DashboardChartPanel({
  panel,
  dashboardRowChart = false,
}: {
  panel?: DashboardEditSqlPannelItem
  dashboardRowChart?: boolean
}) {
  const { t } = useTranslation()
  const chartPayload = getDashboardSqlPanelChartPayload(panel)
  const datas = chartPayload?.tabs?.data || {}
  console.log('chartPayload', chartPayload)

  if (!chartPayload) {
    return <EmptyState text={t('page.agent.dashboard.editor.emptyChart')} />
  }
  if (dashboardRowChart === false && datas.columns?.length === 0 || datas.rows?.length === 0) {
    return <EmptyState text={t('page.agent.dashboard.editor.emptyChart')} />
  }
  if (dashboardRowChart === true && (chartPayload?.widgets || [])?.length === 0) {
    return <EmptyState text={t('page.agent.dashboard.editor.emptyChart')} />
  }
  return (
    <div className={
      cn('h-full min-h-0 overflow-auto rounded-[6px] mt-[-16px] mb-4',
        // panel?.visualization?.type === 'dashboard' ? '' : 'mt-[-16px] mb-4',
        dashboardRowChart && 'mt-[-0px]'
      )
    }>
      <ChatChartCard
        chart={chartPayload}
        hideDetails
        hideTabBar
        dashboardRowChart={dashboardRowChart}
      />
    </div>
  )
}
function DashboardSqlEditorPanel({
  panel,
  sql,
  readOnly,
  isDark,
  onChange,
  className = ''
}: {
  panel?: DashboardEditSqlPannelItem
  sql: string
  className?: string
  readOnly: boolean
  isDark: boolean
  onChange: (value: string) => void
}) {
  const { t } = useTranslation()
  const editorRef = useRef<any>(null)
  const completionItems = useMemo(() => buildSqlCompletionItems(), [])

  useEffect(() => {
    if (!editorRef.current) return
    applySqlEditorMode(editorRef.current)
    applySqlCompleters(editorRef.current, completionItems)
  }, [completionItems])

  if (!panel) {
    return <EmptyState text={t('page.agent.dashboard.editor.emptyPanel')} />
  }

  return (
    <div className={
      cn('flex h-full min-h-0 flex-col rounded-[6px] py-4 bg-background', className)
    }>
      <style>
        {`
          .dashboard-sql-editor .ace_keyword {
            color: #2563eb !important;
          }
          .dashboard-sql-editor .ace_support,
          .dashboard-sql-editor .ace_support.ace_function,
          .dashboard-sql-editor .ace_storage {
            color: #9333ea !important;
          }
          .dashboard-sql-editor .ace_string {
            color: #16a34a !important;
          }
          .dashboard-sql-editor .ace_constant,
          .dashboard-sql-editor .ace_constant.ace_numeric {
            color: #ea580c !important;
          }
          .dashboard-sql-editor .ace_comment {
            color: #94a3b8 !important;
            font-style: italic;
          }
          .dashboard-sql-editor .ace_operator {
            color: #0f766e !important;
          }
          .dashboard-sql-editor .ace_gutter {
            background: transparent !important;
            border-right: none !important;
            color: #9CA3AF !important;
          }
          .dashboard-sql-editor .ace_gutter-cell {
            color: #9CA3AF !important;
            font-style: italic !important;
            padding-right: 16px !important;
          }
          .dashboard-sql-editor .ace_fold-widget {
            color: #9CA3AF !important;
          }
          .dashboard-sql-editor .ace_gutter-active-line {
            background: transparent !important;
          }
          .dashboard-sql-editor .ace_marker-layer .ace_active-line {
            background: rgba(37, 99, 235, 0.06) !important;
          }
          .dark .dashboard-sql-editor .ace_keyword {
            color: #93c5fd !important;
          }
          .dark .dashboard-sql-editor .ace_support,
          .dark .dashboard-sql-editor .ace_support.ace_function,
          .dark .dashboard-sql-editor .ace_storage {
            color: #d8b4fe !important;
          }
          .dark .dashboard-sql-editor .ace_string {
            color: #bbf7d0 !important;
          }
          .dark .dashboard-sql-editor .ace_constant,
          .dark .dashboard-sql-editor .ace_constant.ace_numeric {
            color: #fed7aa !important;
          }
          .dark .dashboard-sql-editor .ace_comment {
            color: #64748b !important;
          }
          .dark .dashboard-sql-editor .ace_operator {
            color: #5eead4 !important;
          }
          .dark .dashboard-sql-editor .ace_gutter,
          .dark .dashboard-sql-editor .ace_gutter-cell,
          .dark .dashboard-sql-editor .ace_fold-widget {
            color: #7D8590 !important;
          }
          .dark .dashboard-sql-editor .ace_marker-layer .ace_active-line {
            background: rgba(147, 197, 253, 0.08) !important;
          }
        `}
      </style>
      {/*   <div className='border-b border-[#E9EEF6] px-4 py-3 dark:border-white/10'>
        <div className='flex items-center gap-2 text-sm font-medium text-text-primary'>
          <span className='h-4 w-[3px] rounded-full bg-[#165DFF]' />
          {t('page.agent.dashboard.editor.sqlTitle')}
        </div>
        {panel.description ? (
          <div className='mt-1 text-sm text-text-regular'>
            {panel.description}
          </div>
        ) : null}
      </div> */}
      <div className='min-h-0 flex-1 overflow-auto'>
        <AceEditor
          mode='sql'
          theme={isDark ? 'tomorrow_night' : 'textmate'}
          value={sql}
          onChange={onChange}
          className='dashboard-sql-editor'
          width='100%'
          height='100%'
          readOnly={readOnly}
          fontSize={14}
          lineHeight={24}
          showPrintMargin={false}
          showGutter
          highlightActiveLine={!readOnly}
          wrapEnabled
          setOptions={{
            tabSize: 2,
            useWorker: false,
            showLineNumbers: true,
            enableBasicAutocompletion: true,
            enableLiveAutocompletion: true,
            enableSnippets: true,
          }}
          onLoad={(editor) => {
            editorRef.current = editor
            applySqlEditorMode(editor)
            applySqlCompleters(editor, completionItems)
          }}
          editorProps={{ $blockScrolling: true }}
        />
      </div>
    </div>
  )
}
