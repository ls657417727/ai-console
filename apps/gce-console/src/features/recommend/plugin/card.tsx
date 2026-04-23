import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import Tag, { type TagType } from '@gce/ui/custom/tag'
import { Bookmark, BrainCircuit, LaptopMinimalCheck, RotateCwSquare, ToolCase } from 'lucide-react'
import BookIcon from '@/assets/imgs/book-icon.png'
import { useFilePreview } from '@/hooks/use-file-preview'
import { type DictDataPageVO, type ModelToolsSquareResponse } from '@/servers'
import { Button } from '@gce/ui'
import { HoverRevealContainer } from '@/components/common/hover-reveal-container'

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
    <div
      className='group relative flex h-[206px] w-full cursor-pointer rounded-[8px] bg-[#E1E3EF] p-px transition-shadow duration-300 ease-in-out hover:shadow-[0_8px_24px_rgba(31,52,120,0.08)] overflow-hidden'
      onClick={onDetail}
    >
      <div className='pointer-events-none absolute inset-0 rounded-[8px] bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] opacity-0 transition-opacity duration-300 ease-in-out group-hover:opacity-100' />
      <div className='relative z-10 flex h-full w-full flex-col justify-between rounded-[7px] bg-white p-[18px]'>
        <div className='flex flex-col gap-3'>
          <div className='flex h-[50px] items-start justify-between gap-3'>
            <div className='flex min-w-0 h-full flex-1 items-start gap-3'>
              <div
                className='relative size-[50px] shrink-0 overflow-hidden rounded-[8px]'
              >
                <img className='absolute inset-0 size-full object-cover' src={logoUrl || BookIcon} alt='' />
              </div>
              <div className='flex min-w-0 h-full flex-1 flex-col justify-between'>
                <h1 className='truncate text-[16px] font-medium leading-[22px] text-text-primary'>
                  {data.name || '-'}
                </h1>
                <div className='flex flex-wrap gap-2 mt-[2px]'>
                  <StatusTag {...systemTag} />
                  <StatusTag {...payTag} />
                  <StatusTag {...authTag} />
                </div>
              </div>
            </div>
            {data.type === 2 && (
              <div className='inline-flex h-6 items-center justify-center rounded-[4px] border border-primary/20 bg-primary/10 px-2 text-[12px] font-bold text-primary'>
                MCP
              </div>
            )}
          </div>

          <div className='flex flex-col gap-2'>
            <div className='flex items-center border border-border bg-muted rounded-[8px] text-muted-foreground box-border p-1 gap-1'>
              <Bookmark className="size-4"></Bookmark>
              {data.tag_list && data.tag_list.length > 0 && <div className="flex-1 line-clamp-1 text-[12px]">{
                data.tag_list.map(item => tagMap[item]?.label).join('，')
              }</div>}
            </div>
            <p className='line-clamp-2 text-[13px] leading-[20px] text-text-regular'>
              {data.description || '-'}
            </p>
          </div>
        </div>

        <div className='flex items-center justify-between text-[12px] text-[#9399A1] opacity-100 transition-all duration-100 ease-in-out delay-300 group-hover:opacity-0 group-focus-within:opacity-0 px-[2px]'>
          <div className='flex items-center gap-4'>
            <div className='flex items-center gap-1'>
              <ToolCase size='16'></ToolCase>
              <span>{toolsCount}{t('recommendPlugin.stats.tools')}</span>
            </div>
            <div className='flex items-center gap-1'>
              <RotateCwSquare size='16'></RotateCwSquare>
              <span>{invokeCount}{t('recommendPlugin.stats.invocations')}</span>
            </div>
            <div className='flex items-center gap-1'>
              <BrainCircuit size='16'></BrainCircuit>
              <span>{applicationUsedCount}{t('recommendPlugin.stats.agentUsage')}</span>
            </div>
            <div className='flex items-center gap-1'>
              <LaptopMinimalCheck size='16'></LaptopMinimalCheck>
              <span>{successRate}{t('recommendPlugin.stats.success')}</span>
            </div>
          </div>
        </div>

        <HoverRevealContainer className='absolute inset-x-5 bottom-5'>
          <div className='flex w-full gap-2'>
            <Button
              className='w-full text-primary-foreground font-medium hover:opacity-90 bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)]'
              onClick={(e) => {
                e.stopPropagation()
                onDetail()
              }}
            >
              {t('recommendPlugin.viewDetail')}
            </Button>
          </div>
        </HoverRevealContainer>
      </div>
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
