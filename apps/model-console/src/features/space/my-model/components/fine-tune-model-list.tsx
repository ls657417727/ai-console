import { useNavigate } from '@tanstack/react-router'
import {
  modelDeletePost,
  modelPageFineTuneGet,
  modelPublishCancelPost,
  modelPublishSubmitPost,
} from '@/servers'
import { Button } from '@gce/ui'
import Tag from '@gce/ui/custom/tag'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/hooks/use-confirm'
import { useDict } from '@/hooks/use-dict'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import Table from '@/components/table'
import { TableLayout } from '@/components/table/table-layout'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import {
  modelStatusTagMap,
  publishedStatusList,
  publishingStatusList,
  unpublishedStatusList,
} from './constants'
import ModelListSearch from './model-list-search'
import type { FineTuneModelSearchParams } from './types'
import StatusCircle from '@gce/ui/custom/status-circle'

type Props = {
  spaceId: string
  initialName?: string
}

export default function FineTuneModelList({ spaceId, initialName }: Props) {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const navigate = useNavigate()
  const { data: modelStatusOptions, dataMap: modelStatusDataMap } =
    useDict('model_status')
  const { dataMap: modelTypeDataMap } = useDict('model_type')
  const { dataMap: trainingMethodSftDataMap } = useDict(
    'fine_tuning_task_training_method_sft'
  )
  const { dataMap: trainingMethodRlDataMap } = useDict(
    'fine_tuning_task_training_method_rl'
  )
  const { dataMap: trainingMethodPostPretrainDataMap } = useDict(
    'fine_tuning_task_training_method_postpretrain'
  )
  const { dataMap: trainingWaySftDataMap } = useDict(
    'fine_tuning_task_training_way_sft'
  )
  const { dataMap: trainingWayRlDataMap } = useDict(
    'fine_tuning_task_training_way_rl'
  )
  const {
    data,
    columns,
    loading,
    pagination,
    reload,
    reset,
    search,
    setSearchParams,
  } = useTable({
    pageSize: 10,
    apiParams: {
      spaceId,
      sourceTypes: undefined,
      name: initialName || undefined,
      baseModelId: undefined,
      status: undefined,
    } as FineTuneModelSearchParams,
    apiFn: (params: FineTuneModelSearchParams) => {
      return modelPageFineTuneGet(params as any)
    },
    columns: [
      {
        key: 'name',
        title: t('page.myModel.fields.modelName'),
        dataIndex: 'name',
        width: 180,
      },
      {
        key: 'baseModelName',
        title: t('page.myModel.fields.baseModel'),
        dataIndex: 'baseModelName',
        width: 180,
      },
      {
        key: 'taskName',
        title: t('page.myModel.fields.source'),
        dataIndex: 'taskName',
        width: 180,
        render: (value, record) => {
          return value ? <span className='text-primary cursor-pointer' onClick={() => {
            navigate({
              to: '/space/model-fine-tuning/details',
              search: {
                taskId: record?.sourceId as string
              }
            })
          }}>{value}</span> : '-'
        },
      },
      {
        key: 'type',
        title: t('page.myModel.fields.modelType'),
        dataIndex: 'type',
        width: 140,
        render: (value) => {
          return (
            modelTypeDataMap[value as number]?.label ||
            modelTypeDataMap[String(value)]?.label ||
            value ||
            '-'
          )
        },
      },
      {
        key: 'trainingWay',
        title: t('page.myModel.fields.trainingWay'),
        dataIndex: 'trainingWay',
        width: 160,
        render: (_value, record) => {
          const trainingType = record?.trainingType || ''
          const trainTypeMap: Record<string, Record<string, any>> = {
            1: trainingMethodPostPretrainDataMap,
            2: trainingWaySftDataMap,
            3: trainingWayRlDataMap
          }
          // if (
          //   record?.trainingMethod !== undefined &&
          //   record?.trainingMethod !== null &&
          //   (record?.trainingMethod as unknown as string) !== ''
          // ) {
          //   return (
          //     trainingMethodSftDataMap[record.trainingMethod]?.label ||
          //     trainingMethodSftDataMap[String(record.trainingMethod)]?.label ||
          //     trainingMethodRlDataMap[record.trainingMethod]?.label ||
          //     trainingMethodRlDataMap[String(record.trainingMethod)]?.label ||
          //     trainingMethodPostPretrainDataMap[record.trainingMethod]?.label ||
          //     trainingMethodPostPretrainDataMap[String(record.trainingMethod)]
          //       ?.label ||
          //     record.trainingMethod
          //   )
          // }
          const colorMap: any = {
            2: {
              1: 'info'
            },
            3: {
              1: 'primary',
              2: 'success',
              3: 'warning'
            }

          }
          return <Tag type={colorMap[trainingType]?.[_value] || 'default'}>{trainTypeMap[trainingType].label || '-'}</Tag>
        },
      },
      {
        key: 'updateTime',
        title: t('page.myModel.fields.updateTime'),
        dataIndex: 'updateTime',
        width: 180,
      },
      {
        key: 'status',
        title: t('page.myModel.fields.status'),
        dataIndex: 'status',
        width: 180,
        render: (value) => {
          const statusValue = Number(value)
          return (
            <StatusCircle type={modelStatusTagMap[statusValue] || 'warning'}>
              {modelStatusDataMap[value as number]?.label ||
                modelStatusDataMap[String(value)]?.label ||
                '-'}
            </StatusCircle>
          )
        },
      },
      {
        key: 'op',
        title: t('common.operations'),
        dataIndex: 'op',
        width: 180,
        fixed: 'right',
        render: (_value, record) => {
          const statusValue = Number(record?.status)

          const renderList = [
            {
              label: t('common.view'),
              onClick: () => {
                navigate({
                  to: `/recommend/model-square/details`,
                  search: {
                    modelId: record?.id || '',
                  }
                })
              }
            },
            {
              label: t('page.myModel.actions.publish'),
              isShow: unpublishedStatusList.includes(statusValue),
              onClick: () => {
                handlePublish(record?.id as string, reload)
              },
            },
            {
              label: t('page.myModel.actions.cancelPublish'),
              isShow:
                publishedStatusList.includes(statusValue) ||
                publishingStatusList.includes(statusValue),
              onClick: () => {
                handleCancelPublish(record?.id as string, reload)
              },
            },
            {
              label: t('common.delete'),
              isShow: unpublishedStatusList.includes(statusValue),
              onClick: () => {
                handleDelete(record?.id as string, reload)
              },
            },
          ]

          return (
            <TableOpButtonGroup renderList={renderList}></TableOpButtonGroup>
          )
        },
      },
    ],
  })

  const handlePublish = async (id: string, reload: () => Promise<void>) => {
    confirm({
      title: t('common.tip'),
      desc: t('page.myModel.actions.publishConfirm'),
      async onOk() {
        const { error } = await modelPublishSubmitPost({ id })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          reload()
        }
      },
    })
  }

  const handleCancelPublish = async (
    id: string,
    reload: () => Promise<void>
  ) => {
    confirm({
      title: t('common.tip'),
      desc: t('page.myModel.actions.cancelPublishConfirm'),
      async onOk() {
        const { error } = await modelPublishCancelPost({ id })
        if (!error) {
          message({
            description: t('common.operateSuccess'),
            variant: 'success',
          })
          reload()
        }
      },
    })
  }

  const handleDelete = async (id: string, reload: () => Promise<void>) => {
    confirm({
      title: t('common.tip'),
      desc: t('page.myModel.actions.deleteConfirm'),
      async onOk() {
        const { error } = await modelDeletePost({ id, spaceId })
        if (!error) {
          message({
            description: t('common.deleteSuccess'),
            variant: 'success',
          })
          reload()
        }
      },
    })
  }

  const handleCreate = () => {
    navigate({
      to: '/space/model-fine-tuning/create',
    })
  }

  return (
    <TableLayout
      className='h-full p-0!'
      tableSearchRender={

        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex gap-2 items-center">
            <Button
              onClick={() => {
                handleCreate()
              }}
            >
              <Plus size={14}></Plus>
              {t('page.myModel.actions.createModel')}
            </Button>
          </div>
          <ModelListSearch
            spaceId={spaceId}
            initialName={initialName}
            modelStatusOptions={modelStatusOptions}
            onChange={setSearchParams as any}
            onSearch={search as any}
            onReset={reset}
          ></ModelListSearch>
        </div>

      }

    >
      <Table
        loading={loading}
        data={data}
        rowSelection={null}
        rowKey='id'
        pagination={pagination}
        columns={columns}
      ></Table>
    </TableLayout>
  )
}
