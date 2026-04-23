import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  externalDatabaseByDbIdGet,
  externalDatabaseSyncByDbIdPost,
  externalDatabaseViewBatchCreatePost,
  externalDatabaseViewByViewIdGet,
  externalDatabaseViewCopyByViewIdPost,
  externalDatabaseViewCreatePost,
  externalDatabaseViewDeletePost,
  externalDatabaseViewListGet,
  externalDatabaseViewUpdateByViewIdPost,
} from '@/servers'
import type {
  ExternalDatabaseViewDetail,
  ExternalDatabaseViewFieldDetail,
  ExternalDatabaseViewListItem,
  GetExternalDatabaseDetail,
} from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@gce/ui'
import { Database, Settings } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import BreadcrumbComp from '@/components/breadcrumb'
import DialogComp from '@/components/common/dialog'
import Loading from '@/components/common/loading'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import SvgIcon from '@/components/common/svg-icon'
import { ViewLayout } from '@/components/layout/view-layout'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import DatabaseAnnotationFieldPanel from './components/database-annotation-field-panel'
import DatabaseAnnotationPropertyPanel from './components/database-annotation-property-panel'
import DatabaseAnnotationSidebar from './components/database-annotation-sidebar'
import DatabaseAnnotationViewDialogs from './components/database-annotation-view-dialogs'
import { DB_TYPE_META } from './constants'
import type {
  AnnotationTabKey,
  DatabaseAnnotationFieldItem,
  DatabaseAnnotationFilterState,
  DatabaseAnnotationTableItem,
  DatabaseAnnotationViewItem,
} from './types'
import {
  createDefaultAnnotationFilters,
} from './utils/annotation'

const getStringValue = (...values: unknown[]) => {
  const target = values.find((value) => typeof value === 'string')
  return typeof target === 'string' ? target : ''
}

const getBooleanValue = (...values: unknown[]) => {
  const target = values.find((value) => typeof value === 'boolean')
  return typeof target === 'boolean' ? target : undefined
}

const getStringArrayValue = (...values: unknown[]) => {
  const target = values.find((value) => Array.isArray(value))
  if (!Array.isArray(target) || target.length === 0) return ['']

  const result = target.filter((item): item is string => typeof item === 'string')
  return result.length ? result : ['']
}

const mapFieldFromApi = (
  field: ExternalDatabaseViewFieldDetail & Record<string, unknown>,
  fallbackField?: DatabaseAnnotationFieldItem
): DatabaseAnnotationFieldItem => ({
  id: String(field.id),
  name: field.sourceFieldName,
  type: field.sourceFieldType,
  description: field.sourceFieldComment,
  annotatedDescription: getStringValue(
    field.annotationDesc,
    field.annotatedDescription,
    fallbackField?.annotatedDescription
  ),
  required:
    getBooleanValue(field.required, field.isRequired, fallbackField?.required) ??
    !field.sourceIsNullable,
  sensitive:
    getBooleanValue(field.isSensitive, fallbackField?.sensitive) ?? false,
  openQuery:
    getBooleanValue(field.isOpenQuery, fallbackField?.openQuery) ?? false,
})

const mapViewFromApi = (
  view: ExternalDatabaseViewListItem,
  fields: DatabaseAnnotationFieldItem[] = []
): DatabaseAnnotationViewItem => ({
  id: String(view.id),
  name: view.viewName,
  key: view.sourceViewName,
  description: view.description,
  originalTableName: view.sourceTableName,
  originalDescription: '',
  annotatedName: view.viewName,
  annotatedDescription: view.description,
  exampleQuestions: [''],
  fields,
  originalViewName: view.sourceViewName,
})

const buildViewUpdateParam = (view: DatabaseAnnotationViewItem) => ({
  viewName: view.annotatedName || view.name,
  annotationDesc: view.annotatedDescription || undefined,
  annotatedDescription: view.annotatedDescription || undefined,
  exampleQuestions: (view.exampleQuestions ?? []).map((question) => question ?? ''),
  fields: view.fields.map((field) => ({
    sourceFieldId: Number(field.id),
    annotationDesc: field.annotatedDescription || undefined,
    isSensitive: field.sensitive,
    isOpenQuery: field.openQuery,
    required: field.required,
    isRequired: field.required,
  })),
})

const ANNOTATION_TAB_ITEMS: {
  value: AnnotationTabKey
  labelKey: string
}[] = [
    { value: 'properties', labelKey: 'databaseAnnotation.propertiesTab' },
    { value: 'fields', labelKey: 'databaseAnnotation.fieldsTab' },
  ]

const ANNOTATION_TAB_TRIGGER_CLASS =
  'rounded-none border-b-[2px] mr-8 border-transparent px-0 pt-4 text-[14px] font-medium text-[#344054] data-[state=active]:border-[#2F6BFF] data-[state=active]:bg-transparent data-[state=active]:text-[#2F6BFF] data-[state=active]:shadow-none dark:bg-background dark:text-text-primary dark:data-[state=active]:bg-background dark:data-[state=active]:text-text-primary'

export default function DatabaseAnnotationPage() {
  const { activeSpace } = useAuth()
  const { confirm } = useConfirm()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { t } = useTranslation('space')
  const search = useSearch({
    from: '/_authenticated/space/resource/database/annotation',
  })

  const dbId = Number(search.dbId)
  const routeTableId =
    search.tableId !== undefined
      ? String(search.tableId)
      : search.selectedTableId || ''
  const routeViewId =
    search.viewId !== undefined ? String(search.viewId) : ''
  const spaceId = activeSpace?.id as number
  const [dbDetails, setDbDetails] = useState<GetExternalDatabaseDetail | null>(null)
  const [tables, setTables] = useState<DatabaseAnnotationTableItem[]>([])
  const [selectedTableId, setSelectedTableId] = useState('')
  const [selectedViewId, setSelectedViewId] = useState('')
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [activeTab, setActiveTab] = useState<AnnotationTabKey>('properties')
  const [fieldFilters, setFieldFilters] =
    useState<DatabaseAnnotationFilterState>(createDefaultAnnotationFilters())
  const [selectedFieldIds, setSelectedFieldIds] = useState<string[]>([])
  const [manageOpen, setManageOpen] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [copyOpen, setCopyOpen] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [copyLoading, setCopyLoading] = useState(false)
  const [deleteBlockedOpen, setDeleteBlockedOpen] = useState(false)
  const [batchGenerateOpen, setBatchGenerateOpen] = useState(false)
  const [copyName, setCopyName] = useState('')
  const [createName, setCreateName] = useState('')
  const [createDescription, setCreateDescription] = useState('')
  const [pendingCopyViewId, setPendingCopyViewId] = useState('')
  const [pendingDeleteViewId, setPendingDeleteViewId] = useState('')
  const [batchGenerateTableIds, setBatchGenerateTableIds] = useState<number[]>([])
  const [tableRefreshKey, setTableRefreshKey] = useState(0)
  const [clearSelectionKey, setClearSelectionKey] = useState(0)
  const [sysnLoading, setSysnLoading] = useState(false)

  const selectedTable = useMemo(
    () => tables.find((table) => table.id === selectedTableId) ?? tables[0],
    [selectedTableId, tables]
  )

  const selectedView = useMemo(
    () =>
      selectedTable?.views.find((view) => view.id === selectedViewId) ??
      selectedTable?.views.find((view) => view.id === routeViewId) ??
      selectedTable?.views[0],
    [routeViewId, selectedTable, selectedViewId]
  )

  const replaceViewDraft = useCallback(
    (
      viewId: string,
      updater: (view: DatabaseAnnotationViewItem) => DatabaseAnnotationViewItem
    ) => {
      let nextView: DatabaseAnnotationViewItem | null = null

      setTables((prev) =>
        prev.map((table) => ({
          ...table,
          views: table.views.map((view) => {
            if (view.id !== viewId) return view
            nextView = updater(view)
            return nextView
          }),
        }))
      )

      return nextView
    },
    []
  )

  const fetchViewDetail = useCallback(
    async (viewId: string, fallbackView?: DatabaseAnnotationViewItem) => {
      if (!viewId || !spaceId) return null

      const { data, error } = await externalDatabaseViewByViewIdGet(
        Number(viewId),
        { space_id: spaceId }
      )
      if (error || !data) return null

      const detail = data as ExternalDatabaseViewDetail & Record<string, unknown>
      const fallbackFields = new Map(
        (fallbackView?.fields ?? []).map((field) => [field.id, field])
      )
      const fields = (detail.fields ?? []).map((field) =>
        mapFieldFromApi(
          field as ExternalDatabaseViewFieldDetail & Record<string, unknown>,
          fallbackFields.get(String(field.id))
        )
      )

      const nextView: DatabaseAnnotationViewItem = {
        id: viewId,
        name: data.viewName,
        key: data.sourceViewName,
        description: data.description,
        originalTableName: data.sourceTableName,
        originalDescription: getStringValue(
          detail.sourceTableComment,
          detail.originalDescription,
          fallbackView?.originalDescription
        ),
        annotatedName: data.viewName,
        originalViewName: data.sourceViewName || '',
        annotatedDescription: getStringValue(
          detail.description,
          detail.annotatedDescription,
          detail.annotationDesc,
          fallbackView?.annotatedDescription
        ),
        exampleQuestions: getStringArrayValue(
          detail.exampleQuestions,
          detail.example_queries,
          fallbackView?.exampleQuestions
        ),
        fields,
        protectedDelete: fallbackView?.protectedDelete,
      }

      replaceViewDraft(viewId, () => nextView)
      return nextView
    },
    [replaceViewDraft, spaceId]
  )

  const discardSelectedViewDraft = useCallback(async () => {
    if (!selectedView) return

    await fetchViewDetail(selectedView.id, selectedView)
    setHasUnsavedChanges(false)
  }, [fetchViewDetail, selectedView])

  const fetchTableViews = useCallback(
    async (tableId: string) => {
      if (!dbId || !spaceId || !tableId) return []

      const { data, error } = await externalDatabaseViewListGet({
        db_id: dbId,
        space_id: spaceId,
        page: 1,
        size: 100,
        table_id: Number(tableId),
      })
      if (error) return []

      const nextViews = (data?.content ?? []).map((view) => mapViewFromApi(view))

      setTables((prev) =>
        prev.map((table) =>
          table.id === tableId
            ? {
              ...table,
              managedViewCount: nextViews.length,
              views: nextViews,
            }
            : table
        )
      )

      return nextViews
    },
    [dbId, spaceId]
  )

  const getDbDetails = useCallback(async () => {
    if (!dbId || !spaceId) return

    const { error, data } = await externalDatabaseByDbIdGet(dbId, {
      space_id: spaceId,
    })
    if (!error) {
      setDbDetails(data || null)
    }
  }, [dbId, spaceId])

  useEffect(() => {
    void getDbDetails()
  }, [getDbDetails])

  useEffect(() => {
    const table = tables.find((item) => item.id === selectedTableId)
    if (!table) {
      setSelectedViewId('')
      return
    }

    if (!table.views.length) {
      if (table.managedViewCount > 0) {
        void fetchTableViews(table.id)
      } else {
        setSelectedViewId('')
      }
      return
    }

    const nextSelectedViewId =
      table.views.find((view) => view.id === selectedViewId)?.id ||
      table.views.find((view) => view.id === routeViewId)?.id ||
      table.views[0]?.id ||
      ''

    setSelectedViewId((prev) =>
      prev === nextSelectedViewId ? prev : nextSelectedViewId
    )
  }, [fetchTableViews, routeViewId, selectedTableId, selectedViewId, tables])

  useEffect(() => {
    if (selectedViewId) {
      const fallbackView =
        tables
          .flatMap((table) => table.views)
          .find((view) => view.id === selectedViewId) ?? undefined
      void fetchViewDetail(selectedViewId, fallbackView).then(() => {
        setHasUnsavedChanges(false)
      })
    }
    setSelectedFieldIds([])
    setFieldFilters(createDefaultAnnotationFilters())
  }, [fetchViewDetail, selectedViewId])

  if (!activeSpace) return <SelectSpacePlaceholder />

  const handleSidebarTablesChange = useCallback(
    (nextTables: DatabaseAnnotationTableItem[]) => {
      setTables((prev) =>
        nextTables.map((table) => {
          const currentTable = prev.find((item) => item.id === table.id)
          return currentTable
            ? {
              ...table,
              views: currentTable.views,
            }
            : table
        })
      )
    },
    []
  )

  const updateCurrentView = (
    updater: (view: DatabaseAnnotationViewItem) => DatabaseAnnotationViewItem
  ) => {
    if (!selectedView) return
    setHasUnsavedChanges(true)
    replaceViewDraft(selectedView.id, updater)
  }

  const handleToggleFieldSelection = (fieldId: string, checked: boolean) => {
    setSelectedFieldIds((prev) =>
      checked
        ? Array.from(new Set([...prev, fieldId]))
        : prev.filter((id) => id !== fieldId)
    )
  }

  const handleToggleAllFieldSelection = (checked: boolean) => {
    if (!selectedView) return

    const ids = selectedView.fields
      .filter((field) => {
        const matchesKeyword =
          !fieldFilters.keyword.trim() ||
          `${field.name}${field.description}${field.annotatedDescription}`
            .toLowerCase()
            .includes(fieldFilters.keyword.trim().toLowerCase())
        const matchesOpenQuery =
          fieldFilters.openQuery === 'all' ||
          (fieldFilters.openQuery === 'open'
            ? field.openQuery
            : !field.openQuery)
        const matchesSensitive =
          fieldFilters.sensitive === 'all' ||
          (fieldFilters.sensitive === 'yes'
            ? field.sensitive
            : !field.sensitive)
        const matchesRequired =
          fieldFilters.required === 'all' ||
          (fieldFilters.required === 'yes' ? field.required : !field.required)

        return (
          matchesKeyword &&
          matchesOpenQuery &&
          matchesSensitive &&
          matchesRequired
        )
      })
      .map((field) => field.id)

    setSelectedFieldIds(checked ? ids : [])
  }

  const handleUpdateField = (
    fieldId: string,
    updater: (field: DatabaseAnnotationFieldItem) => DatabaseAnnotationFieldItem
  ) => {
    updateCurrentView((currentView) => ({
      ...currentView,
      fields: currentView.fields.map((field) =>
        field.id === fieldId ? updater(field) : field
      ),
    }))
  }

  const handleBulkAction = (
    action: 'markSensitive' | 'clearSensitive' | 'openQuery' | 'closeQuery'
  ) => {
    if (!selectedFieldIds.length) {
      toast.error(t('databaseAnnotation.selectFieldsFirst'))
      return
    }

    const confirmDescMap = {
      markSensitive: t('databaseAnnotation.confirmMarkSensitive'),
      clearSensitive: t('databaseAnnotation.confirmClearSensitive'),
      openQuery: t('databaseAnnotation.confirmOpenQuery'),
      closeQuery: t('databaseAnnotation.confirmCloseQuery'),
    }

    confirm({
      title: t('common.tip'),
      desc: confirmDescMap[action],
      confirmText: t('common.confirm'),
      cancelBtnText: t('common.cancel'),
      onOk: () => {
        updateCurrentView((currentView) => ({
          ...currentView,
          fields: currentView.fields.map((field) => {
            if (!selectedFieldIds.includes(field.id)) return field
            if (action === 'markSensitive') return { ...field, sensitive: true }
            if (action === 'clearSensitive') return { ...field, sensitive: false }
            if (action === 'openQuery') return { ...field, openQuery: true }
            return { ...field, openQuery: false }
          }),
        }))
        setSelectedFieldIds([])
      },
    })
  }

  const handleSave = async (showSuccess = true) => {
    if (!selectedView || !spaceId) return false

    const requestBody = {
      param: buildViewUpdateParam(selectedView),
      space_id: spaceId,
    }
    setSysnLoading(true)
    const { error } = await externalDatabaseViewUpdateByViewIdPost(
      Number(selectedView.id),
      requestBody as never
    )
    setSysnLoading(false)
    if (error) {
      toast.error(t('databaseAnnotation.saveFailed'))
      return false
    }
    setSysnLoading(true)
    await fetchViewDetail(selectedView.id, selectedView)
    setSysnLoading(false)
    setHasUnsavedChanges(false)

    if (showSuccess) {
      toast.success(t('databaseAnnotation.saveSuccess'))
    }
    return true
  }

  const confirmSwitchWithDirtyGuard = (onProceed: () => void) => {
    if (!hasUnsavedChanges || !selectedView) {
      onProceed()
      return
    }

    confirm({
      title: t('common.tip'),
      desc: t('databaseAnnotation.unsavedChangesMessage'),
      confirmText: t('databaseAnnotation.saveAndSwitch'),
      secondaryActionText: t('databaseAnnotation.discardAndSwitch'),
      secondaryActionDestructive: true,
      cancelBtnText: t('common.cancel'),
      onOk: async () => {
        const saved = await handleSave(false)
        if (!saved) {
          throw new Error('save annotation failed')
        }
        onProceed()
      },
      onSecondaryAction: async () => {
        await discardSelectedViewDraft()
        onProceed()
      },
    })
  }

  const requestSwitchView = (
    nextViewId: string,
    options?: { afterSwitch?: () => void }
  ) => {
    if (!nextViewId || nextViewId === selectedViewId) {
      options?.afterSwitch?.()
      return
    }

    confirmSwitchWithDirtyGuard(() => {
      setSelectedViewId(nextViewId)
      options?.afterSwitch?.()
    })
  }

  const requestSwitchTable = (nextTableId: string) => {
    if (nextTableId === selectedTableId) return

    confirmSwitchWithDirtyGuard(() => {
      setSelectedTableId(nextTableId)
      setSelectedViewId('')
      navigate({
        to: '/space/resource/database/annotation',
        search: {
          dbId: search.dbId,
          dbName: search.dbName,
          tableId: Number(nextTableId),
          viewId: undefined,
          selectedTableId: undefined,
        },
        replace: true,
      })
    })
  }

  const handleRefreshTables = () => {
    setTableRefreshKey((prev) => prev + 1)
  }

  const handleSync = async () => {
    if (!dbId || !spaceId) return

    setSysnLoading(true)
    try {
      const { error } = await externalDatabaseSyncByDbIdPost(dbId, spaceId)
      if (!error) {
        toast.success(t('databaseAnnotation.syncSuccess'))
        handleRefreshTables()

        if (selectedTableId) {
          const nextViews = await fetchTableViews(selectedTableId)
          const nextSelectedViewId =
            nextViews.find((view) => view.id === selectedViewId)?.id ||
            nextViews[0]?.id ||
            ''

          if (nextSelectedViewId === selectedViewId) {
            await fetchViewDetail(nextSelectedViewId, selectedView)
          } else {
            setSelectedViewId(nextSelectedViewId)
          }
        }
      }
    } finally {
      setSysnLoading(false)
    }
  }

  const handleConfirmSync = () => {
    confirm({
      title: t('common.tip'),
      desc: t('databaseAnnotation.syncConfirm'),
      confirmText: t('common.confirm'),
      onOk: handleSync,
    })
  }

  const handleBatchGenerate = async () => {
    const availableTableIds = batchGenerateTableIds.filter((tableId) => {
      const currentTable = tables.find((table) => Number(table.id) === tableId)
      return currentTable?.managedViewCount === 0
    })

    if (!availableTableIds.length) {
      setBatchGenerateOpen(false)
      return
    }

    const { error } = await externalDatabaseViewBatchCreatePost({
      param: {
        dbId,
        tableIds: availableTableIds,
      },
      space_id: spaceId,
    })
    setBatchGenerateOpen(false)

    if (!error) {
      toast.success(t('databaseAnnotation.batchGenerateSuccess'))
      setBatchGenerateTableIds([])
      setClearSelectionKey((prev) => prev + 1)
      handleRefreshTables()
    }
  }

  const handleCreateOpenChange = (open: boolean) => {
    setCreateOpen(open)
    if (!open) {
      setCreateName('')
      setCreateDescription('')
    }
  }

  const handleStartCreate = () => {
    setCreateOpen(true)
  }

  const handleSubmitCreate = async () => {
    if (!selectedTable || !createName.trim()) {
      toast.error(t('databaseAnnotation.viewNameRequired'))
      return
    }

    const sourceFields =
      selectedView?.fields.map((field) => ({
        sourceFieldId: Number(field.id),
        annotationDesc: field.annotatedDescription || undefined,
        isSensitive: field.sensitive,
        isOpenQuery: field.openQuery,
        required: field.required,
        isRequired: field.required,
      })) ?? []

    setCreateLoading(true)
    try {
      const { error } = await externalDatabaseViewCreatePost({
        param: {
          tableId: Number(selectedTable.id),
          viewName: createName.trim(),
          fields: sourceFields.length > 0 ? sourceFields : [],
        },
        space_id: spaceId,
      } as never)

      if (!error) {
        toast.success(t('databaseAnnotation.createViewSuccess'))
        await fetchTableViews(selectedTable.id)
        handleCreateOpenChange(false)
        setSelectedViewId('')
        handleRefreshTables()
      }
    } finally {
      setCreateLoading(false)
    }
  }

  const handleStartCopy = (viewId: string) => {
    const view = selectedTable?.views.find((item) => item.id === viewId)
    if (!view) return

    setPendingCopyViewId(viewId)
    setCopyName(`${view.name}-${Date.now().toString().slice(-6)}`)
    setCopyOpen(true)
  }

  const handleSubmitCopy = async () => {
    if (!selectedTable || !pendingCopyViewId || !copyName.trim()) {
      toast.error(t('databaseAnnotation.viewNameRequired'))
      return
    }

    setCopyLoading(true)
    try {
      const { error } = await externalDatabaseViewCopyByViewIdPost(
        Number(pendingCopyViewId),
        {
          param: { viewName: copyName.trim() },
          space_id: spaceId,
        }
      )

      if (!error) {
        toast.success(t('databaseAnnotation.copyViewSuccess'))
        await fetchTableViews(selectedTable.id)
        setCopyOpen(false)
        setSelectedViewId('')
        handleRefreshTables()
      }
    } finally {
      setCopyLoading(false)
    }
  }

  const handleStartDelete = (viewId: string) => {
    const targetView = selectedTable?.views.find((view) => view.id === viewId)
    if (!targetView) return

    if (targetView.protectedDelete) {
      setDeleteBlockedOpen(true)
      return
    }

    setPendingDeleteViewId(viewId)
    confirm({
      title: t('common.tip'),
      desc: t('databaseAnnotation.deleteViewConfirm', {
        name: targetView.name,
      }),
      confirmText: t('common.delete'),
      destructive: true,
      onOk: async () => {
        const currentViews = selectedTable?.views ?? []
        const deletedIndex = currentViews.findIndex((view) => view.id === viewId)
        const isDeletingCurrentView = selectedViewId === viewId
        const { error } = await externalDatabaseViewDeletePost({
          param: { pks: [Number(viewId)] },
          space_id: spaceId,
        })
        if (!error) {
          toast.success(t('databaseAnnotation.deleteViewSuccess'))
          const nextViews = await fetchTableViews(selectedTable?.id || '')
          setPendingDeleteViewId('')
          if (isDeletingCurrentView) {
            const nextActiveView =
              nextViews[deletedIndex] ??
              nextViews[deletedIndex - 1] ??
              nextViews[0]
            setSelectedViewId(nextActiveView?.id ?? '')
          } else if (!nextViews.some((view) => view.id === selectedViewId)) {
            setSelectedViewId(nextViews[0]?.id ?? '')
          }
          handleRefreshTables()
        }
      },
    })
  }

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      window.history.back()
    } else {
      navigate({
        to: '/space/resource',
        search: { type: 'database', tab: 'direct' },
      })
    }
  }

  const header = (
    <BreadcrumbComp
      list={[
        {
          name: t('resourceTabs.database'),
          to: '/space/resource?type=database',
        },
        {
          name: t('databaseAnnotation.pageTitle'),
          to: '/space/resource/database/annotation',
        },
      ]}
      className='mb-4'
      onBack={handleBack}
    />
  )
  return (
    <ViewLayout scrollable={false} header={header}>
      <div className='animate-in fade-in-0 slide-in-from-bottom-1 flex h-full min-h-0 flex-col bg-white duration-300 dark:bg-background'>
        <Loading loading={sysnLoading}></Loading>
        <div className='flex items-center justify-between px-1 pb-3'>
          <div className='flex items-center gap-2'>
            <div className='flex h-10 w-10 items-center justify-center '>
              {DB_TYPE_META[dbDetails?.dbType as 'mysql']?.icon ? (
                <img
                  src={DB_TYPE_META[dbDetails?.dbType as 'mysql']?.icon}
                  className='w-10'
                  alt=''
                />
              ) : (
                <Database className='size-6' />
              )}
            </div>
            <span className='text-[18px] font-medium text-[#101828] dark:text-text-primary'>
              {dbDetails?.name || '-'}
            </span>
          </div>
        </div>

        <div className='relative flex min-h-0 flex-1 gap-5 rounded-[10px] border border-[#E6EAF2] bg-white p-5 transition-all duration-300 ease-out dark:border-b1 dark:bg-background'>
          <DatabaseAnnotationSidebar
            dbId={dbId}
            spaceId={spaceId}
            targetTableId={routeTableId}
            selectedTableId={selectedTableId}
            refreshKey={tableRefreshKey}
            clearSelectionKey={clearSelectionKey}
            onSelectTable={requestSwitchTable}
            onTablesChange={handleSidebarTablesChange}
            onBatchGenerate={(tableIds) => {
              setBatchGenerateTableIds(tableIds)
              setBatchGenerateOpen(true)
            }}
          />

          <div className='flex min-h-0 flex-1 flex-col rounded-[10px] border border-[#E6EAF2] bg-white dark:border-b1 dark:bg-background'>
            <div className='flex items-center justify-between flex-wrap gap-4 border-b border-[#EEF1F6] px-6 py-4 dark:border-b1'>
              <div className='flex items-center gap-4'>
                <Select
                  value={selectedView?.id ?? ''}
                  onValueChange={(value) => requestSwitchView(value)}
                  disabled={!selectedTable?.views.length}
                >
                  <SelectTrigger className='h-11 w-[258px] rounded-[6px] border-[#D0D5DD] bg-white text-[14px] dark:border-b1 dark:bg-background'>
                    <SvgIcon name='view' className='size-5'></SvgIcon>
                    <SelectValue
                      placeholder={t('databaseAnnotation.selectViewPlaceholder')}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedTable?.views.map((view) => (
                      <SelectItem key={view.id} value={view.id}>
                        {view.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <button
                  type='button'
                  className='inline-flex items-center gap-1.5 text-[14px]'
                  onClick={() => setManageOpen(true)}
                  disabled={!selectedTable}
                >
                  <Settings className='size-4' />
                  {t('databaseAnnotation.manageViews')}
                </button>
              </div>
              <div className='flex items-center gap-2'>
                <Button
                  variant='outline'
                  className='h-7 rounded-[4px] border-[#D0D5DD] px-4 text-[12px]'
                  onClick={handleBack}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  className='h-7 rounded-[4px] bg-[#2F6BFF] px-4 text-[12px] hover:bg-[#1D4ED8]'
                  onClick={() => {
                    void handleSave()
                  }}
                >
                  {t('databaseAnnotation.saveAnnotation')}
                </Button>
                <Button
                  className='h-7 rounded-[4px] bg-[#2F6BFF] px-4 text-[12px] hover:bg-[#1D4ED8]'
                  onClick={handleConfirmSync}
                >
                  {t('databaseAnnotation.syncData')}
                </Button>
              </div>
            </div>

            <div className='flex min-h-0 flex-1 flex-col overflow-hidden px-6 pb-4'>
              {selectedView ? (
                <Tabs
                  value={activeTab}
                  onValueChange={(value) =>
                    setActiveTab(value as AnnotationTabKey)
                  }
                  className='flex min-h-0 flex-1 flex-col'
                >
                  <TabsList className='h-auto w-fit rounded-none bg-transparent p-0'>
                    {ANNOTATION_TAB_ITEMS.map((tab) => (
                      <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className={ANNOTATION_TAB_TRIGGER_CLASS}
                      >
                        {t(tab.labelKey)}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  <TabsContent
                    value='properties'
                    className='mt-0 min-h-0 flex-1 overflow-hidden data-[state=active]:block data-[state=inactive]:hidden'
                  >
                    <div className='h-full overflow-y-auto pr-2 [scrollbar-gutter:stable] [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#D0D5DD] [&::-webkit-scrollbar-track]:bg-transparent'>
                      <DatabaseAnnotationPropertyPanel
                        view={selectedView}
                        onViewChange={updateCurrentView}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent
                    value='fields'
                    className='mt-0 min-h-0 flex-1 overflow-hidden data-[state=active]:block data-[state=inactive]:hidden'
                  >
                    <div className='h-full overflow-hidden'>
                      <DatabaseAnnotationFieldPanel
                        fields={selectedView.fields}
                        filters={fieldFilters}
                        selectedFieldIds={selectedFieldIds}
                        onFiltersChange={setFieldFilters}
                        onToggleFieldSelection={handleToggleFieldSelection}
                        onToggleAllSelection={handleToggleAllFieldSelection}
                        onUpdateField={handleUpdateField}
                        onBulkAction={handleBulkAction}
                      />
                    </div>
                  </TabsContent>
                </Tabs>
              ) : (
                <div className='flex h-full items-center justify-center'>
                  <div className='text-center'>
                    <div className='text-[18px] font-medium text-[#374151] dark:text-text-primary'>
                      {t('databaseAnnotation.emptyViewTitle')}
                    </div>
                    <div className='mt-2 text-[14px] text-[#6B7280] dark:text-text-regular'>
                      {t('databaseAnnotation.emptyViewDescription')}
                    </div>
                    <Button className='mt-5' onClick={handleStartCreate}>
                      {t('databaseAnnotation.newView')}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <DatabaseAnnotationViewDialogs
        currentTableName={selectedTable?.name ?? search.dbName ?? '-'}
        manageOpen={manageOpen}
        createOpen={createOpen}
        copyOpen={copyOpen}
        createLoading={createLoading}
        copyLoading={copyLoading}
        deleteBlockedOpen={deleteBlockedOpen}
        views={selectedTable?.views ?? []}
        copyName={copyName}
        createName={createName}
        createDescription={createDescription}
        onManageOpenChange={setManageOpen}
        onCreateOpenChange={handleCreateOpenChange}
        onCopyOpenChange={setCopyOpen}
        onDeleteBlockedOpenChange={setDeleteBlockedOpen}
        onCopyNameChange={setCopyName}
        onCreateNameChange={setCreateName}
        onCreateDescriptionChange={setCreateDescription}
        onSelectView={(viewId) => {
          requestSwitchView(viewId, {
            afterSwitch: () => setManageOpen(false),
          })
        }}
        onStartCreate={handleStartCreate}
        onStartCopy={handleStartCopy}
        onStartDelete={handleStartDelete}
        onSubmitCreate={handleSubmitCreate}
        onSubmitCopy={handleSubmitCopy}
      />

      <DialogComp
        open={batchGenerateOpen}
        setOpen={setBatchGenerateOpen}
        title={t('common.tip')}
        onSubmit={handleBatchGenerate}
        className='w-[480px]'
      >
        <div className='py-4 text-[16px] leading-7 text-[#374151] dark:text-text-primary'>
          {t('databaseAnnotation.batchGenerateConfirm')}
        </div>
      </DialogComp>
    </ViewLayout>
  )
}
