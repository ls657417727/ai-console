import { useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Plus } from 'lucide-react'
import { Button } from '@gce/ui'
import { useNavigate } from '@tanstack/react-router'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { useTable } from '@/hooks/use-table'
import { useConfirm } from '@/hooks/use-confirm'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/auth-provider'
import AutoPagination from '@/components/pagination/auto-pagination'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import Loading from '@/components/common/loading'
import EmptyComp from '@/components/common/empty-comp'
import TagTab from '@/components/common/tag-tab'
import { copyText } from '@/lib/utils'
import PromptCard from './prompt-card'
import PromptCopyDialog from './prompt-copy-dialog'
import {
  promptTemplateDeletePost,
  promptTemplateDetailGet,
  promptTemplatePageGet,
  type PromptTemplateDetailVO,
  type PromptTemplatePageVO,
} from '@/servers'

type PromptSearchParams = {
  current?: number
  size?: number
  name?: string
  type?: number
}

export default function Prompt() {
  const navigate = useNavigate()
  const { t } = useTranslation('space')
  const { toast } = useToast()
  const { confirm } = useConfirm()
  const { activeSpace } = useAuth()
  const copyDialogRef = useRef<{ open: (payload: { id: number; name?: string }) => void } | null>(null)

  if (!activeSpace) return <SelectSpacePlaceholder />

  const defaultParams: PromptSearchParams = {
    current: 1,
    size: 9,
    name: undefined,
  }

  const {
    pagination,
    data: promptList,
    loading,
    search,
    searchParams,
    setSearchParams,
    reset,
    reload,
  } = useTable({
    pageSize: 9,
    apiParams: defaultParams as any,
    apiFn: promptTemplatePageGet,
    unInitData: !activeSpace?.id,
  })

  const searchOptions: TableFormSearchConfig<PromptSearchParams> = useMemo(
    () => ({
      searchFields: [{ label: t('prompt.search.name'), key: 'name', type: 'input' }],
    }),
    []
  )

  const typeOptions = useMemo(
    () => [
      { value: 1, label: t('prompt.type.text') },
      { value: 2, label: t('prompt.type.image') },
    ],
    [t]
  )

  const handleEdit = (item: PromptTemplatePageVO) => {
    if (!item?.id) {
      toast.error(t('prompt.missingTemplateId'))
      return
    }
    navigate({
      to: '/space/resource/prompt',
      search: { actionType: 'edit', id: String(item.id) },
    })
  }

  const handleDelete = (item: PromptTemplatePageVO) => {
    if (!item?.id) {
      toast.error(t('prompt.missingTemplateId'))
      return
    }
    confirm({
      desc: t('prompt.deleteConfirm', { name: item.name ? `「${item.name}」` : '' }),
      destructive: true,
      onOk: async () => {
        const { error } = await promptTemplateDeletePost({ ids: [item.id] })
        if (!error) {
          toast.success(t('deleteSuccess'))
          reload()
        }
      },
    })
  }

  const handleCopyPrompt = async (item: PromptTemplatePageVO) => {
    if (!item?.id) {
      toast.error(t('prompt.missingTemplateId'))
      return
    }
    const { data, error } = await promptTemplateDetailGet({ id: item.id })
    if (error) return
    const detail = data as PromptTemplateDetailVO | undefined
    const content = detail?.content?.trim()
    if (!content) {
      toast.error(t('prompt.emptyContent'))
      return
    }
    const ok = await copyText(content)
    if (ok) {
      toast.success(t('prompt.copySuccess'))
    } else {
      toast.error(t('prompt.copyFailed'))
    }
  }

  const handleCopyTemplate = (item: PromptTemplatePageVO) => {
    if (!item?.id) {
      toast.error(t('prompt.missingTemplateId'))
      return
    }
    copyDialogRef.current?.open({ id: item.id, name: item.name })
  }

  return (
    <div className="flex flex-col relative">
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex items-center justify-between">
          <Button onClick={() => navigate({ to: '/space/resource/prompt', search: { actionType: 'create' } })}>
            <Plus size={14} className="mr-1" />
            {t('prompt.create')}
          </Button>
          <SearchForm
            options={searchOptions}
            onChange={(values) => setSearchParams((prev) => ({ ...(prev || {}), ...values } as PromptSearchParams))}
            onSearch={(values) => search(values as PromptSearchParams)}
            onReset={reset}
          />
        </div>
        <TagTab
          options={typeOptions}
          value={searchParams?.type}
          allLabel={t('common.all')}
          onChange={(val) => {
            search({ type: val as number | undefined } as PromptSearchParams)
          }}
        />
      </div>

      <div className="flex-1 overflow-hidden flex flex-col gap-4 py-4 px-1 relative">
        <Loading loading={loading} />
        {promptList.length ? (
          <div className="grid gap-[16px] grid-cols-[repeat(auto-fill,minmax(320px,1fr))]">
            {promptList.map((item) => (
              <PromptCard
                key={item.id}
                data={item}
                onEdit={() => handleEdit(item)}
                onCopyPrompt={() => handleCopyPrompt(item)}
                onCopyTemplate={() => handleCopyTemplate(item)}
                onDelete={() => handleDelete(item)}
              />
            ))}
          </div>
        ) : (
          <div className="h-full w-full flex items-center justify-center">
            <EmptyComp loading={loading} />
          </div>
        )}
      </div>

      <AutoPagination
        className="justify-end"
        showJumpInput={false}
        page={pagination.current}
        pageSize={pagination.pageSize}
        total={pagination.total}
        onChange={pagination.onChange}
      />

      <PromptCopyDialog ref={copyDialogRef} onSuccess={reload} />
    </div>
  )
}
