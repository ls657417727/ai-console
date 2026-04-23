import { useCallback, useMemo, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  modelEvaluationTaskDeletePost,
  modelEvaluationTaskPageGet,
} from '@/servers'
import { Button } from '@gce/ui'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { TableLayout } from '@/components/table/table-layout'
import EvaluationTable from './components/EvaluationTable'
import FilterBar from './components/FilterBar'
import TutorialBanner from './components/TutorialBanner'

const ModelEvaluationPage = () => {
  const { t } = useTranslation()
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  const navigate = useNavigate()
  const { confirm } = useConfirm()
  const { message } = useToast()
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])

  const { data, loading, pagination, reload, search, reset, setSearchParams } =
    useTable({
      pageSize: 10,
      apiParams: {
        spaceId,
        taskName: undefined,
        taskStatus: undefined,
        current: 1,
        size: 10,
      },
      apiFn: (params) => {
        return modelEvaluationTaskPageGet(params)
      },
    })

  const handleBatchDelete = useCallback(() => {
    if (!selectedTaskIds.length) {
      message({
        variant: 'error',
        description: t(
          'page.space.modelEvaluation.action.batchDeleteSelectRequired'
        ),
      })
      return
    }

    confirm({
      title: t('page.space.modelEvaluation.action.tip'),
      desc: t('page.space.modelEvaluation.action.confirmBatchDelete'),
      destructive: true,
      async onOk() {
        const { error } = await modelEvaluationTaskDeletePost({
          spaceId,
          taskIds: selectedTaskIds,
        })
        if (error) return

        message({
          variant: 'success',
          description:
            selectedTaskIds.length > 1
              ? t('common.batchDeleteSuccess')
              : t('page.space.modelEvaluation.action.deleteSuccess'),
        })
        setSelectedTaskIds([])
        await reload()
      },
    })
  }, [confirm, message, reload, selectedTaskIds, spaceId, t])

  const searchBar = useMemo(() => {
    return (
      <div className='flex items-center justify-between gap-3'>
        <div className='min-w-0 flex-1'>
          <FilterBar
            onChange={setSearchParams as any}
            onSearch={search as any}
            onReset={reset}
          />
        </div>
        <div className='flex shrink-0 items-center gap-2'>
          <Button
            variant='outline'
            onClick={handleBatchDelete}
            disabled={!selectedTaskIds.length}
          >
            {t('common.batchDelete')}
          </Button>
          <Button
            className='bg-[#165dff] font-normal text-white hover:bg-[#165dff]/90'
            onClick={() => navigate({ to: '/space/model-evaluation/create' })}
          >
            <Plus size={14} />
            {t('page.space.modelEvaluation.list.createTask')}
          </Button>
        </div>
      </div>
    )
  }, [
    handleBatchDelete,
    navigate,
    reset,
    search,
    selectedTaskIds.length,
    setSearchParams,
    t,
  ])

  if (!spaceId) {
    return <SelectSpacePlaceholder />
  }

  return (
    <div className='flex h-full w-full flex-col'>
      <TutorialBanner />
      <div className='flex-1'>
        <TableLayout
          className='h-full'
          loading={loading}
          tableSearchRender={searchBar}
        >
          <EvaluationTable
            spaceId={spaceId}
            data={data}
            selectedTaskIds={selectedTaskIds}
            onSelectionChange={setSelectedTaskIds}
            pagination={pagination}
            reload={reload}
          />
        </TableLayout>
      </div>
    </div>
  )
}

export default ModelEvaluationPage
