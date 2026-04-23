import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@gce/ui'
import BookIcon from '@/assets/imgs/book-icon.png'
import { useFilePreview } from '@/hooks/use-file-preview'
import { type DictDataPageVO, type ModelToolsTypeResponse } from '@/servers'
import dayjs from 'dayjs'
import Tag from '@gce/ui/custom/tag'
import { Bookmark } from 'lucide-react'
import { cn } from '@/lib/utils'

type PluginCardProps = {
  data: ModelToolsTypeResponse
  onEdit?: () => void
  onDelete?: () => void
  onPublish?: () => void
  statusMap: Record<string, DictDataPageVO>
  tagMap: Record<string, DictDataPageVO>
}

export default function PluginCard({
  data,
  onEdit,
  onDelete,
  onPublish,
  statusMap = {},
  tagMap = {}
}: PluginCardProps) {
  const { t } = useTranslation('space')
  const logo = (data as any).logoUrl || (data as any).logo_file_id
  const { previewUrl: logoUrl, load: loadLogoPreview } = useFilePreview({
    onLoadError: (err) => {
      console.error('Failed to load plugin logo', err)
    },
  })

  useEffect(() => {
    const logoSource = logo ? String(logo) : ''
    void loadLogoPreview(logoSource)
  }, [loadLogoPreview, logo])

  return (
    <div className="group w-full h-[200px] bg-gradient-to-br from-primary/10 via-background to-card shadow-sm border border-border rounded-[8px] box-border p-[16px] relative overflow-hidden">
      <div className="h-full w-full flex flex-col justify-between overflow-hidden relative">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <img src={logoUrl || BookIcon} className="w-[40px] h-[40px] object-cover rounded" alt="" />
            <div className='flex flex-col justify-between items-start'>
              <h1 className="text-[16px] font-medium text-text-primary">{data.name}</h1>
              {data.status && <Tag type={data.status === 2 ? 'success' : 'default'} size='mini'>{statusMap[data.status]?.label}</Tag>}
            </div>
          </div>
          <p className="text-[12px] text-text-regular line-clamp-2 h-[35px]">{data.description}</p>
          <div className="flex items-center border border-border bg-muted rounded-[8px] text-muted-foreground box-border p-1 gap-1 cursor-pointer">
            <Bookmark className="size-4"></Bookmark>
            {data.tag_list && data.tag_list.length > 0 && <div className="flex-1 line-clamp-1 text-[12px]">{
              data.tag_list.map(item => tagMap[item]?.label).join('，')
            }</div>}
          </div>
        </div>
        <div className="flex items-center justify-between text-[12px] text-text-regular group-hover:opacity-0">
          <div>{t('plugin.creator', { name: data.creator_name })}</div>
          <div>{t('plugin.updatedAt', { time: dayjs(data.updated_time).format('YYYY-MM-DD HH:mm:ss') })}</div>
        </div>
        <div className="absolute flex gap-3 w-full bottom-0 group-hover:opacity-100 opacity-0">
          <Button className={cn(onPublish && data.status !== 2 ? '' : 'bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]', 'flex-1')} variant={onPublish && data.status !== 2 ? 'outline' : undefined} onClick={onEdit}>{t('edit')}</Button>
          <Button className="flex-1" variant="outline" onClick={onDelete}>{t('delete')}</Button>
          {onPublish && data.status !== 2 && (
            <Button className="flex-1 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]" onClick={onPublish}>
              {t('plugin.publish')}
            </Button>
          )}
        </div>
      </div>
      {data.type === 2 && <div className="w-[50px] h-[20px] flex items-center justify-center border border-primary/20 rounded-tr-[8px] rounded-bl-[8px] bg-primary/10 absolute right-0 top-0 text-[12px] text-primary font-bold">MCP</div>}
    </div>
  )
}
