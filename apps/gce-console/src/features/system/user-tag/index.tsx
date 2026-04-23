import { TableLayout } from "@/components/table/table-layout";
import type { TFunction } from "i18next";
import { useTable } from "@/hooks/use-table";
import { userTagDelPost, userTagEnablePost, userTagPageGet, type UserTagPageVO } from "@/servers";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { Button, ScrollArea, Tabs, TabsList, TabsTrigger } from "@gce/ui";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import AutoPagination from "@/components/pagination/auto-pagination";
import TagCard from "./tag-card";
import { useState } from "react";
import { useConfirm } from "@/hooks/use-confirm";
import { toast } from "sonner";
import { useNavigate, useSearch } from '@tanstack/react-router'
import EmptyComp from "@/components/common/empty-comp";
import TagTypeList from "./tag-type-list";
import AuthButton from "@/components/common/auth-button";

const buildStatusOptions = (t: TFunction) => [
  { value: '1', label: t('userTag.status.enabled') },
  { value: '0', label: t('userTag.status.disabled') },
]

const buildUserTagTypeOptions = (t: TFunction) => [
  { value: '1', label: t('userTag.type.normal') },
  { value: '2', label: t('userTag.type.composite') },
]

export default function UserTag() {
  const { t } = useTranslation()
  const statusOptions = buildStatusOptions(t)
  const userTagType = buildUserTagTypeOptions(t)
  const { confirm } = useConfirm()

  const searchFromUrl = useSearch({ from: '/_authenticated/user-tag/' })

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // 选中处理
  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // 状态切换 (启用/禁用)
  const handleToggleStatus = async (item: UserTagPageVO) => {
    setLoading(true)
    const newStatus = item.status === 1 ? 0 : 1;
    await userTagEnablePost({ id: item.id!, status: newStatus });
    reload(); // 刷新列表
  };

  // 删除处理 (单选/多选)
  const handleDelete = async (ids: string[]) => {
    if (!ids.length) {
      toast.warning(t('userTag.selectTagWarning'))
      return
    }
    confirm({
      desc: t('userTag.deleteConfirm', { count: ids.length }),
      async onOk() {
        await userTagDelPost(ids);
        setSelectedIds([]); // 清空选中
        reload();
      }
    })
  };

  const navigate = useNavigate()
  // 跳转编辑新增页面
  const toEditPage = (actionType: 'view' | 'edit' | 'create', id?: string) => {
    navigate({
      to: '/user-tag/view',
      search: {
        type: searchParams?.type,
        actionType,
        id: actionType === 'create' ? undefined : id
      },
    })
  };

  const resetParams = () => ({
    name: undefined,
    status: '',
    createUser: undefined,
    type: searchFromUrl.type ? String(searchFromUrl.type) : userTagType[0].value,
    tagTypeId: undefined
  })

  const { pagination, data, loading, search, setLoading, reload, searchParams, setSearchParams, reset } = useTable({
    pageSize: 10,
    apiParams: resetParams(),
    apiFn: userTagPageGet,
  });

  const searchOptions: TableFormSearchConfig<any> = {
    searchFields: [
      {
        label: t('userTag.search.name'),
        key: 'name',
        type: 'input',
      },
      {
        label: t('userTag.search.status'),
        key: 'status',
        type: 'select',
        options: statusOptions
      },
      {
        label: t('userTag.search.creator'),
        key: 'createUser',
        type: 'input',
      },
    ],
  }

  const changeTabs = (value: string) => {
    navigate({
      from: '/user-tag',
      search: { ...searchFromUrl, type: value },
    })
    search({ type: value });
  }

  const handleTagTypeChange = (id?: string) => {
    search({ tagTypeId: id });
  };

  return (
    <TableLayout loading={loading} title={
      <div className="flex items-center justify-between">
        <Tabs value={searchParams?.type} onValueChange={changeTabs}>
          <TabsList>
            {userTagType.map((item) => (
              <TabsTrigger
                key={item.value}
                value={item.value}
              >
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
    }
      tableSearchRender={
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AuthButton code='user-tag:batchDelete'>
              <Button variant="outline" onClick={() => { handleDelete(selectedIds) }}>{t('common.batchDelete')}</Button>

            </AuthButton>
            <AuthButton code='user-tag:add'>
              <Button variant='default' onClick={() => toEditPage('create')}>
                <Plus size={14}></Plus>
                {t('common.create')}
              </Button>
            </AuthButton>
          </div>
          <SearchForm onChange={setSearchParams} options={searchOptions} onSearch={search} onReset={reset} />
        </div>
      }
    >
      <div className="flex-1 overflow-hidden flex flex-col gap-4">
        <TagTypeList value={searchParams?.tagTypeId} onChange={handleTagTypeChange} />
        <ScrollArea type='always' className="min-h-0 flex-1 box-border pl-1 pr-4">
          {
            data.length ?
              <div className="grid gap-[16px] grid-cols-[repeat(auto-fill,minmax(380px,1fr))] pb-8">
                {
                  data.map(item => (
                    <TagCard key={item.id} data={item}
                      isSelected={selectedIds.includes(item.id!)}
                      onSelect={() => handleToggleSelect(item.id!)}
                      onDelete={() => handleDelete([item.id!])}
                      onEdit={() => toEditPage('edit', item.id!)}
                      onView={() => toEditPage('view', item.id!)}
                      onStatusChange={() => handleToggleStatus(item)}
                    ></TagCard>
                  ))
                }
              </div>
              : <EmptyComp loading={loading} />
          }
        </ScrollArea>
      </div>
      <AutoPagination
        className="justify-end"
        page={pagination.current}
        showJumpInput={false}
        {...pagination}
      />
    </TableLayout >
  )
}
