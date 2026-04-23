import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { CircleCheckIcon, CircleX } from 'lucide-react'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@gce/ui'
import BreadcrumbComp from '@/components/breadcrumb'
import { ViewLayout } from '@/components/layout/view-layout'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import Table from '@/components/table'
import { type TableColumn } from '@/components/table/type'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/auth-provider'
import {
  evaluationEvaluationDetailByEvaluationIdGet,
  evaluationEvaluationScoreDetailByEvaluationIdGet,
} from '@/servers'
import PromptVariableDisplay from '@/features/space/resource/prompt/prompt-variable-display'

const buildExecTypeMap = (t: TFunction): Record<string, string> => ({
  FLOW: t('evaluation.execType.flow'),
  ASSISTANT: t('evaluation.execType.assistant'),
  WORKFLOW: t('evaluation.execType.workflow'),
})

const formatValue = (value: unknown) => {
  if (value === null || value === undefined || value === '') return '-'
  return String(value)
}

const formatDetailValue = (value: unknown) => {
  if (value === null || value === undefined || value === '') return '-'
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value, null, 2)
    } catch {
      return String(value)
    }
  }
  return String(value)
}

type ScoreRecord = Record<string, any>

const pickValue = (record: ScoreRecord | undefined, keys: string[]) => {
  for (const key of keys) {
    const value = record?.[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return '-'
}

type InfoItem = {
  label: string
  value: unknown
  span?: number
  valueClassName?: string
  render?: () => ReactNode
}

type ResultItem = {
  label: string
  value: unknown
}

type StatusKey = 1 | 2 | 3

type StatusInfo = {
  label: string
  className: string
  icon: ReactNode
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
    className: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: <CircleX className="h-3 w-3" />,
  },
  3: {
    label: t('evaluation.statusEnum.success'),
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: <CircleCheckIcon className="h-3 w-3" />,
  },
})

const getStatusInfo = (
  value: unknown,
  statusMap: Record<StatusKey, StatusInfo>
): StatusInfo | undefined => {
  let key = Number(value)
  if (Number.isNaN(key) && typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (normalized.includes('成功') || normalized.includes('完成') || normalized.includes('success')) {
      key = 3
    } else if (normalized.includes('失败') || normalized.includes('failed')) {
      key = 2
    } else if (
      normalized.includes('运行') ||
      normalized.includes('进行') ||
      normalized.includes('执行') ||
      normalized.includes('running')
    ) {
      key = 1
    }
  }
  if (key === 1 || key === 2 || key === 3) return statusMap[key]
  return undefined
}

const renderInfoValue = (item: InfoItem) => {
  if (item.render) return item.render()
  return formatValue(item.value)
}

export default function EvaluationTaskDetailPage() {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const execTypeMap = useMemo(() => buildExecTypeMap(t), [t])
  const statusMap = useMemo(() => buildStatusMap(t), [t])
  const { activeSpace } = useAuth()
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/space/evaluation/task/detail' })
  const evaluationId = Number(search?.id)
  const [activeTab, setActiveTab] = useState<'info' | 'data'>('info')
  const [scoreList, setScoreList] = useState<ScoreRecord[]>([])
  const [scoreLoading, setScoreLoading] = useState(false)
  const [scoreDetailOpen, setScoreDetailOpen] = useState(false)
  const [currentScoreRecord, setCurrentScoreRecord] = useState<ScoreRecord | null>(null)
  const [currentScoreIndex, setCurrentScoreIndex] = useState<number | null>(null)
  const [scorePagination, setScorePagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  })

  useEffect(() => {
    if (!evaluationId) {
      toast.error(t('evaluation.taskIdMissing'))
      navigate({ to: '/space/evaluation', search: { type: 'task' } })
    }
  }, [evaluationId, navigate, toast])

  const { data: detailRes, isFetching } = useQuery({
    queryKey: ['evaluationDetail', evaluationId],
    queryFn: () => evaluationEvaluationDetailByEvaluationIdGet(evaluationId),
    enabled: !!evaluationId,
    gcTime: 0,
  })

  const detail: any = detailRes?.data || {}

  const fetchScoreList = useCallback(async () => {
    if (!evaluationId) return
    setScoreLoading(true)
    const { data, error } = await evaluationEvaluationScoreDetailByEvaluationIdGet(evaluationId, {
      current: scorePagination.current,
      size: scorePagination.pageSize,
    })
    setScoreLoading(false)
    if (error) return
    const content = Array.isArray((data as any)?.content)
      ? (data as any)?.content
      : Array.isArray((data as any)?.list)
        ? (data as any)?.list
        : Array.isArray(data)
          ? data
          : []
    const total = (data as any)?.page?.total ?? (data as any)?.total ?? content.length
    setScoreList(content)
    setScorePagination((prev) => ({ ...prev, total }))
  }, [evaluationId, scorePagination.current, scorePagination.pageSize])

  useEffect(() => {
    if (activeTab !== 'data') return
    void fetchScoreList()
  }, [activeTab, fetchScoreList])

  const infoItems = useMemo<InfoItem[]>(
    () => [
      { label: t('evaluation.taskName'), value: detail?.taskName },
      {
        label: t('evaluation.execTypeLabel'),
        value: execTypeMap[detail?.execType] || detail?.execType,
      },
      { label: t('evaluation.target'), value: detail?.uniqueName || detail?.uniqueId },
      { label: t('evaluation.datasetLabel'), value: detail?.datasetName || detail?.datasetId },
      { label: t('evaluation.model'), value: detail?.modelName },
      {
        label: t('evaluation.rulePrompt'),
        value: detail?.rulePrompt,
        span: 2,
        render: () => (
          <PromptVariableDisplay
            value={detail?.rulePrompt ?? ''}
            className="whitespace-pre-wrap break-words"
          />
        ),
      },
      {
        label: t('evaluation.status'),
        value: detail?.status,
        render: () => {
          const statusInfo = getStatusInfo(detail?.status, statusMap)
          if (!statusInfo) return '-'
          return (
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${statusInfo.className}`}
            >
              {statusInfo.icon}
              {statusInfo.label}
            </span>
          )
        },
      },
    ],
    [detail, execTypeMap, statusMap, t]
  )

  const resultItems = useMemo<ResultItem[]>(
    () => [
      { label: t('evaluation.score.personTotal'), value: detail?.personScoreTotal },
      { label: t('evaluation.score.autoTotal'), value: detail?.autoScoreTotal },
      { label: t('evaluation.score.avgTotal'), value: detail?.avgScoreTotal },
    ],
    [detail]
  )

  const hasResult = useMemo(
    () => resultItems.some((item) => item.value !== null && item.value !== undefined && item.value !== ''),
    [resultItems]
  )

  const scoreDetailFields = useMemo(() => {
    if (!currentScoreRecord) return []
    return [
      {
        label: t('evaluation.scoreTable.index'),
        value: formatDetailValue(currentScoreIndex ?? '-'),
      },
      {
        label: t('evaluation.scoreTable.question'),
        value: formatDetailValue(
          pickValue(currentScoreRecord, ['input', 'question', 'prompt', 'userInput'])
        ),
      },
      {
        label: t('evaluation.scoreTable.answer'),
        value: formatDetailValue(
          pickValue(currentScoreRecord, ['answer', 'result', 'actualOutput', 'modelOutput'])
        ),
      },
      {
        label: t('evaluation.scoreTable.expectedAnswer'),
        value: formatDetailValue(
          pickValue(currentScoreRecord, ['output', 'expectedOutput', 'referenceOutput'])
        ),
      },
      {
        label: t('evaluation.scoreTable.aiScore'),
        value: formatDetailValue(pickValue(currentScoreRecord, ['autoScore', 'aiScore'])),
      },
      {
        label: t('evaluation.scoreTable.aiReason'),
        value: formatDetailValue(pickValue(currentScoreRecord, ['autoReason', 'aiReason'])),
      },
      {
        label: t('evaluation.scoreTable.personScore'),
        value: formatDetailValue(pickValue(currentScoreRecord, ['personScore'])),
      },
      {
        label: t('evaluation.scoreTable.personReason'),
        value: formatDetailValue(pickValue(currentScoreRecord, ['personReason'])),
      },
    ]
  }, [currentScoreIndex, currentScoreRecord, t])

  const scoreColumns: TableColumn<ScoreRecord>[] = useMemo(
    () => [
      {
        key: 'index',
        title: t('evaluation.scoreTable.index'),
        dataIndex: 'index',
        width: 80,
        render: (_value, _record, index) =>
          (scorePagination.current - 1) * scorePagination.pageSize + (index ?? 0) + 1,
      },
      {
        key: 'question',
        title: t('evaluation.scoreTable.question'),
        dataIndex: 'input',
        align: 'left',
        width: 220,
        render: (_value, record) => pickValue(record, ['input', 'question', 'prompt', 'userInput']),
      },
      {
        key: 'answer',
        title: t('evaluation.scoreTable.answer'),
        dataIndex: 'answer',
        align: 'left',
        width: 220,
        render: (_value, record) => pickValue(record, ['answer', 'result', 'actualOutput', 'modelOutput']),
      },
      {
        key: 'expected',
        title: t('evaluation.scoreTable.expectedAnswer'),
        dataIndex: 'output',
        align: 'left',
        width: 220,
        render: (_value, record) => pickValue(record, ['output', 'expectedOutput', 'referenceOutput']),
      },
      {
        key: 'autoScore',
        title: t('evaluation.scoreTable.aiScore'),
        dataIndex: 'autoScore',
        align: 'left',
        width: 140,
        render: (_value, record) => pickValue(record, ['autoScore', 'aiScore']),
      },
      {
        key: 'autoReason',
        title: t('evaluation.scoreTable.aiReason'),
        dataIndex: 'autoReason',
        align: 'left',
        width: 260,
        render: (_value, record) => pickValue(record, ['autoReason', 'aiReason']),
      },
      {
        key: 'personScore',
        title: t('evaluation.scoreTable.personScore'),
        dataIndex: 'personScore',
        align: 'left',
        width: 140,
        render: (_value, record) => pickValue(record, ['personScore']),
      },
      {
        key: 'personReason',
        title: t('evaluation.scoreTable.personReason'),
        dataIndex: 'personReason',
        align: 'left',
        width: 260,
        render: (_value, record) => pickValue(record, ['personReason']),
      },
      {
        key: 'actions',
        title: t('actions'),
        dataIndex: 'actions',
        align: 'left',
        fixed: 'right',
        width: 100,
        render: (_value, record, index) => (
          <Button
            variant="ghost"
            className="h-auto px-0 text-primary hover:bg-transparent"
            onClick={(event) => {
              event.stopPropagation()
              if (!record) return
              setCurrentScoreIndex(
                (scorePagination.current - 1) * scorePagination.pageSize + (index ?? 0) + 1
              )
              setCurrentScoreRecord(record)
              setScoreDetailOpen(true)
            }}
          >
            {t('common.view')}
          </Button>
        ),
      },
    ],
    [scorePagination.current, scorePagination.pageSize, t]
  )

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  return (
    <ViewLayout
      header={(
        <BreadcrumbComp
          list={[
            { name: t('evaluationApp'), to: '/space/evaluation?type=task' },
            { name: t('evaluation.taskDetail'), to: '/space/evaluation/task/detail' },
          ]}
          className="mb-4"
        />
      )}
    >
      <div className="flex flex-col flex-1 min-h-0">
        <Tabs
          value={activeTab}
          onValueChange={(value) => setActiveTab(value as 'info' | 'data')}
          className="flex flex-col flex-1 min-h-0"
        >
        <TabsList className="self-start mb-4">
          <TabsTrigger value="info">{t('evaluation.detailTabs.basicInfo')}</TabsTrigger>
          <TabsTrigger value="data">{t('evaluation.detailTabs.testData')}</TabsTrigger>
        </TabsList>
        <TabsContent value="info" className="flex-1 min-h-0">
          <Card>
            <CardHeader>
              <CardTitle>{t('evaluation.result')}</CardTitle>
            </CardHeader>
            <CardContent>
              {isFetching ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner className="size-4" />
                  {t('loading')}
                </div>
              ) : (
                <div className="space-y-6">
                  <div>
                    {hasResult ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {resultItems.map((item, index) => (
                          <div
                            key={item.label}
                            className="relative overflow-hidden rounded-sm border bg-muted/30 px-4 py-3"
                          >
                            <div className="text-xs text-muted-foreground">{item.label}</div>
                            <div className="mt-2 text-3xl font-semibold leading-none text-primary">
                              {formatValue(item.value)}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        {t('evaluation.resultEmpty')}
                      </div>
                    )}
                  </div>

                  <div className="h-px bg-border" />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-3">
                    {infoItems.map((item) => (
                      <div
                        key={item.label}
                        className={`flex items-start gap-4 ${item.span === 2 ? 'md:col-span-2' : ''}`}
                      >
                        <div className="w-30 shrink-0 text-sm font-medium text-muted-foreground">
                          {item.label}：
                        </div>
                        <div className={`min-w-0 text-sm text-foreground break-words ${item.valueClassName || ''}`}>
                          {renderInfoValue(item)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="data" className="flex-1 min-h-0">
          <Card>
            <CardHeader>
              <CardTitle>{t('evaluation.scoreList')}</CardTitle>
            </CardHeader>
            <CardContent>
              {scoreLoading ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner className="size-4" />
                  {t('loading')}
                </div>
              ) : (
                <Table
                  data={scoreList}
                  loading={scoreLoading}
                  columns={scoreColumns}
                  rowKey="id"
                  pagination={{
                    current: scorePagination.current,
                    pageSize: scorePagination.pageSize,
                    total: scorePagination.total,
                    onChange: (page, size) => {
                      setScorePagination((prev) => ({ ...prev, current: page, pageSize: size }))
                    },
                  }}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>
        </Tabs>
        <Dialog
          open={scoreDetailOpen}
          onOpenChange={(open) => {
            setScoreDetailOpen(open)
            if (!open) {
              setCurrentScoreRecord(null)
              setCurrentScoreIndex(null)
            }
          }}
        >
          <DialogContent className="sm:max-w-[760px]">
            <DialogHeader>
              <DialogTitle>{t('common.detail')}</DialogTitle>
            </DialogHeader>
            <div className="max-h-[60vh] overflow-y-auto pr-2">
              <div className="grid grid-cols-1 gap-3">
                {scoreDetailFields.map((item) => (
                  <div key={item.label} className="p-3">
                    <div className="mb-1">{item.label}</div>
                    <pre className="whitespace-pre-wrap break-words text-sm text-foreground font-sans m-0">
                      {item.value}
                    </pre>
                  </div>
                ))}
                {!scoreDetailFields.length && (
                  <div className="text-sm text-muted-foreground">-</div>
                )}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </ViewLayout>
  )
}
