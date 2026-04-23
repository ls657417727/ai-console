import TableFormSearch, { type TableFormSearchConfig } from "@/components/table/table-form-search";
import { TableLayout } from "@/components/table/table-layout";
import { useTable } from "@/hooks/use-table";
import { spaceMemberDeleteMembersPost, spaceMemberMemberPageOtherGet, type SpaceMemberMemberPageOtherGetParams } from "@/servers";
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
import UserLabelCard from "./user-label-card";
import AuthButton from "@/components/common/auth-button";

export default function UserLabelList() {
  const { message } = useToast()
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { spaceId } = useContext(pageTypeContext)
  const transferSpaceRef = useRef<any>(null)
  const { confirm } = useConfirm()
  const { pagination, searchParams, data: datalist, total, loading, setSearchParams, reset, setData, setPage, search, reload } = useTable({
    apiParams: {
      // user_name: undefined,
      spaceId: String(spaceId),
      name: undefined,
      type: '3'
    },
    apiFn: (params: SpaceMemberMemberPageOtherGetParams) => {
      return spaceMemberMemberPageOtherGet(params)
    },
  });
  const searchOptions: TableFormSearchConfig<SpaceMemberMemberPageOtherGetParams> = {
    searchFields: [
      { label: t('common.keyword'), key: 'name', type: 'input', placeholder: t('page.space.pleaseInputLabelName') },
    ]
  }
  const [rowChecks, setRowChecks] = useState<string[]>([])
  const rowSelectionChange = (e: any[]) => {
    setRowChecks(e.map((item) => item.dataId))
  }
  // 移除
  const handleRemove = async (ids: string[], flag = false) => {
    const text = flag ? t('page.space.confirmBatchRemoveLabel') : t('page.space.confirmRemoveLabel')
    confirm({
      title: t('common.tip'),
      desc: text,
      async onOk() {
        const { error, data } = await spaceMemberDeleteMembersPost({
          spaceId: spaceId,
          dataIds: ids.map((item) => String(item)),
          type: 3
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
        title: t('page.space.pleaseSelectNeedRemoveLabel')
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
        type: '3'
      }
    })
  }
  useEffect(() => {
    setRowChecks([])
  }, [datalist])
  return (
    <TableLayout
      className="h-full max-h-full"
      // tableOperateBtnsRender={ }
      tableSearchRender={
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex gap-2 items-center">
            <>
              <AuthButton code='space:member:transferSpace'>
                <Button variant='outline' onClick={() => { transferSpaceRef.current?.open() }}>{t('page.space.transferSpace')}</Button>
              </AuthButton>
              <AuthButton code='space:member:batchRemoveLabel'>
                <Button variant='outline' onClick={() => { handleBatchRemove() }}>{t('page.system.menu.batchDel')}</Button>
              </AuthButton>
              <AuthButton code='space:member:addMember'>
                <Button variant='default' onClick={() => { handleAdd() }}>
                  <Plus size={14}></Plus>
                  {t('page.space.addTag')}
                </Button>
              </AuthButton>
            </>
          </div>
          <TableFormSearch options={searchOptions} onChange={setSearchParams as any} onReset={reset} onSearch={search as any}></TableFormSearch>

        </div>


      }
    >
      <div className="w-full h-full flex-1 flex flex-col gap-4 overflow-auto relative">
        <div className="grid grid-cols-1 h-fit sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
          {
            datalist.map((item, i) => (
              <UserLabelCard
                checkValues={rowChecks}
                key={i}
                target={item}
                onShowMemberClick={() => navigate({
                  to: '/space/member/show-member',
                  search: {
                    type: '3',
                    dataId: item.dataId as string,
                    pageTitle: item.name || ''
                  }
                })}
                onEdit={() => {
                  navigate({
                    to: '/space/member/edit-member',
                    search: {
                      type: '3',
                      labelId: item.dataId
                    }
                  })
                }}
                onRemoveClick={(target) => {
                  handleRemove([target.dataId] as string[])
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



