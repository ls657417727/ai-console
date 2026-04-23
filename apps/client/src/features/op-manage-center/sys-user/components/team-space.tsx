import { useToast } from "@/hooks/use-toast";
import { forwardRef, useImperativeHandle, useState, useContext } from "react";
import { useTranslation } from "react-i18next";
import { pageTypeContext, type pageTypeContextType } from "./context";
import EmptyComp from "@/components/common/empty-comp";
import DialogComp from "@/components/common/dialog";
import { TeamSpaceCard } from "../../components/team-space-card";
import { spaceSpaceGetJoinSpacesInfoGet } from "@/servers";
const DEFAULT_FORM = {
  id: '',
  username: '',
  name: ''
}
// @ts-ignore
const TeamSpace = forwardRef(({ onChange }: any, ref) => {
  const [list, setList] = useState<any[]>([])
  // pageType渲染的页面类型
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...DEFAULT_FORM })
  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setOpen(true);
      if (item) {
        setForm(item)
      }
      getTeamList(item.id)
    }
  }));
  const getTeamList = async (userId = form.id) => {
    const { error, data } = await spaceSpaceGetJoinSpacesInfoGet({ sys_id: userId })
    if (!error) {
      setList(data || [])
    }
  }

  return <DialogComp className="" title={`【${(form.name ? form.name + ' / ' : '')} ${form.username || ''}】` + t('page.system.innerUser.hasJoinSpace')} /* title={t('page.system.innerUser.teamOq')} */ open={open} setOpen={setOpen} footer={false}>

    <div className="flex flex-wrap gap-4 justify-start">
      {list.map((item, index) => {
        return <div className="w-[255px]" key={index}>
          <TeamSpaceCard target={item} showButton={false}></TeamSpaceCard>
        </div>
      })}
    </div>
    {list.length === 0 && <div className="h-[205px] relative">
      <EmptyComp></EmptyComp>
    </div>}
  </DialogComp>
});

export default TeamSpace;
