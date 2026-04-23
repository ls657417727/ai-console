import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import Tag, { type TagType } from '@gce/ui/custom/tag'
import { Bookmark, BrainCircuit, LaptopMinimalCheck, RotateCwSquare, ToolCase } from 'lucide-react'
import BookIcon from '@/assets/imgs/book-icon.png'
import { useFilePreview } from '@/hooks/use-file-preview'
import { type DictDataPageVO, type ModelToolsSquareResponse } from '@/servers'
import { Button } from '@gce/ui'

type PluginSquareCardProps = {
  data: ModelToolsSquareResponse & {
    logoUrl?: string
    auth_status?: boolean
    pay_status?: boolean
  }
  tagMap: Record<string | number, DictDataPageVO>
  onDetail: () => void
}

export default function PluginSquareCard({ data, tagMap, onDetail }: PluginSquareCardProps) {
  const logo = (data as any).logoUrl || (data as any).logo_file_id
  const { previewUrl: logoUrl, load: loadLogoPreview } = useFilePreview({
    onLoadError: (err) => {
      console.error('Failed to load plugin logo', err)
    },
  })
  const { t } = useTranslation('space')

  useEffect(() => {
    const logoSource = logo ? String(logo) : ''
    void loadLogoPreview(logoSource)
  }, [loadLogoPreview, logo])

  const toolsCount = data.tools_count ?? 0
  const invokeCount = data.invoke_count ?? 0
  const successCount = data.success_count ?? 0
  const applicationUsedCount = data.application_used_count ?? 0
  const successRate = invokeCount > 0 ? `${((successCount / invokeCount) * 100).toFixed(2)}%` : '0%'

  const systemTag = buildTag(
    data.system,
    { positive: t('recommendPlugin.tags.official'), negative: '' },
    { positiveType: 'primary', negativeType: 'default' }
  )
  const payTag = buildTag(
    (data as any).pay_status,
    { positive: t('recommendPlugin.tags.paid'), negative: '' },
    { positiveType: 'error', negativeType: 'success' }
  )
  const authTag = buildTag(
    (data as any).auth_status,
    { positive: t('recommendPlugin.tags.authRequired'), negative: '' },
    { positiveType: 'warning', negativeType: 'default' }
  )

  return (
    <div className="group w-full h-[200px] bg-gradient-to-br from-primary/10 via-background to-card shadow-sm border border-border rounded-[8px] box-border p-[16px] relative overflow-hidden">
      <div className="h-full w-full flex flex-col justify-between overflow-hidden relative">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <img src={logoUrl || BookIcon} className="w-[40px] h-[40px] object-cover rounded" alt="" />
            <div className='flex flex-col justify-between items-start'>
              <h1 className="text-[16px] font-medium text-text-primary">{data.name}</h1>
              <div className="flex flex-wrap gap-2 mt-[2px]">
                <StatusTag {...systemTag} />
                <StatusTag {...payTag} />
                <StatusTag {...authTag} />
              </div>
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
          <div className='flex items-center'>
            <ToolCase size='16'></ToolCase>
            <p className='ml-[2px]'>{toolsCount}<span className='ml-[1px]'>{t('recommendPlugin.stats.tools')}</span></p>
          </div>
          <div className='flex items-center'>
            <RotateCwSquare size='16'></RotateCwSquare>
            <p className='ml-[2px]'>{invokeCount}<span className='ml-[1px]'>{t('recommendPlugin.stats.invocations')}</span></p>
          </div>
          <div className='flex items-center'>
            <BrainCircuit size='16'></BrainCircuit>
            <p className='ml-[2px]'>{applicationUsedCount}<span className='ml-[1px]'>{t('recommendPlugin.stats.agentUsage')}</span></p>
          </div>
          <div className='flex items-center'>
            <LaptopMinimalCheck size='16'></LaptopMinimalCheck>
            <p className='ml-[2px]'>{successRate}<span className='ml-[1px]'>{t('recommendPlugin.stats.success')}</span></p>
          </div>
        </div>
        <div className="absolute flex gap-3 w-full bottom-0 group-hover:opacity-100 opacity-0">
          <Button className="flex-1 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] hover:opacity-80 text-primary-foreground" onClick={onDetail}>{t('recommendPlugin.viewDetail')}</Button>
        </div>
      </div>
      {data.type === 2 && <div className="w-[50px] h-[20px] flex items-center justify-center border border-primary/20 rounded-tr-[8px] rounded-bl-[8px] bg-primary/10 absolute right-0 top-0 text-[12px] text-primary font-bold">MCP</div>}
    </div>
  )
}

type StatusTagProps = {
  label: string
  type: TagType
}

function StatusTag({ label, type }: StatusTagProps) {
  if (!label) return <></>
  return <Tag type={type} size="mini">{label}</Tag>
}

type BuildTagOptions = {
  positive: string
  negative: string
}

type BuildTagTypes = {
  positiveType?: TagType
  negativeType?: TagType
}

const normalizeBoolean = (value: any) => {
  if (value === undefined || value === null || value === '') return undefined

  if (value === true || value === 'true' || value === 1 || value === '1') return true
  if (value === false || value === 'false' || value === 0 || value === '0') return false

  return Boolean(value)
}

function buildTag(
  value: any,
  labels: BuildTagOptions,
  types: BuildTagTypes
) {
  const boolValue = normalizeBoolean(value)
  if (boolValue === undefined) {
    return { label: '', type: 'default' as TagType }
  }
  return boolValue
    ? { label: labels.positive, type: (types.positiveType || 'primary') as TagType }
    : { label: labels.negative, type: (types.negativeType || 'default') as TagType }
}
