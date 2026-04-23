import SvgIcon from "@/components/common/svg-icon";
import { Button, Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@gce/ui";
import { useTranslation } from "react-i18next"
import spaceMemberOrgShowUserPng from '@/assets/imgs/spaceMemberOrgShowUser.png'
import { EllipsisVertical } from "lucide-react";
import AuthButton from "@/components/common/auth-button";
interface Props<T> {
  target: T;
  checkValues?: string[];
  /**查看成员 */
  onShowMemberClick?: (target: T) => void
  onRemoveClick?: (target: T) => void
  onEdit?: (target: T) => void
  /**移除 */
  /**选中事件 */
  onCheckedChange?: (target: T, checked: boolean) => void

}

export const OrgCard = <T extends Record<string, any>>({ target, checkValues = [], onShowMemberClick, onRemoveClick, onEdit, onCheckedChange }: Props<T>) => {
  const { t } = useTranslation()
  return <div className="flex flex-col gap-4 p-4 rounded-[6px] bg-[linear-gradient(0deg,#F2F8FF_0%,#FEFFFF_25%,#DAEAFF_100%)] dark:bg-[linear-gradient(0deg,#222_0%,#222_25%,#333_100%)]">
    <div className="flex  gap-2">

      <div className="flex-1 flex items-center gap-4">
        <SvgIcon className="text-primary" name="org" size={48}></SvgIcon>
        <div className="flex-1 overflow-hidden">
          <div className="text-base font-[500] truncate" title="">{target.orgName || target.name || '-'}</div>
          <div className="text-text-regular truncate">{t('page.orgTree.orgManagor')}：
            <span className="font-[500] text-text-primary" title="">{target.orgHeadName || '-'}</span>
          </div>
        </div>
      </div>
      <Checkbox checked={checkValues.includes(target.id || target.dataId)} onCheckedChange={(val) => { onCheckedChange?.(target, val as boolean) }}></Checkbox>
    </div>
    <div className="text-text-regular flex justify-between">
      <span className="mt-2">
        {t('page.space.addBy')} {target.createdTime || target?.updatedTime || '-'}
      </span>
      <AuthButton code={['space:member:editOrg', 'space:member:removeOrg']}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon-sm">
              <EllipsisVertical size={16}></EllipsisVertical>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuGroup>
              <AuthButton code='space:member:editOrg'>
                <DropdownMenuItem className=" cursor-pointer" onClick={() => { onEdit?.(target) }}>
                  {t('common.edit')}
                </DropdownMenuItem>
              </AuthButton>
              <AuthButton code='space:member:removeOrg'>
                <DropdownMenuItem className="text-error cursor-pointer" onClick={() => { onRemoveClick?.(target) }}>
                  {t('common.remove')}
                </DropdownMenuItem>
              </AuthButton>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </AuthButton>

    </div>
    <div>
      <AuthButton code='space:member:showMember'>
        <Button variant={'outline'} className="w-full h-8 rounded-[24px]" onClick={() => { onShowMemberClick?.(target) }}>
          {/* <SvgIcon name="user1" size={20}></SvgIcon> */}
          <img src={spaceMemberOrgShowUserPng}></img>
          <span className="font-[400]">{t('page.space.viewMember')}</span>
        </Button>
      </AuthButton>

    </div>
  </div>
}
