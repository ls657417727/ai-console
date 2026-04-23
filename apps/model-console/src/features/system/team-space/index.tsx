import { useTranslation } from 'react-i18next'
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { useTable } from "@/hooks/use-table";
import { useState } from 'react';

import EmptyComp from '@/components/common/empty-comp';
import AutoPagination from "@/components/pagination/auto-pagination";
import { Plus } from 'lucide-react';
import { CreateTeamSpace } from './team-space-operate-dialog';
import { spaceGetGroupSpacesAdminGet } from '@/servers';
import { TableLayout } from '@/components/table/table-layout';
import { Button } from '@gce/ui';
import { TeamSpaceCard } from '@/features/op-manage-center/components/team-space-card';
import Loading from '@/components/common/loading';
import { useAuth } from '@/context/auth-provider';
import { useQueryClient } from '@tanstack/react-query';
import AuthButton from '@/components/common/auth-button';
import { refreshUserSpaceCache } from '@/lib/space-cache';

export default function TeamManage() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false); // 转ership弹窗
  const queryClient = useQueryClient()

  const { changeActiveSpace, canCreateTeamSpace } = useAuth()

  const syncUserSpaces = async () => {
    await refreshUserSpaceCache(queryClient)
  }
  const userOptions: TableFormSearchConfig<any> = {
    searchFields: [{
      label: t('page.space.spaceName'),
      key: 'name',
      type: 'input',
    }],
  }
  const { pagination, setSearchParams, data: datalist = [], total, loading, search, reload, reset } = useTable({
    pageSize: 10,
    apiParams: {
      name: undefined
    },
    apiFn: spaceGetGroupSpacesAdminGet,

  });

  const handleOpenDialog = () => {
    setOpen(true);
  }
  return <TableLayout title={t('page.space.spaceTeamManage')} description=''
    tableSearchRender={
      <div className="flex items-center justify-between flex-wrap gap-4">
        {/* canCreateTeamSpace && */ <div className="flex gap-2 items-center">
          <AuthButton code='system:teamSpace:add'>
            <Button variant='default' onClick={() => { handleOpenDialog() }}>
              <Plus size={14} ></Plus>
              {t('common.create')}
            </Button>

          </AuthButton>
        </div>}
        <SearchForm options={userOptions} onChange={setSearchParams} onSearch={search} onReset={reset} />
      </div>

    }
  >
    <div className="w-full h-full flex-1 flex flex-col gap-4 overflow-auto relative">
      <div className="grid gap-[16px] grid-cols-[repeat(auto-fill,minmax(380px,1fr))]">
        {
          datalist.map((item, i) => (
            <TeamSpaceCard
              showButtonText={t('page.space.enterSpace')}
              key={i}
              target={item}
              onButtonClick={() => item.id && changeActiveSpace(item.id, true)}
            />
          ))
        }
      </div>
      {
        datalist.length === 0 && <EmptyComp />
      }
      <Loading loading={loading}></Loading>
    </div>
    <AutoPagination
      className="justify-end mt-4"
      page={pagination.current}
      showJumpInput={false}
      {...pagination}
    />
    {canCreateTeamSpace ? (
      <CreateTeamSpace
        open={open} setOpen={setOpen}
        onSubmit={() => {
          reload()
          syncUserSpaces()
        }}
      />
    ) : null}
  </TableLayout>
}
