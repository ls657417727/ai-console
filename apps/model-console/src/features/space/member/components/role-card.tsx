import SvgIcon from "@/components/common/svg-icon";
import { Button, Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@gce/ui";
import { useTranslation } from "react-i18next"
import spaceMemberOrgShowUserPng from '@/assets/imgs/spaceMemberOrgShowUser.png'
import SpaceMemberSpaceRolePng from '@/assets/imgs/SpaceMemberSpaceRole.png'
import { EllipsisVertical } from "lucide-react";
import AuthButton from "@/components/common/auth-button";
interface Props<T> {
  target: T;
  checkValues?: string[];
  /**查看成员 */
  onShowMemberClick?: (target: T) => void
  onRemoveClick?: (target: T) => void
  /**移除 */
  onEdit?: (target: T) => void
  /**选中事件 */
  onCheckedChange?: (target: T, checked: boolean) => void

}

export const SystemRoleCard = <T extends Record<string, any>>({ target, checkValues = [], onEdit, onShowMemberClick, onRemoveClick, onCheckedChange }: Props<T>) => {
  const { t } = useTranslation()
  return <div className="flex flex-col gap-4 p-4 rounded-[6px] bg-layout">
    <div className="flex gap-2">
      {/* <SvgIcon name="org" size={48}></SvgIcon> */}
      <div className="flex-1 flex items-center gap-4">
        <img src={SpaceMemberSpaceRolePng} width={'48px'} height={'48px'}></img>
        <div className="flex-1  overflow-hidden">
          <div className="text-base font-[500] truncate" title="">{target.name || '-'}</div>
        </div>
      </div>
      <Checkbox checked={checkValues.includes(target.id || target.dataId)} onCheckedChange={(val) => { onCheckedChange?.(target, val as boolean) }}></Checkbox>
    </div>
    <div className="text-text-regular flex justify-between">
      <span className="mt-2">
        {t('common.createTimeBy')} {target.createTime || '-'}
      </span>
      {/* 外面套一层，如果没有权限，则都不渲染 */}
      <AuthButton code={['space:member:editSysRole', 'space:member:removeSysRole']}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon-sm">
              <EllipsisVertical size={16}></EllipsisVertical>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuGroup>
              <AuthButton code='space:member:editSysRole'>
                <DropdownMenuItem className=" cursor-pointer" onClick={() => { onEdit?.(target) }}>
                  {t('common.edit')}
                </DropdownMenuItem>
              </AuthButton>
              <AuthButton code='space:member:removeSysRole'>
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
