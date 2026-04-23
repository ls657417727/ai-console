import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { CircleCheckIcon, CircleX, Plus } from 'lucide-react'
import { Button, Tabs, TabsList, TabsTrigger, Tooltip, TooltipContent, TooltipTrigger } from '@gce/ui'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { TableLayout } from '@/components/table/table-layout'
import Table from '@/components/table'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import { type TableColumn } from '@/components/table/type'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import { useConfirm } from '@/hooks/use-confirm'
import {
  evaluationEvaluationDatasetListGet,
  evaluationEvaluationDatasetDeletePost,
  evaluationEvaluationDeleteByEvaluationIdPost,
  evaluationEvaluationExecuteByEvaluationIdPost,
  evaluationEvaluationListGet,
  evaluationEvaluationRuleDeleteByRuleIdPost,
  evaluationEvaluationRuleListGet,
  type EvaluationDatasetPageVO,
  type EvaluationEvaluationDatasetListGetParams,
  type EvaluationEvaluationListGetParams,
  type EvaluationEvaluationRuleListGetParams,
  type EvaluationRulePageVO,
  type EvaluationPageVO,
} from '@/servers'
import RuleImportDialog from './rule-import-dialog'
import { useAuth } from '@/context/auth-provider'
import DatasetCreateDialog from './dataset-create-dialog'
import DatasetDownloadDialog from './dataset-download-dialog'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import Tag from '@gce/ui/custom/tag'

type TabKey = 'task' | 'dataset' | 'rule'

const buildTabsTypeList = (t: TFunction): { value: TabKey; label: string }[] => [
  { value: 'task', label: t('evaluation.tabs.task') },
  { value: 'dataset', label: t('evaluation.tabs.dataset') },
  { value: 'rule', label: t('evaluation.tabs.rule') },
]

const buildExecTypeOptions = (t: TFunction) => [
  { value: 'FLOW', label: t('evaluation.execType.flow') },
  { value: 'ASSISTANT', label: t('evaluation.execType.assistant') },
  { value: 'WORKFLOW', label: t('evaluation.execType.workflow') },
]

const getIndexValue = (current: number, size: number, index: number) => {
  return (current - 1) * size + index + 1
}

type StatusKey = 1 | 2 | 3

type StatusInfo = {
  label: string
  className: string
  icon?: ReactNode
}

const buildStatusMap = (t: TFunction): Record<StatusKey, StatusInfo> => ({
  1: {
    label: t('evaluation.statusEnum.running'),
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: (
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75 animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
      </span>
    ),
  },
  2: {
    label: t('evaluation.statusEnum.failed'),
    className: 'bg-rose-600',
  },
  3: {
    label: t('evaluation.statusEnum.success'),
    className: 'bg-[#00B42A]',
  },
})

const getStatusInfo = (
  value: unknown,
  statusMap: Record<StatusKey, StatusInfo>
): StatusInfo | undefined => {
  const key = Number(value)
  if (key === 1 || key === 2 || key === 3) return statusMap[key]
  return undefined
}

export default function Evaluation() {
  const { t } = useTranslation('space')
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const importRef = useRef<{ open: () => void } | null>(null)
  const createDatasetRef = useRef<{ open: (payload?: { datasetName?: string; originalVersionId?: number }) => void } | null>(null)
  const downloadDatasetRef = useRef<{ open: (payload: { datasetId: number; datasetName?: string }) => void } | null>(null)
  const searchFromUrl = useSearch({ from: '/_authenticated/space/evaluation/' })
  const tabsTypeList = useMemo(() => buildTabsTypeList(t), [t])
  const execType = useMemo(() => buildExecTypeOptions(t), [t])
  const statusMap = useMemo(() => buildStatusMap(t), [t])
  const initialTab = (searchFromUrl.type as TabKey | undefined) || tabsTypeList[0].value

  const { activeSpace } = useAuth()

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  const taskDefaultParams = (): EvaluationEvaluationListGetParams => ({
    current: 1,
    size: 10,
    task_name: undefined,
    exec_type: undefined,
    space_id: activeSpace?.id,
    space_type: activeSpace?.type
  })

  const datasetDefaultParams = (): EvaluationEvaluationDatasetListGetParams => ({
    current: 1,
    size: 10,
    dataset_name: undefined,
    space_id: activeSpace?.id,
    space_type: activeSpace?.type
  })

  const ruleDefaultParams = (): EvaluationEvaluationRuleListGetParams => ({
    current: 1,
    size: 10,
    rule_name: undefined,
    space_id: activeSpace?.id,
    space_type: activeSpace?.type
  })

  const [tabsType, setTabsType] = useState<TabKey>(initialTab)

  const navigate = useNavigate()

  const {
    pagination: taskPagination,
    data: taskData,
    loading: taskLoading,
    search: searchTask,
    setSearchParams: setTaskSearchParams,
    reset: resetTask,
    loaded: taskLoaded,
    reload: reloadTask,
  } = useTable({
    pageSize: 10,
    apiParams: taskDefaultParams(),
    apiFn: (params: EvaluationEvaluationListGetParams) => evaluationEvaluationListGet(params),
    unInitData: initialTab !== 'task',
  })

  const {
    pagination: datasetPagination,
    data: datasetData,
    loading: datasetLoading,
    search: searchDataset,
    setSearchParams: setDatasetSearchParams,
    reset: resetDataset,
    loaded: datasetLoaded,
    reload: reloadDataset,
  } = useTable({
    pageSize: 10,
    apiParams: datasetDefaultParams(),
    apiFn: (params: EvaluationEvaluationDatasetListGetParams) => evaluationEvaluationDatasetListGet(params),
    unInitData: initialTab !== 'dataset',
  })

  const {
    pagination: rulePagination,
    data: ruleData,
    loading: ruleLoading,
    search: searchRule,
    setSearchParams: setRuleSearchParams,
    reset: resetRule,
    loaded: ruleLoaded,
    reload: reloadRule,
  } = useTable({
    pageSize: 10,
    apiParams: ruleDefaultParams(),
    apiFn: (params: EvaluationEvaluationRuleListGetParams) => evaluationEvaluationRuleListGet(params),
    unInitData: initialTab !== 'rule',
  })

  const changeTabs = useCallback(
    (value: TabKey) => {
      navigate({
        from: '/space/evaluation',
        search: { ...searchFromUrl, type: value },
      })
      setTabsType(value)

      if (value === 'task' && !taskLoaded) {
        searchTask()
      }
      if (value === 'dataset' && !datasetLoaded) {
        searchDataset()
      }
      if (value === 'rule' && !ruleLoaded) {
        searchRule()
      }
    },
    [datasetLoaded, navigate, ruleLoaded, searchDataset, searchFromUrl, searchRule, searchTask, taskLoaded]
  )

  const handleDeleteRule = useCallback(
    (rule?: EvaluationRulePageVO) => {
      if (!rule?.id) {
        toast.error(t('ruleIdMissing'))
        return
      }
      confirm({
        desc: t('evaluation.ruleDeleteConfirm', {
          name: rule.ruleName ? `「${rule.ruleName}」` : '',
        }),
        onOk: async () => {
          const { error } = await evaluationEvaluationRuleDeleteByRuleIdPost(Number(rule.id))
          if (!error) {
            toast.success(t('deleteSuccess'))
            reloadRule()
          }
        },
      })
    },
    [confirm, reloadRule, toast]
  )

  const toRulePage = useCallback(
    (actionType: 'view' | 'edit' | 'create', id?: string) => {
      navigate({
        to: '/space/evaluation/rule',
        search: {
          actionType,
          id: actionType === 'create' ? undefined : id,
        },
      })
    },
    [navigate]
  )

  const handleOpenImport = useCallback(() => {
    importRef.current?.open?.()
  }, [importRef])

  const handleOpenCreateDataset = useCallback(() => {
    createDatasetRef.current?.open?.()
  }, [])

  const handleOpenCreateVersion = useCallback((dataset: EvaluationDatasetPageVO) => {
    createDatasetRef.current?.open?.({
      datasetName: dataset.datasetName as string,
      originalVersionId: Number(dataset.originalVersionId || dataset.id),
    })
  }, [])

  const handleOpenDownloadDataset = useCallback(
    (dataset: EvaluationDatasetPageVO) => {
      const datasetId = Number(dataset.originalVersionId || dataset.id)
      if (!datasetId) {
        toast.error(t('datasetIdMissing'))
        return
      }
      downloadDatasetRef.current?.open?.({
        datasetId,
        datasetName: dataset.datasetName as string,
      })
    },
    [toast]
  )

  const handleDeleteDataset = useCallback(
    (dataset?: EvaluationDatasetPageVO) => {
      if (!dataset?.id) {
        toast.error(t('datasetIdMissing'))
        return
      }
      confirm({
        desc: t('evaluation.datasetDeleteConfirm', {
          name: dataset.datasetName ? `「${dataset.datasetName}」` : '',
        }),
        onOk: async () => {
          const { error } = await evaluationEvaluationDatasetDeletePost({
            original_version_id: Number(dataset.originalVersionId || dataset.id),
            dataset_id: Number(dataset.id),
          })
          if (!error) {
            toast.success(t('deleteSuccess'))
            reloadDataset()
          }
        },
      })
    },
    [confirm, reloadDataset, toast]
  )

  const handleDeleteTask = useCallback(
    (task?: EvaluationPageVO) => {
      if (!task?.id) {
        toast.error(t('evaluation.taskIdMissing'))
        return
      }
      confirm({
        desc: t('evaluation.taskDeleteConfirm', {
          name: task.taskName ? `「${task.taskName}」` : '',
        }),
        onOk: async () => {
          const { error } = await evaluationEvaluationDeleteByEvaluationIdPost(Number(task.id))
          if (!error) {
            toast.success(t('deleteSuccess'))
            reloadTask()
          }
        },
      })
    },
    [confirm, reloadTask, toast]
  )

  const handleExecuteTask = useCallback(
    async (task?: EvaluationPageVO) => {
      if (!task?.id) {
        toast.error(t('evaluation.taskIdMissing'))
        return
      }
      const { error } = await evaluationEvaluationExecuteByEvaluationIdPost(Number(task.id))
      if (!error) {
        toast.success(t('evaluation.executeSuccess'))
        reloadTask()
      }
    },
    [reloadTask, t, toast]
  )

  const taskSearchOptions: TableFormSearchConfig<EvaluationEvaluationListGetParams> = useMemo(
    () => ({
      searchFields: [
        { label: t('evaluation.taskName'), key: 'task_name', type: 'input' },
        { label: t('evaluation.execTypeLabel'), key: 'exec_type', type: 'select', options: execType },
      ],
    }),
    [execType, t]
  )

  const datasetSearchOptions: TableFormSearchConfig<EvaluationEvaluationDatasetListGetParams> = useMemo(
    () => ({
      searchFields: [{ label: t('evaluation.datasetName'), key: 'dataset_name', type: 'input' }],
    }),
    [t]
  )

  const ruleSearchOptions: TableFormSearchConfig<EvaluationEvaluationRuleListGetParams> = useMemo(
    () => ({
      searchFields: [{ label: t('evaluation.ruleName'), key: 'rule_name', type: 'input' }],
    }),
    [t]
  )

  const taskColumns: TableColumn<EvaluationPageVO>[] = useMemo(
    () => [
      {
        key: 'index',
        title: t('columnIndex'),
        dataIndex: 'index',
        width: 80,
        render: (_value, _record, index) => getIndexValue(taskPagination.current, taskPagination.pageSize, index!),
      },
      {
        key: 'taskName',
        title: t('evaluation.taskName'),
        dataIndex: 'taskName',
        align: 'left',
        render: (value) => value || '-',
        width: 180,
      },
      {
        key: 'execType',
        title: t('evaluation.execTypeLabel'),
        dataIndex: 'execType',
        align: 'left',
        render: (value) => {
          return value ? <Tag type={value === '助手' ? 'success' : 'primary'}>{value}</Tag> : '-'
        },
        width: 120,
      },
      {
        key: 'uniqueName',
        title: t('evaluation.target'),
        dataIndex: 'uniqueName',
        align: 'left',
        render: (value) => value || '-',
        width: 160,
      },
      {
        key: 'datasetName',
        title: t('evaluation.datasetLabel'),
        dataIndex: 'datasetName',
        align: 'left',
        render: (value) => value || '-',
        width: 160,
      },
      {
        key: 'mode',
        title: t('evaluation.mode'),
        dataIndex: 'mode',
        align: 'left',
        render: (value) => value || '-',
        width: 140,
      },
      {
        key: 'status',
        title: t('evaluation.status'),
        dataIndex: 'status',
        align: 'left',
        render: (value, record) => {
          const statusInfo = getStatusInfo(value, statusMap)
          if (!statusInfo) return '-'
          const isFailed = Number(value) === 2
          const reason = record?.description
          return (
            isFailed && reason ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex flex-col items-start gap-1">
                    <span
                      className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1`}
                    >

                      {statusInfo.icon ? statusInfo.icon :
                        <div className={`size-2 rounded-full ${statusInfo.className}`}></div>
                      }
                      {statusInfo.label}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent className='max-w-[200px]'>
                  <p>{reason}</p>
                </TooltipContent>
              </Tooltip>
            ) : <div className="flex flex-col items-start gap-1">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1`}
              >

                {statusInfo.icon ? statusInfo.icon :
                  <div className={`size-2 rounded-full ${statusInfo.className}`}></div>
                }
                {statusInfo.label}
              </span>
            </div>

          )
        },
        width: 160,
      },
      {
        key: 'createdTime',
        title: t('evaluation.createTime'),
        dataIndex: 'createdTime',
        align: 'left',
        render: (value) => value || '-',
        width: 200,
      },
      {
        key: 'op',
        title: t('common.operations'),
        dataIndex: 'op',
        width: 160,
        fixed: 'right',
        render: (_value, record) => {
          if (!record) return null
          const isExecuting = Number(record?.status) === 1
          const renderList = [
            {
              label: t('common.detail'),
              onClick: () =>
                navigate({
                  to: '/space/evaluation/task/detail',
                  search: { id: record.id?.toString() },
                }),
            },
            {
              label: t('evaluation.manualScore'),
              onClick: () =>
                navigate({
                  to: '/space/evaluation/task/score',
                  search: { id: record.id?.toString() },
                }),
            },
            {
              label: t('evaluation.execute'),
              className: isExecuting ? 'opacity-50 cursor-not-allowed' : '',
              onClick: () => {
                if (isExecuting) return
                handleExecuteTask(record)
              },
            },
            {
              label: t('common.delete'),
              onClick: () => handleDeleteTask(record),
            },
          ]
          return <TableOpButtonGroup renderList={renderList} />
        },
      },
    ],
    [handleDeleteTask, handleExecuteTask, statusMap, t, taskPagination.current, taskPagination.pageSize]
  )

  const datasetColumns: TableColumn<EvaluationDatasetPageVO>[] = useMemo(
    () => [
      {
        key: 'index',
        title: t('columnIndex'),
        dataIndex: 'index',
        width: 80,
        render: (_value, _record, index) =>
          getIndexValue(datasetPagination.current, datasetPagination.pageSize, index!),
      },
      {
        key: 'datasetName',
        title: t('evaluation.datasetName'),
        dataIndex: 'datasetName',
        align: 'left',
        render: (value) => value || '-',
        width: 220,
      },
      {
        key: 'versionName',
        title: t('evaluation.latestVersion'),
        dataIndex: 'versionName',
        align: 'left',
        render: (value) => value || '-',
        width: 160,
      },
      {
        key: 'versionCount',
        title: t('evaluation.versionCount'),
        dataIndex: 'versionCount',
        align: 'left',
        render: (value) => value ?? '-',
        width: 120,
      },
      {
        key: 'updatedTime',
        title: t('evaluation.versionUpdatedAt'),
        dataIndex: 'updatedTime',
        align: 'left',
        render: (value) => value || '-',
        width: 200,
      },
      {
        key: 'op',
        title: t('common.operations'),
        dataIndex: 'op',
        width: 120,
        fixed: 'right',
        render: (_value, record) => {
          if (!record) return null
          const renderList = [
            {
              label: t('common.detail'),
              onClick: () =>
                navigate({
                  to: '/space/evaluation/dataset',
                  search: {
                    id: (record.originalVersionId || record.id)?.toString(),
                    datasetName: record.datasetName as string,
                  },
                }),
            },
            {
              label: t('download'),
              onClick: () => handleOpenDownloadDataset(record),
            },
            {
              label: t('addVersion'),
              onClick: () => handleOpenCreateVersion(record),
            },
            {
              label: t('common.delete'),
              onClick: () => handleDeleteDataset(record),
            },
          ]
          return <TableOpButtonGroup renderList={renderList} />
        },
      },
    ],
    [
      datasetPagination.current,
      datasetPagination.pageSize,
      handleDeleteDataset,
      handleOpenCreateVersion,
      handleOpenDownloadDataset,
      t,
    ]
  )

  const ruleColumns: TableColumn<EvaluationRulePageVO>[] = useMemo(
    () => [
      {
        key: 'index',
        title: t('columnIndex'),
        dataIndex: 'index',
        width: 80,
        render: (_value, _record, index) => getIndexValue(rulePagination.current, rulePagination.pageSize, index!),
      },
      {
        key: 'ruleName',
        title: t('evaluation.ruleName'),
        dataIndex: 'ruleName',
        align: 'left',
        render: (value) => value || '-',
        width: 220,
      },
      {
        key: 'description',
        title: t('evaluation.ruleDescription'),
        dataIndex: 'description',
        align: 'left',
        render: (value) => value || '-',
        width: 220,
      },
      {
        key: 'createdTime',
        title: t('common.updateTime'),
        dataIndex: 'createdTime',
        align: 'left',
        render: (value) => value || '-',
        width: 180,
      },
      {
        key: 'creatorId',
        title: t('evaluation.creator'),
        dataIndex: 'creatorId',
        align: 'left',
        render: (value) => value || '-',
        width: 160,
      },
      {
        key: 'op',
        title: t('common.operations'),
        dataIndex: 'op',
        width: 120,
        fixed: 'right',
        render: (_value, record) => {
          if (!record) return null
          const renderList = [
            {
              label: t('common.detail'),
              onClick: () => toRulePage('view', record.id?.toString()),
            },
            {
              label: t('common.edit'),
              onClick: () => toRulePage('edit', record.id?.toString()),
            },
            {
              label: t('common.delete'),
              onClick: () => handleDeleteRule(record),
            },
          ]
          return <TableOpButtonGroup renderList={renderList} />
        },
      },
    ],
    [handleDeleteRule, rulePagination.current, rulePagination.pageSize, t, toRulePage]
  )

  const taskList = (taskData as EvaluationPageVO[]) || []
  const datasetList = (datasetData as EvaluationDatasetPageVO[]) || []
  const ruleList = (ruleData as EvaluationRulePageVO[]) || []

  const renderSearchForm = () => {
    if (tabsType === 'task') {
      return (
        <div className='flex items-center justify-between'>
          <Button
            variant="default"
            onClick={() => navigate({ to: '/space/evaluation/task/create' })}
          >
            <Plus size={14} />
            {t('evaluation.newTask')}
          </Button>
          <SearchForm
            options={taskSearchOptions}
            onChange={(values) => setTaskSearchParams(values as EvaluationEvaluationListGetParams)}
            onSearch={(values) => searchTask(values as EvaluationEvaluationListGetParams)}
            onReset={() => resetTask()}
          />
        </div>
      )
    }

    if (tabsType === 'dataset') {
      return (
        <div className='flex items-center justify-between'>
          <Button variant="default" onClick={handleOpenCreateDataset}>
            <Plus size={14} />
            {t('newEvaluationSet')}
          </Button>
          <SearchForm
            options={datasetSearchOptions}
            onChange={(values) => setDatasetSearchParams(values as EvaluationEvaluationDatasetListGetParams)}
            onSearch={(values) => searchDataset(values as EvaluationEvaluationDatasetListGetParams)}
            onReset={() => resetDataset()}
          />
        </div>
      )
    }

    return (
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <Button variant="outline" onClick={handleOpenImport}>
            {t('batchImport')}
          </Button>
          <Button variant="default" onClick={() => toRulePage('create')}>
            <Plus size={14} />
            {t('newEvaluationRule')}
          </Button>
        </div>
        <SearchForm
          options={ruleSearchOptions}
          onChange={(values) => setRuleSearchParams(values as EvaluationEvaluationRuleListGetParams)}
          onSearch={(values) => searchRule(values as EvaluationEvaluationRuleListGetParams)}
          onReset={() => resetRule()}
        />
      </div>
    )
  }

  return (
    <TableLayout
      title={
        <div className="flex items-center justify-between">
          <Tabs value={tabsType} onValueChange={(value) => changeTabs(value as TabKey)}>
            <TabsList>
              {tabsTypeList.map((item) => (
                <TabsTrigger key={item.value} value={item.value}>
                  {item.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      }
      tableSearchRender={renderSearchForm()}
    >
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col gap-4">
        <div className="flex-1 min-h-0 pb-4 flex flex-col">
          {tabsType === 'task' && (
            <Table
              data={taskList}
              loading={taskLoading}
              columns={taskColumns}
              rowKey="id"
              pagination={taskPagination}
            />
          )}

          {tabsType === 'dataset' && (
            <Table
              data={datasetList}
              loading={datasetLoading}
              columns={datasetColumns}
              rowKey="id"
              pagination={datasetPagination}
            />
          )}

          {tabsType === 'rule' && (
            <Table
              data={ruleList}
              loading={ruleLoading}
              columns={ruleColumns}
              rowKey="id"
              pagination={rulePagination}
            />
          )}
        </div>
      </div>
      <DatasetCreateDialog ref={createDatasetRef} onSuccess={reloadDataset} />
      <DatasetDownloadDialog ref={downloadDatasetRef} />
      <RuleImportDialog ref={importRef} onChange={reloadRule} />
    </TableLayout>
  )
}
