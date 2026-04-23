import { type UserTagPageVO } from '@/servers'
import { useTranslation } from 'react-i18next'
import tagImg from '@/assets/imgs/tag.png'
import { Button, Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from '@gce/ui'
import { EllipsisVertical } from 'lucide-react'
import AuthButton from '@/components/common/auth-button'

interface TagProps {
  data: UserTagPageVO
  isSelected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onView: () => void;
  onDelete: () => void;
  onStatusChange: () => void;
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

export default function TagCard({ data, isSelected, onSelect, onEdit, onView, onDelete, onStatusChange }: TagProps) {
  const { t } = useTranslation()
  return (
    <div onClick={onSelect} className='relative cursor-pointer w-full h-[280px] rounded-[6px] transition-shadow shadow-sm hover:shadow-md flex flex-col overflow-hidden'>
      {/* <div className="absolute right-[10px] top-[10px]">
        <StatusCircle type={data.status === 1 ? 'success' : 'default'}></StatusCircle>
      </div> */}
      <div className="absolute left-0 top-[102px] flex items-center w-full box-border px-4 gap-2">
        <div className='py-[3px] px-2 rounded-[4px] bg-[linear-gradient(248deg,_#9091FF_14.46%,_#4F75FF_85.54%)] dark:bg-[linear-gradient(248deg,_#2B3556_14.46%,_#214A70_85.54%)] text-background text-[12px] flex items-center'>
          <span>{data.type === 1 ? t('userTag.type.normal') : t('userTag.type.composite')}</span>
          {
            data.userTagTypeName &&
            <>
              <div className='h-[10px] w-[1px] bg-background mx-1'></div>
              <span>{data.userTagTypeName}</span>
            </>
          }
        </div>
        {data.status !== 1 && <div className='py-[3px] px-2 rounded-[4px] bg-gray-400 text-background text-[12px]'>{t('userTag.status.disabled')}</div>
        }
      </div>
      <div className='w-full h-[115px] bg-[linear-gradient(90deg,_#CDE0FF,_#EBF2FF,_#C3E7FF)] dark:bg-[linear-gradient(90deg,_#141925_0%,_#1B2436_48%,_#162034_100%)] box-border p-4 flex items-center justify-between'>
        <p className='flex-1 text-primary font-medium text-[18px]'>{data.name}</p>
        <div style={imageStyle} />
      </div>
      <div className='flex-1 w-full box-border p-4 flex flex-col justify-between'>
        <div className='flex justify-between'>
          <div>
            {data.description && <p className='mb-3 box-border pr-8 text-text-regular text-sm line-clamp-2'>{data.description}</p>}
            <div className='px-2 py-1 rounded-[6px] bg-layout text-text-primary text-sm inline-block'>
              {t('userTag.memberCount', { count: data.memberCount ?? 0 })}
            </div>
          </div>
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox checked={isSelected} onCheckedChange={onSelect} />
          </div>
        </div>
        <div className='flex justify-between items-baseline'>
          <span>{t('userTag.creator', { name: data.createUser ?? '-' })}</span>
          <span>{t('userTag.createdAt', { time: data.createTime ?? '-' })}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon-sm">
                <EllipsisVertical size={16}></EllipsisVertical>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuGroup>
                <AuthButton code='user-tag:disableOrEnable'>
                  <DropdownMenuItem onClick={onStatusChange}>
                    {data.status === 1 ? t('userTag.actions.disable') : t('userTag.actions.enable')}
                  </DropdownMenuItem>
                </AuthButton>
                <AuthButton code='user-tag:view'>
                  <DropdownMenuItem onClick={onEdit}>
                    {t('userTag.actions.edit')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onView}>
                    {t('userTag.actions.view')}
                  </DropdownMenuItem>
                </AuthButton>

                <AuthButton code='user-tag:delete'>
                  <DropdownMenuItem className="text-error" onClick={onDelete}>
                    {t('userTag.actions.delete')}
                  </DropdownMenuItem>
                </AuthButton>

              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div >
  )
}
