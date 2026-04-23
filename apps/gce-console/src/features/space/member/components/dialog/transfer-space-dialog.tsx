import { useToast } from "@/hooks/use-toast";

import { forwardRef, useContext, useMemo, useState, useImperativeHandle, } from "react";
import { useTranslation } from "react-i18next";
import { pageTypeContext, type pageTypeContextType } from "../context";
import DialogComp from "@/components/common/dialog";
import { spaceSpaceMemberPageUserPost, spaceSpaceTransferPost, spaceSpaceTransferUserPost, type SpaceMemberUser } from "@/servers";

import {
  Input,
  Label,
  RadioGroup,
  RadioGroupItem
} from '@gce/ui'
import SvgIcon from "@/components/common/svg-icon";
import { cn } from "@/lib/utils";
import EmptyComp from "@/components/common/empty-comp";
import Loading from "@/components/common/loading";

const TransferSpaceDialog = forwardRef(({ onChange }: any, ref) => {

  // pageType渲染的页面类型
  const { spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loading1, setLoading1] = useState(false);
  const [userList, setUserList] = useState<SpaceMemberUser[]>([])
  const [keyword, setKeyword] = useState('')
  const { message } = useToast();
  const getUserList = async () => {
    setLoading1(true)
    // const { error, data } = await spaceSpaceMemberPageUserPost({
    const { error, data } = await spaceSpaceTransferUserPost({
      spaceId: spaceId,
      keyword: keyword,
      current:1,
      size:20
    })
    setLoading1(false);
    if (!error) {
      setUserList(data?.content || [])
    }
  }
  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setSelectUserId('')
      setOpen(true);
      // form.reset({ ...initForm(), ...item })
      getUserList()
    }
  }));

  const handleSubmit = async () => {
    if (!selectUserId) {
      return message({
        type: 'warning',
        title: t('page.system.innerUser.selectUserByStudent')
      })
    }

    const params = {
      /** 空间id */
      spaceId: spaceId,
      /** 目标用户id */
      targetUserId: selectUserId
    }
    const finishSuccessful = () => {
      message({
        variant: 'success',
        description: t('common.saveSuccess')
      });
      setOpen(false);
      onChange?.();
    }
    setLoading(true)
    const { error } = await spaceSpaceTransferPost(params)
    if (!error) {
      finishSuccessful()
    }
    setLoading(false)
  };
  const handleSearch = () => {
    getUserList()
  }
  const [selectUserId, setSelectUserId] = useState('')
  const handleUser = (val: string) => {
    setSelectUserId(val)
  }
  return (
    <DialogComp loading={loading} className="max-h-[70vh] w-[600px]" title={t('page.space.transferSpace')} open={open} setOpen={setOpen} onSubmit={() => { handleSubmit() }}>
      <div>{t('page.space.spaceAllUserTransferTo')}：</div>
      <div className="flex relative mt-2">
        <Input value={keyword} onChange={(e) => setKeyword(e.target.value || '')} className="pr-6" placeholder={t('page.space.searchNameOrStudentIdorUsername')}></Input>
        <span className="cursor-pointer absolute right-[6px] top-1/2 translate-y-[-50%]" onClick={() => { handleSearch() }}>
          <SvgIcon className="text-text-regular" name="search" size={20}></SvgIcon>
        </span>
      </div>

      <div className="mt-6 flex flex-col gap-4 relative">
        <RadioGroup
          value={selectUserId}
          onValueChange={handleUser}
          name='selectUserId'
        >
          {userList.map((item) => {
            return <Label htmlFor={item.dataId} key={item.dataId} className={cn("flex overflow-hidden items-center justify-between cursor-pointer rounded-[6px] hover:bg-layout hover:border-primary transition-all p-4 border-[1px]", item.dataId === selectUserId && 'bg-layout')}>
              <div className="flex flex-1 n gap-2 overflow-hidden items-center">
                <SvgIcon name='user' size={32}></SvgIcon>
                <div className="flex-1 overflow-hidden">
                  <div className="truncate">{item.fullName || item.userName} <span className="text-xs text-text-regular ml-2">{item.sourceUserId}</span></div>
                  <div className=" truncate text-text-regular text-xs mt-1">{item.orgName}</div>
                </div>
              </div>
              <RadioGroupItem value={item.dataId} id={item.dataId} />

            </Label>
          })}

          {userList.length === 0 && <EmptyComp></EmptyComp>}
          <Loading loading={loading1}></Loading>
        </RadioGroup>

      </div>
    </DialogComp>
  );
});

export default TransferSpaceDialog;
