import {
  modelDeletePost,
  modelPageUploadGet,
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
import type { UploadModelSearchParams } from './types'
import { useNavigate } from '@tanstack/react-router'
import StatusCircle from '@gce/ui/custom/status-circle'

type Props = {
  spaceId: string
  initialName?: string
}

export default function UploadModelList({ spaceId, initialName }: Props) {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const { data: modelStatusOptions, dataMap: modelStatusDataMap } =
    useDict('model_status')
  const { dataMap: modelTypeDataMap } = useDict('model_type')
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
    } as UploadModelSearchParams,
    apiFn: (params: UploadModelSearchParams) => {
      return modelPageUploadGet(params as any)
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
        key: 'type',
        title: t('page.myModel.fields.modelType'),
        dataIndex: 'type',
        width: 160,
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
                  to: `/space/my-model/details`,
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
  const navigate = useNavigate()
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
  const handleUploadTrusteeship = async () => {
    navigate({
      to: '/space/my-model/upload-trusteeship'
    })
  }
  return (
    <TableLayout
      className='h-full p-0!'
      tableSearchRender={
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex gap-2 items-center">
            <Button onClick={() => { handleUploadTrusteeship() }}>
              <Plus size={14}></Plus>
              {t('page.myModel.actions.upload')}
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
