import TableFormSearch, { type TableFormSearchConfig } from "@/components/table/table-form-search";
import { TableLayout } from "@/components/table/table-layout";
import { useTable } from "@/hooks/use-table";
import { spaceSpaceDeleteMembersPost, spaceSpaceMemberPageOtherGet, type SpaceMemberUser, type SpaceSpaceMemberPageOtherGetParams } from "@/servers";
import { Button, } from "@gce/ui";
import { Plus } from "lucide-react";
import { useContext, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { pageTypeContext } from "./context";
import TransferSpaceDialog from "./dialog/transfer-space-dialog";
import { useConfirm } from "@/hooks/use-confirm";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "@tanstack/react-router";
import AutoPagination from "@/components/pagination/auto-pagination";
import EmptyComp from "@/components/common/empty-comp";
import Loading from "@/components/common/loading";
import { OrgCard } from "./org-card";
import AuthButton from "@/components/common/auth-button";

export default function OrgList() {
  const { message } = useToast()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { spaceId } = useContext(pageTypeContext)
  const transferSpaceRef = useRef<any>(null)
  const { confirm } = useConfirm()
  const { pagination, searchParams, data: datalist, total, loading, setSearchParams, reset, setData, setPage, search, reload } = useTable({
    apiParams: {
      // user_name: undefined,
      space_id: Number(spaceId),
      name: undefined,
      type: 2,
      // system_role_ids: [],
      // space_role_ids: [],
      // org_ids: []
    },
    apiFn: (params: SpaceSpaceMemberPageOtherGetParams) => {
      return spaceSpaceMemberPageOtherGet(params)
    },
  });
  const searchOptions: TableFormSearchConfig<SpaceSpaceMemberPageOtherGetParams> = {
    searchFields: [
      { label: t('common.keyword'), key: 'name', type: 'input', placeholder: t('page.space.pleaseInputOrtName') },
    ]
  }
  const [rowChecks, setRowChecks] = useState<string[]>([])
  const rowSelectionChange = (e: SpaceMemberUser[]) => {
    setRowChecks(e.map((item) => item.dataId))
  }
  // 移除
  const handleRemove = async (ids: string[], flag = false) => {
    const text = flag ? t('page.space.confirmBatchRemoveOrg') : t('page.space.confirmRemoveOrt')
    confirm({
      title: t('common.tip'),
      desc: text,
      async onOk() {
        const { error, data } = await spaceSpaceDeleteMembersPost({
          spaceId: Number(spaceId),
          dataIds: ids.map((item) => String(item)),
          type: 2
        })
        if (!error) {
          message({
            type: 'success',
            title: t('common.removeSuccess')
          })
          reload()
        }
      },
    })
  }
  const handleBatchRemove = () => {
    if (!rowChecks.length) {
      return message({
        type: 'warning',
        title: t('page.space.pleaseSelectNeedRemoveOrg')
      })
    }
    handleRemove(rowChecks, true)
  }

  const handleChecked = (item: any, val: boolean) => {
    // console.log('item', item)
    // console.log('val', val)
    if (val) {
      setRowChecks([...rowChecks, item.dataId])
    } else {
      setRowChecks([...rowChecks].filter((key) => key !== item.dataId))
    }
  }
  const handleAdd = () => {
    navigate({
      to: '/space/member/add-member',
      search: {
        type: '2'
      }
    })
  }
  useEffect(() => {
    setRowChecks([])
  }, [datalist])
  return (
    <TableLayout
      className="h-full max-h-full p-0"
      tableOperateBtnsRender={<>

      </>}
      tableSearchRender={
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AuthButton code='space:member:transferSpace'>
              <Button variant='outline' onClick={() => { transferSpaceRef.current?.open() }}>{t('page.space.transferSpace')}</Button>
            </AuthButton>
            <AuthButton code='space:member:batchRemoveOrg'>
              <Button variant='outline' onClick={() => { handleBatchRemove() }}>{t('page.system.menu.batchDel')}</Button>
            </AuthButton>
            <AuthButton code='space:member:addMember'>
              <Button variant='default' onClick={() => { handleAdd() }}>
                <Plus size={14}></Plus>
                {t('page.space.addOrg')}
              </Button>
            </AuthButton>
          </div>
          <TableFormSearch options={searchOptions} onChange={setSearchParams as any} onReset={reset} onSearch={search as any}></TableFormSearch>
        </div>
      }
    >
      <div className="w-full h-full flex-1 flex flex-col gap-4 overflow-auto relative">
        <div className="grid grid-cols-1 h-fit sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
          {
            datalist.map((item, i) => (
              <OrgCard
                checkValues={rowChecks}
                key={i}
                target={item}
                onShowMemberClick={() => navigate({
                  to: '/space/member/show-member',
                  search: {
                    type: '2',
                    dataId: item.dataId,
                    pageTitle: item.name || ''
                  }
                })}
                onEdit={() => {
                  navigate({
                    to: '/space/member/edit-member',
                    search: {
                      type: '2',
                      orgId: item.dataId
                    }
                  })
                }}
                onRemoveClick={(target) => {
                  handleRemove([target.dataId])
                }}
                onCheckedChange={(target, val) => {
                  handleChecked(target, val)
                }}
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
        onChange={(p, size) => {
          pagination.onChange(p, size);
          setRowChecks([]);
        }}
      />
      <TransferSpaceDialog ref={transferSpaceRef}></TransferSpaceDialog>
    </TableLayout>
  )
}



