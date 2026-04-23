import { useEffect, useState } from 'react'
import { Button, Dialog, DialogContent, Tabs, TabsList, TabsTrigger } from '@gce/ui'
import { X } from 'lucide-react'
import OrgTreeDrillingTree from '@/features/space/member/components/drilling-tree/org-drilling-tree'
import OrgUserTreeDrillingTree from '@/features/space/member/components/drilling-tree/org-user-drilling-tree'
import UserLabelDrillingTree from '@/features/space/member/components/drilling-tree/user-label-drilling-tree'
import {
  MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS,
  MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ITEMS,
} from '../../enums'
import type {
  MathLogDetailSubscriptionSelection,
  ModifySubscriptionDialogProps,
} from '../../type'

/**
 * 修改订阅弹窗，用于维护可订阅范围。
 */
export function ModifySubscriptionDialog({
  open,
  selection,
  setOpen,
  onConfirm,
}: ModifySubscriptionDialogProps) {
  const [activeTab, setActiveTab] = useState<MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS>(
    MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS.USER
  )
  const [draftSelection, setDraftSelection] = useState<MathLogDetailSubscriptionSelection>(
    selection
  )

  useEffect(() => {
    if (!open) {
      return
    }
    setDraftSelection({
      orgUserIds: [...selection.orgUserIds],
      orgIds: [...selection.orgIds],
      labelIds: [...selection.labelIds],
    })
    setActiveTab(MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS.USER)
  }, [open, selection])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        close={false}
        className='w-[800px] max-w-[800px] overflow-hidden rounded-[12px] border-none p-0'
      >
        <div className='flex items-center justify-between bg-[linear-gradient(180deg,#EBF0FF_0%,#FFFFFF_100%)] px-6 py-6'>
          <h3 className='text-[20px] leading-none font-medium text-[#22262B]'>修改订阅</h3>
          <Button
            variant='ghost'
            className='h-6 w-6 p-0 text-[#999999] hover:bg-transparent hover:text-[#5F6873]'
            onClick={() => {
              setOpen(false)
            }}
          >
            <X className='h-4 w-4' />
          </Button>
        </div>

        <div className='border-t border-[#E1E3EF] bg-white px-6 py-6'>
          <div className='flex items-center gap-2'>
            <span className='h-4 w-[3px] rounded-[4px] bg-[#165DFF]' />
            <span className='text-[16px] leading-none font-medium text-[#22262B]'>
              选择订阅范围
            </span>
          </div>

          <div className='mt-6 flex flex-col gap-4 overflow-hidden'>
            <Tabs
              value={activeTab}
              onValueChange={(value) => {
                setActiveTab(value as MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS)
              }}
            >
              <TabsList className='h-auto rounded-[4px] bg-[#165DFF] p-[6px]'>
                {MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ITEMS.map((item) => (
                  <TabsTrigger
                    key={item.value}
                    value={item.value}
                    className='rounded-[4px] px-4 py-1 text-[16px] leading-none text-white data-[state=active]:bg-white data-[state=active]:font-medium data-[state=active]:text-[#165DFF]'
                  >
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className='min-h-[458px] overflow-hidden rounded-[6px] border border-[#E1E3EF] bg-white p-4'>
              {activeTab === MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS.USER ? (
                <OrgUserTreeDrillingTree
                  height={360}
                  selectedData={draftSelection.orgUserIds}
                  onChange={(nextSelectedKeys: string[]) => {
                    setDraftSelection((previousState) => ({
                      ...previousState,
                      orgUserIds: nextSelectedKeys || [],
                    }))
                  }}
                />
              ) : null}

              {activeTab === MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS.ORG ? (
                <OrgTreeDrillingTree
                  height={360}
                  selectedData={draftSelection.orgIds}
                  onChange={(nextSelectedKeys: string[]) => {
                    setDraftSelection((previousState) => ({
                      ...previousState,
                      orgIds: nextSelectedKeys || [],
                    }))
                  }}
                />
              ) : null}

              {activeTab === MATH_LOG_DETAIL_SUBSCRIPTION_RANGE_TAB_ENUMS.USER_TAG ? (
                <UserLabelDrillingTree
                  height={360}
                  selectedData={draftSelection.labelIds}
                  onChange={(nextSelectedKeys: string[]) => {
                    setDraftSelection((previousState) => ({
                      ...previousState,
                      labelIds: nextSelectedKeys || [],
                    }))
                  }}
                />
              ) : null}
            </div>
          </div>
        </div>

        <div className='border-t border-[#E1E3EF] bg-white px-6 py-4'>
          <div className='flex items-center justify-end gap-2'>
            <Button
              variant='outline'
              className='h-8 rounded-[4px] border-[#E1E3EF] px-4 text-[14px] leading-none text-[#22262B] hover:bg-white'
              onClick={() => {
                setOpen(false)
              }}
            >
              取消
            </Button>
            <Button
              type='button'
              className='h-8 rounded-[4px] bg-[#165DFF] px-4 text-[14px] leading-none text-white hover:bg-[#0E42D2]'
              onClick={() => {
                onConfirm({
                  orgUserIds: [...draftSelection.orgUserIds],
                  orgIds: [...draftSelection.orgIds],
                  labelIds: [...draftSelection.labelIds],
                })
                setOpen(false)
              }}
            >
              确定
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
