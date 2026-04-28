import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useFilePreview } from '@/hooks/use-file-preview'
import { type DictDataPageVO, type ModelToolsTypeResponse } from '@/servers'
import dayjs from 'dayjs'
import Tag from '@gce/ui/custom/tag'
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
    <div className="group w-full bg-white rounded-[8px] border border-[#E5E7EB] shadow-sm hover:shadow-md transition-shadow cursor-pointer">
      <div className="p-[16px] flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="w-[48px] h-[48px] flex-shrink-0 bg-[#F3F4F6] rounded-[8px] flex items-center justify-center">
            <img 
              src={logoUrl || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%236B7280\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z\'/%3E%3C/svg%3E'} 
              className="w-[24px] h-[24px] object-contain" 
              alt="" 
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-[16px] font-medium text-[#111827] truncate">{data.name}</h3>
              {data.status && (
                <Tag 
                  type={data.status === 2 ? 'success' : 'default'} 
                  size='mini'
                >
                  {statusMap[data.status]?.label}
                </Tag>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {data.tag_list && data.tag_list.length > 0 && (
                data.tag_list.map((item, idx) => (
                  <span 
                    key={idx} 
                    className="inline-flex items-center px-2 py-0.5 rounded-[4px] bg-[#F3F4F6] text-[12px] text-[#6B7280]"
                  >
                    {tagMap[item]?.label}
                  </span>
                ))
              )}
            </div>
          </div>
          {data.type === 2 && (
            <div className="flex-shrink-0 px-2 py-1 bg-[#EFF6FF] text-[#3B82F6] text-[12px] font-medium rounded-[4px] border border-[#BFDBFE]">
              MCP
            </div>
          )}
        </div>
        
        <p className="text-[14px] text-[#6B7280] line-clamp-2 leading-[1.5]">
          {data.description}
        </p>
        
        <div className="flex items-center justify-between text-[12px] text-[#9CA3AF]">
          <span>{t('plugin.creator', { name: data.creator_name })}</span>
          <span>
            {t('plugin.updatedAt', { time: dayjs(data.updated_time).format('YYYY-MM-DD') })}
          </span>
        </div>
      </div>
      
      <div className="px-[16px] pb-[16px]">
        <div className="flex gap-2 pt-3 border-t border-[#F3F4F6] opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={onEdit}
            className="flex-1 px-3 py-2 text-[14px] text-[#3B82F6] bg-[#EFF6FF] rounded-[4px] hover:bg-[#DBEAFE] transition-colors"
          >
            {t('edit')}
          </button>
          <button 
            onClick={onDelete}
            className="flex-1 px-3 py-2 text-[14px] text-[#6B7280] bg-[#F3F4F6] rounded-[4px] hover:bg-[#E5E7EB] transition-colors"
          >
            {t('delete')}
          </button>
          {onPublish && data.status !== 2 && (
            <button 
              onClick={onPublish}
              className="flex-1 px-3 py-2 text-[14px] text-white bg-[#3B82F6] rounded-[4px] hover:bg-[#2563EB] transition-colors"
            >
              {t('plugin.publish')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
