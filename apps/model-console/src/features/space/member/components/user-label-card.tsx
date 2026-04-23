import tagImg from '@/assets/imgs/tag.png'
import { Button, Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@gce/ui'
import { EllipsisVertical } from 'lucide-react'
import spaceMemberOrgShowUserPng from '@/assets/imgs/spaceMemberOrgShowUser.png'
import { useTranslation } from 'react-i18next'
import AuthButton from '@/components/common/auth-button'
interface TagProps<T> {
  target: T
  checkValues?: string[];
  /**查看成员 */
  onShowMemberClick?: (target: T) => void
  onRemoveClick?: (target: T) => void
  onEdit?: (target: T) => void
  /**移除 */
  /**选中事件 */
  onCheckedChange?: (target: T, checked: boolean) => void
}
const imageStyle = {
  backgroundImage: `url(${tagImg})`,
  backgroundSize: 'contain',
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center',
  width: '70px',
  height: '84px',
  border: 'none'
};

export default function UserLabelCard<T extends Record<string, any>>({ target, checkValues = [], onCheckedChange, onShowMemberClick, onEdit, onRemoveClick }: TagProps<T>) {

  const { t } = useTranslation()
  return (
    <div className='relative cursor-pointer w-full h-[280px] border transition-colors hover:shadow-2xs rounded-[6px]  flex flex-col overflow-hidden'>
      <div className='absolute left-4 top-[102px] flex gap-2 w-[calc(100%-1rem)] truncate'>
        {
          target.tagType &&
          <div className='py-[3px] px-2 rounded-[4px] bg-[linear-gradient(248deg,_#9091FF_14.46%,_#4F75FF_85.54%)] dark:bg-[linear-gradient(0deg,#222_0%,#222_25%,#333_100%)] text-background dark:text-white text-[12px]'>{target.tagType}</div>

        }
        {
          target.tagKind &&
          <div className='py-[3px] px-2 rounded-[4px] bg-[linear-gradient(248deg,_#9091FF_14.46%,_#4F75FF_85.54%)] dark:bg-[linear-gradient(0deg,#222_0%,#222_25%,#333_100%)] text-background dark:text-white text-[12px]'>{target.tagKind}</div>
        }
      </div>

      <div className='w-full h-[115px] bg-[linear-gradient(90deg,_#CDE0FF,_#EBF2FF,_#C3E7FF)] dark:bg-[linear-gradient(0deg,#222_0%,#222_25%,#333_100%)] box-border p-4 flex items-center justify-between'>
        <p className='flex-1 text-primary font-medium text-[18px]'>{target.name || '-'}</p>
        <div style={imageStyle} />
      </div>
      <div className='flex-1 w-full box-border p-4 flex flex-col justify-between'>
        <div className='flex justify-between'>
          <div>
            {target.description && <p className='mb-3 box-border pr-8 text-text-regular text-sm line-clamp-2'>{target.description}</p>}
            <div className='px-2 py-1 rounded-[6px] bg-layout text-text-primary text-sm inline-block'>{t('page.space.memberNum')}：{target.tagMemberNum ?? 0}</div>
          </div>
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox checked={checkValues.includes(target.id || target.dataId)} onCheckedChange={(val) => { onCheckedChange?.(target, val as boolean) }}></Checkbox>
          </div>
        </div>
        <div className='flex justify-between items-baseline'>
          {/* <span>{t('page.dataset.createUser')}：{target.createUser ?? '-'}</span> */}
          <span>{t('common.createTimeBy')}：{target.createTime ?? '-'}</span>

          <AuthButton code={['space:member:editLabel', 'space:member:removeLabel']}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon-sm">
                  <EllipsisVertical size={16}></EllipsisVertical>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuGroup>
                  <AuthButton code='space:member:editLabel'>
                    <DropdownMenuItem className=" cursor-pointer" onClick={() => { onEdit?.(target) }}>
                      {t('common.edit')}
                    </DropdownMenuItem>
                  </AuthButton>
                  <AuthButton code='space:member:removeLabel'>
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
              <img src={spaceMemberOrgShowUserPng}></img>
              <span className="font-[400]">{t('page.space.viewMember')}</span>
            </Button>
          </AuthButton>

        </div>
      </div>
    </div >
  )
}
