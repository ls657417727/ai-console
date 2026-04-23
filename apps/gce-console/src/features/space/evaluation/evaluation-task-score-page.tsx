import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Spinner, Textarea } from '@gce/ui'
import BreadcrumbComp from '@/components/breadcrumb'
import FixedActionBar from '@/components/common/fixed-action-bar'
import { ViewLayout } from '@/components/layout/view-layout'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import Table from '@/components/table'
import { type TableColumn } from '@/components/table/type'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import {
  evaluationEvaluationScoreDetailByEvaluationIdGet,
  evaluationEvaluationScorePost,
  type EvaluationDatasetScoreDTO,
} from '@/servers'

type ScoreRecord = Record<string, any>

const SCORE_EDIT_PATTERN = /^-?\d{0,5}(?:\.\d{0,2})?$/
const SCORE_SUBMIT_PATTERN = /^-?\d{1,5}(?:\.\d{1,2})?$/
const REASON_MAX_LENGTH = 100

const normalizeDraftText = (value: unknown) => {
  if (value === undefined || value === null) return ''
  return String(value).trim()
}

const isValidScoreForEdit = (value: string) => value === '' || SCORE_EDIT_PATTERN.test(value)

const isValidScoreForSubmit = (value: unknown) => {
  const score = normalizeDraftText(value)
  return score === '' || SCORE_SUBMIT_PATTERN.test(score)
}

const pickValue = (record: ScoreRecord | undefined, keys: string[]) => {
  for (const key of keys) {
    const value = record?.[key]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return '-'
}

const autoResizeTextarea = (element: HTMLTextAreaElement | null) => {
  if (!element) return
  element.style.height = 'auto'
  element.style.height = `${element.scrollHeight}px`
}

export default function EvaluationTaskScorePage() {
  const { toast } = useToast()
  const { t } = useTranslation('space')
  const { activeSpace } = useAuth()
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/space/evaluation/task/score' })
  const evaluationId = Number(search?.id)

  const [list, setList] = useState<ScoreRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 })
  const [drafts, setDrafts] = useState<Record<string, { personScore?: string; personReason?: string }>>({})

  useEffect(() => {
    if (!evaluationId) {
      toast.error(t('evaluation.taskIdMissing'))
      navigate({ to: '/space/evaluation', search: { type: 'task' } })
    }
  }, [evaluationId, navigate, toast])

  const fetchList = useCallback(async () => {
    if (!evaluationId) return
    setLoading(true)
    const { data, error } = await evaluationEvaluationScoreDetailByEvaluationIdGet(evaluationId, {
      current: pagination.current,
      size: pagination.pageSize,
    })
    setLoading(false)
    if (error) return
    const content = Array.isArray((data as any)?.content)
      ? (data as any)?.content
      : Array.isArray((data as any)?.list)
        ? (data as any)?.list
        : Array.isArray(data)
          ? data
          : []
    const total = (data as any)?.page?.total ?? (data as any)?.total ?? content.length
    setList(content)
    setPagination((prev) => ({ ...prev, total }))
  }, [evaluationId, pagination.current, pagination.pageSize])

  useEffect(() => {
    void fetchList()
  }, [fetchList])

  const updateDraft = (id: string, patch: Partial<{ personScore?: string; personReason?: string }>) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), ...patch },
    }))
  }

  const canSubmit = useMemo(() => Object.keys(drafts).length > 0, [drafts])

  const handleSubmit = async () => {
    if (!canSubmit) {
      toast.info(t('evaluation.scoreRequired'))
      return
    }
    const recordMap = new Map(list.map((record) => [String(record?.id ?? ''), record]))
    const payload: EvaluationDatasetScoreDTO[] = []
    for (const [id, item] of Object.entries(drafts)) {
      if (!isValidScoreForSubmit(item.personScore)) {
        toast.error(t('evaluation.scoreFormatInvalid'))
        return
      }
      const draftReason = item.personReason ?? ''
      if (draftReason.length > REASON_MAX_LENGTH) {
        toast.error(t('evaluation.reasonMaxLength', { count: REASON_MAX_LENGTH }))
        return
      }
      const record = recordMap.get(id)
      const scoreText = normalizeDraftText(item.personScore)
      const personScoreValue = scoreText !== '' ? scoreText : record?.personScore
      const personReasonValue = item.personReason ?? record?.personReason
      const payloadItem: EvaluationDatasetScoreDTO = {
        id: Number(id),
        personScore:
          personScoreValue !== undefined && personScoreValue !== null && personScoreValue !== ''
            ? Number(personScoreValue)
            : undefined,
        personReason: personReasonValue ?? '',
      }
      if (payloadItem.id) {
        payload.push(payloadItem)
      }
    }
    if (!payload.length) {
      toast.info(t('evaluation.scoreRequired'))
      return
    }
    setSubmitLoading(true)
    const { error } = await evaluationEvaluationScorePost(payload)
    setSubmitLoading(false)
    if (error) return
    toast.success(t('evaluation.submitSuccess'))
    setDrafts({})
    navigate({ to: '/space/evaluation', search: { type: 'task' } })
  }

  const getIndexValue = (current: number, size: number, index: number) => {
    return (current - 1) * size + index + 1
  }

  const columns: TableColumn<ScoreRecord>[] = useMemo(
    () => [
      {
        key: 'index',
        title: t('columnIndex'),
        dataIndex: 'index',
        width: 80,
        render: (_value, _record, index) => getIndexValue(pagination.current, pagination.pageSize, index!),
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
        width: 120,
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
        render: (_value, record) => {
          const id = String(record?.id ?? '')
          const draft = drafts[id]
          const value = draft?.personScore ?? record?.personScore ?? ''
          return (
            <Input
              type="number"
              placeholder={t('evaluation.inputPlaceholder')}
              step={0.01}
              className="h-8"
              value={value}
              onChange={(e) => {
                const nextValue = e.target.value
                if (isValidScoreForEdit(nextValue)) {
                  updateDraft(id, { personScore: nextValue })
                }
              }}
            />
          )
        },
      },
      {
        key: 'personReason',
        title: t('evaluation.scoreTable.personReason'),
        dataIndex: 'personReason',
        align: 'left',
        width: 260,
        render: (_value, record) => {
          const id = String(record?.id ?? '')
          const draft = drafts[id]
          const value = draft?.personReason ?? record?.personReason ?? ''
          return (
            <Textarea
              rows={2}
              placeholder={t('evaluation.inputPlaceholder')}
              className="w-50 h-16"
              maxLength={REASON_MAX_LENGTH}
              value={value}
              onInput={(e) => autoResizeTextarea(e.currentTarget)}
              onChange={(e) => {
                updateDraft(id, { personReason: e.target.value.slice(0, REASON_MAX_LENGTH) })
              }}
            />
          )
        },
      },
    ],
    [drafts, t]
  )

  if (!activeSpace) {
    return <SelectSpacePlaceholder />
  }

  return (
    <ViewLayout
      header={(
        <BreadcrumbComp
          list={[
            { name: t('evaluation.appEvaluation'), to: '/space/evaluation?type=task' },
            { name: t('evaluation.manualScore'), to: '/space/evaluation/task/score' },
          ]}
          className="mb-4"
        />
      )}
    >
      <div className="flex flex-col flex-1 min-h-0 pb-16">
        <Card className="mb-4">
          <CardHeader>
            <CardTitle>{t('evaluation.scoreList')}</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner className="size-4" />
                {t('loading')}
              </div>
            ) : (
              <Table
                data={list}
                loading={loading}
                columns={columns}
                rowKey="id"
                pagination={{
                  current: pagination.current,
                  pageSize: pagination.pageSize,
                  total: pagination.total,
                  onChange: (page, size) => {
                    setPagination((prev) => ({ ...prev, current: page, pageSize: size }))
                  },
                }}
              />
            )}
          </CardContent>
        </Card>
        <FixedActionBar>
          <Button variant="outline" onClick={() => navigate({ to: '/space/evaluation', search: { type: 'task' } })}>
            {t('back')}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit || submitLoading}
            className={cn((!canSubmit || submitLoading) && 'opacity-50')}
          >
            {t('evaluation.submitScore')}
          </Button>
        </FixedActionBar>
      </div>
    </ViewLayout>
  )
}
