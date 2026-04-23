import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { EllipsisVertical, FileText } from 'lucide-react'
import dayjs from 'dayjs'
import type { PromptTemplatePageVO } from '@/servers'
import PromptIcon from '@/assets/imgs/prompt-icon.png'
import userImg from '@/assets/imgs/user.png'

type PromptCardProps = {
  data: PromptTemplatePageVO
  onEdit?: () => void
  onCopyPrompt?: () => void
  onCopyTemplate?: () => void
  onDelete?: () => void
}

const TYPE_LABELS: Record<number, string> = {
  1: 'prompt.type.text',
  2: 'prompt.type.image',
}

export default function PromptCard({
  data,
  onEdit,
  onCopyPrompt,
  onCopyTemplate,
  onDelete,
}: PromptCardProps) {
  const { t } = useTranslation('space')
  const typeLabel = t(TYPE_LABELS[data.type] || 'prompt.type.unknown')
  const typeBadgeClassName =
    data.type === 2
      ? 'border-[#C6D5FC] bg-[#E0E9FF] text-[#4660FF]'
      : 'border-[#BDE0EE] bg-[#DFEFF7] text-[#068DBF]'

  return (
    <div className="group w-full h-[164px] bg-gradient-to-br from-primary/10 via-background to-card shadow-sm border border-border rounded-[8px] box-border p-[16px] relative overflow-hidden">
      <div
        className={`h-[20px] px-[10px] flex items-center justify-center border rounded-tr-[6px] rounded-bl-[6px] absolute right-0 top-0 text-[12px] font-bold ${typeBadgeClassName}`}
      >
        {typeLabel}
      </div>
      <div className="h-full w-full flex flex-col justify-between overflow-hidden relative">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="w-[40px] h-[40px] rounded flex items-center justify-center">
              {/* <FileText className="size-5 text-primary" /> */}
              <img src={PromptIcon} className='size-10' alt="" />
            </div>
            <div className="flex flex-col justify-between items-start">
              <h1 className="text-[16px] font-medium text-foreground">{data.name}</h1>
            </div>
          </div>
          <p className="text-[12px] text-muted-foreground line-clamp-2 h-[35px]">{data.description}</p>
        </div>
        <div className="flex items-center justify-between text-[12px] text-muted-foreground group-hover:opacity-0">
          <div>
            {t('prompt.createdAt', {
              time: data.createdTime ? dayjs(data.createdTime).format('YYYY-MM-DD HH:mm:ss') : '-',
            })}
          </div>
          <div className="flex items-center gap-1">
            <img src={userImg} alt="" className="size-[14px]" />
            <span>{data.creatorName || '-'}</span>
          </div>
        </div>
        <div className="absolute left-0 bottom-0 w-full flex items-center gap-3 group-hover:opacity-100 opacity-0">
          <Button
            size='sm'
            onClick={onEdit}
            className='bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] flex-1'
          >
            {t('edit')}
          </Button>
          <Button size='sm' variant="outline" onClick={onCopyPrompt} className='flex-1'>
            {t('prompt.copyPrompt')}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon-sm">
                <EllipsisVertical size={16}></EllipsisVertical>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" onClick={(e) => e.stopPropagation()}>
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={onCopyTemplate}>
                  {t('prompt.copyTemplate')}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-error" onClick={onDelete}>
                  {t('delete')}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  )
}
