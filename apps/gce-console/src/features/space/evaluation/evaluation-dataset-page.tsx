import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Button, Card, CardContent, CardHeader, CardTitle, Spinner, downloadBlob } from '@gce/ui'
import Table from '@/components/table'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import { type TableColumn } from '@/components/table/type'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import {
  evaluationEvaluationDatasetDeletePost,
  evaluationEvaluationDatasetDetailGet,
  evaluationEvaluationVersionDatasetDeleteByDataIdPost,
  evaluationEvaluationVersionDatasetExportDatasetZipGet,
  evaluationEvaluationVersionDatasetListGet,
  type EvaluationDatasetDetailVO,
  type EvaluationEvaluationVersionDatasetListGetParams,
  type EvaluationVersionDatasetPageVO,
} from '@/servers'
import BreadcrumbComp from '@/components/breadcrumb'
import { ViewLayout } from '@/components/layout/view-layout'
import VersionDataEditDialog from './version-data-edit-dialog'
import VersionDataImportDialog from './version-data-import-dialog'
import DatasetCreateDialog from './dataset-create-dialog'
import { useTranslation } from 'react-i18next'

type VersionItem = EvaluationDatasetDetailVO & { description?: string }

export default function EvaluationDatasetPage() {
  const search = useSearch({ from: '/_authenticated/space/evaluation/dataset/' })
  const datasetId = Number(search?.id)
  const datasetName = search?.datasetName
  const navigate = useNavigate()
  const { confirm } = useConfirm()
  const { toast } = useToast()
  const { t } = useTranslation('space')

  const [versions, setVersions] = useState<VersionItem[]>([])
  const [loadingVersion, setLoadingVersion] = useState(false)
  const [selectedVersionId, setSelectedVersionId] = useState<number | undefined>()

  const [dataLoading, setDataLoading] = useState(false)
  const [dataList, setDataList] = useState<EvaluationVersionDatasetPageVO[]>([])
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 })

  const dataEditRef = useRef<{ open: (payload: any) => void } | null>(null)
  const importRef = useRef<{ open: (datasetId: number) => void } | null>(null)
  const createVersionRef = useRef<{ open: (payload?: { datasetName?: string; originalVersionId?: number }) => void } | null>(null)

  const fetchVersions = async () => {
    if (!datasetId) return
    setLoadingVersion(true)
    const { data, error } = await evaluationEvaluationDatasetDetailGet({ original_version_id: datasetId })
    setLoadingVersion(false)
    if (error) return
    setVersions(data || [])
    if (data && data.length) {
      setSelectedVersionId((prev) => prev ?? data[0].id)
    }
  }

  useEffect(() => {
    if (!datasetId) {
      toast.error(t('datasetIdMissing'))
      navigate({ to: '/space/evaluation', search: { type: 'dataset' } })
      return
    }
    fetchVersions()
  }, [datasetId])

  const fetchDataList = async (params?: Partial<EvaluationEvaluationVersionDatasetListGetParams>) => {
    if (!selectedVersionId) return
    const query = {
      current: pagination.current,
      size: pagination.pageSize,
      dataset_id: selectedVersionId,
      ...params,
    }
    setDataLoading(true)
    const { data, error } = await evaluationEvaluationVersionDatasetListGet(query)
    setDataLoading(false)
    if (!error) {
      setDataList(data?.content || [])
      setPagination((prev) => ({
        ...prev,
        current: query.current || 1,
        pageSize: query.size || prev.pageSize,
        total: data?.page?.total || 0,
      }))
    }
  }

  useEffect(() => {
    if (selectedVersionId) {
      fetchDataList({ current: 1 })
    }
  }, [selectedVersionId])

  const versionColumns: TableColumn<EvaluationVersionDatasetPageVO>[] = useMemo(
    () => [
      {
        key: 'index',
        title: t('columnIndex'),
        dataIndex: 'index',
        width: 80,
        render: (_value, _record, index) => (pagination.current - 1) * pagination.pageSize + (index || 0) + 1,
      },
      { key: 'input', title: t('userInputColumn'), dataIndex: 'input', align: 'left' },
      { key: 'output', title: t('expectedOutputColumn'), dataIndex: 'output', align: 'left' },
      {
        key: 'op',
        title: t('actions'),
        dataIndex: 'op',
        width: 120,
        render: (_value, record) => {
          const renderList = [
            {
              label: t('edit'),
              onClick: () => dataEditRef.current?.open?.({ datasetId: selectedVersionId!, record }),
            },
            {
              label: t('delete'),
              onClick: () =>
                confirm({
                  desc: t('confirmDeleteRecord'),
                  destructive: true,
                  onOk: async () => {
                    const { error } = await evaluationEvaluationVersionDatasetDeleteByDataIdPost(Number(record?.id))
                    if (!error) {
                      toast.success(t('deleteSuccess'))
                      fetchDataList()
                    }
                  },
                }),
            },
          ]
          return <TableOpButtonGroup renderList={renderList} />
        },
      },
    ],
    [confirm, pagination.current, pagination.pageSize, selectedVersionId, toast, t]
  )

  const handleDeleteVersion = async (version: VersionItem) => {
    if (!datasetId || !version?.id) return
    confirm({
      desc: t('confirmDeleteVersion', { versionName: version.versionName || '' }),
      destructive: true,
      onOk: async () => {
        const { error } = await evaluationEvaluationDatasetDeletePost({
          original_version_id: datasetId,
          dataset_id: Number(version.id),
        })
        if (!error) {
          toast.success(t('deleteSuccess'))
          await fetchVersions()
          if (version.id === selectedVersionId) {
            setSelectedVersionId(undefined)
          }
        }
      },
    })
  }

  const handleDownload = async () => {
    if (!selectedVersionId) return
    const { error, data } = await evaluationEvaluationVersionDatasetExportDatasetZipGet(
      { original_version_id: datasetId, version_ids: [selectedVersionId] },
      { responseType: 'blob' }
    )
    if (!error) {
      downloadBlob(data as unknown as Blob, t('evaluationDatasetZipName'))
      toast.success(t('downloadSuccess'))
    }
  }

  const handleAddVersion = () => {
    createVersionRef.current?.open?.({ datasetName, originalVersionId: datasetId })
  }

  const currentVersionName = versions.find((item) => item.id === selectedVersionId)?.versionName
  const breadcrumbList = useMemo(
    () => [
      { name: t('evaluationApp'), to: '/space/evaluation?type=dataset' },
      { name: datasetName || t('datasetDetail'), to: '/space/evaluation/dataset' },
    ],
    [datasetName, t]
  )

  return (
    <ViewLayout
      scrollable={false}
      header={<BreadcrumbComp list={breadcrumbList} className="mb-4" />}
    >
      <div className="flex flex-1 h-full flex-col min-h-0 gap-4">
        <div className="flex flex-1 min-h-0 gap-4">
          <div className="w-64 border rounded-xl p-3 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{t('versionList')}</div>
              <Button size="sm" onClick={handleAddVersion}>
                {t('addVersion')}
              </Button>
            </div>
            <div className="flex-1 overflow-auto space-y-2">
              {loadingVersion && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner className="h-4 w-4" />
                  {t('loading')}
                </div>
              )}
              {!loadingVersion &&
                versions.map((item) => (
                  <div
                    key={item.id}
                    className={`border rounded-sm px-3 py-2 cursor-pointer ${item.id === selectedVersionId ? 'border-primary bg-primary/5' : ''}`}
                    onClick={() => setSelectedVersionId(item.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-medium">{item.versionName || '-'}</div>
                      <Button
                        size="sm"
                        variant="link"
                        className="text-error"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteVersion(item)
                        }}
                      >
                        {t('delete')}
                      </Button>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">{item.updatedTime || '-'}</div>
                  </div>
                ))}
              {!loadingVersion && !versions.length && <div className="text-sm text-muted-foreground">{t('noVersions')}</div>}
            </div>
          </div>
          <div className="flex-1 h-full min-w-0 flex flex-col gap-3">
            <Card className='flex h-full min-h-0 flex-col shadow-none'>
              <CardHeader className="shrink-0 flex flex-row items-center justify-between">
                <div>
                  <CardTitle>{datasetName || t('evaluationDataset')}</CardTitle>
                  <div className="text-sm text-muted-foreground mt-1">
                    {t('currentVersionLabel', { name: currentVersionName || '-' })}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={handleDownload} disabled={!selectedVersionId}>
                    {t('downloadDataset')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => importRef.current?.open?.(selectedVersionId!)}
                    disabled={!selectedVersionId}
                  >
                    {t('import')}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => dataEditRef.current?.open?.({ datasetId: selectedVersionId! })}
                    disabled={!selectedVersionId}
                  >
                    {t('add')}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 min-h-0 flex-col gap-3 overflow-hidden">
                <Table
                  data={dataList}
                  loading={dataLoading}
                  columns={versionColumns}
                  rowKey="id"
                  boxClassName="min-h-0"
                  pagination={{
                    current: pagination.current,
                    pageSize: pagination.pageSize,
                    total: pagination.total,
                    onChange: (page, pageSize) => fetchDataList({ current: page, size: pageSize }),
                  }}
                />
              </CardContent>
            </Card>
          </div>
          <VersionDataEditDialog ref={dataEditRef} onSuccess={() => fetchDataList()} />
          <VersionDataImportDialog ref={importRef} onSuccess={() => fetchDataList()} />
          <DatasetCreateDialog ref={createVersionRef} onSuccess={fetchVersions} />
        </div>
      </div>
    </ViewLayout>
  )
}
