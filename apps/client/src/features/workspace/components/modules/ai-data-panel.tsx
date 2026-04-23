import { useEffect, useMemo, useState } from 'react'
import { BarChart3, Database, FileSpreadsheet } from 'lucide-react'
import { cn, getImageUrlById } from '@/lib/utils'
import type { WorkspaceAiDataEntry } from './ai-data-panel.constants'
import Tag from '@gce/ui/custom/tag'
import { useNavigate } from '@tanstack/react-router'
import SubscribePng from '@/assets/imgs/subscribe.png'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import type { WorkbenchAgentInfo } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import LineClampTooltip from '@/components/common/line-clamp-tooltip'

const DEFAULT_FOOTER_AGENT_FLOW_TYPE = 2

type AiPortalConfigWithFooterAgent = {
  footerAgentList?: WorkbenchAgentInfo[]
}

const isRemoteImage = (value?: string) =>
  Boolean(value && /^(https?:)?\/\//i.test(value))

const normalizeFooterAgent = (raw: unknown): WorkbenchAgentInfo | null => {
  if (typeof raw === 'number' || typeof raw === 'string') {
    const id = Number(raw)
    if (!Number.isFinite(id) || id <= 0) return null
    return {
      id,
      flowType: DEFAULT_FOOTER_AGENT_FLOW_TYPE,
      name: '',
      logo: '',
    }
  }

  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>
  const id = Number(record.id ?? record.flowId ?? record.flow_id)
  const flowType = Number(record.flowType ?? record.flow_type)
  if (!Number.isFinite(id) || id <= 0) return null

  return {
    id,
    flowType: Number.isFinite(flowType)
      ? flowType
      : DEFAULT_FOOTER_AGENT_FLOW_TYPE,
    name: String(record.name ?? record.agentName ?? record.agent_name ?? ''),
    logo: String(record.logo ?? ''),
  }
}

const getFooterAgentFallbackEntry = (
  agent: WorkbenchAgentInfo,
  t: (key: string) => string
): WorkspaceAiDataEntry => ({
  id: `agent-${agent.flowType}-${agent.id}`,
  agentId: agent.id,
  flowType: agent.flowType || DEFAULT_FOOTER_AGENT_FLOW_TYPE,
  logo: agent.logo || '',
  title: agent.name || `${t('page.workspace.aiSql')} #${agent.id}`,
  highlightTitle: t('page.workspace.aiSql'),
  description: agent.name || t('page.workspace.aiSql'),
  tag: t('common.flow'),
})

function FooterAgentLogo({
  logo,
  name,
}: {
  logo?: string
  name: string
}) {
  const [logoUrl, setLogoUrl] = useState('')

  useEffect(() => {
    let active = true

    const loadLogo = async () => {
      if (!logo) {
        setLogoUrl('')
        return
      }

      if (isRemoteImage(logo)) {
        setLogoUrl(logo)
        return
      }

      const nextLogoUrl = await getImageUrlById(logo)
      if (active) {
        setLogoUrl(nextLogoUrl || '')
      }
    }

    loadLogo()
    return () => {
      active = false
    }
  }, [logo])

  return (
    <div className='flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[linear-gradient(135deg,#79B8FF_0%,#5B5FEF_100%)] text-white'>
      {logoUrl ? (
        <img src={logoUrl} alt={name} className='size-full object-cover' />
      ) : (
        <Database className='size-12' />
      )}
    </div>
  )
}
const cardMetaMap: Record<
  string,
  {
    icon: typeof FileSpreadsheet
    iconWrapperClassName: string
  }
> = {
  excel: {
    icon: FileSpreadsheet,
    iconWrapperClassName:
      'bg-[linear-gradient(135deg,#8AB4FF_0%,#6366F1_100%)]',
  },
  dashboard: {
    icon: BarChart3,
    iconWrapperClassName:
      'bg-[linear-gradient(135deg,#7AA4FF_0%,#5B5FEF_100%)]',
  },
  database: {
    icon: Database,
    iconWrapperClassName:
      'bg-[linear-gradient(135deg,#79B8FF_0%,#5B5FEF_100%)]',
  },
}

export default function AiDataPanel() {
  const { t } = useTranslation()
  const { aiPortalConfig } = useAuth()
  const portalConfig = aiPortalConfig as AiPortalConfigWithFooterAgent | undefined
  const footerAgents = useMemo(() => {
    const footerAgentList = portalConfig?.footerAgentList
    if (!Array.isArray(footerAgentList)) return []

    const agentMap = new Map<string, WorkbenchAgentInfo>()
    footerAgentList.forEach((item) => {
      const agent = normalizeFooterAgent(item)
      if (!agent) return
      agentMap.set(`${agent.flowType}-${agent.id}`, agent)
    })
    return Array.from(agentMap.values())
  }, [portalConfig?.footerAgentList])

  const configuredAiDataList = useMemo(() => {
    return footerAgents.map((agent) => getFooterAgentFallbackEntry(agent, t))
  }, [footerAgents, t])
  const aiDataList = configuredAiDataList.length > 0 ? configuredAiDataList : []
  const navigate = useNavigate()
  const handleRouterLink = (item: WorkspaceAiDataEntry) => () => {
    if (!item.agentId) return
    navigate({
      to: '/agent-chat',
      search: {
        agentId: item.agentId,
        type: item.flowType || DEFAULT_FOOTER_AGENT_FLOW_TYPE,
      },
    })
  }
  if(aiDataList?.length === 0) {
    return null
  }
  return (

    <section className='w-full p-4 rounded-lg bg-[linear-gradient(92deg,_rgba(239,_243,_255,_0.70)_8.67%,_rgba(233,_236,_255,_0.50)_35.02%,_#EBF0FF_65.02%,_rgba(226,_236,_255,_0.50)_92.99%)] dark:bg-[linear-gradient(0deg,#222_0%,#222_25%,#333_100%)]'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <h3 className='text-foreground text-sm leading-normal font-[500]'>
          {t('page.workspace.aiSql')}
        </h3>
        <div className='flex items-center gap-1 text-xs font-[400] cursor-pointer hover:text-primary' onClick={() => {
          navigate({
            to: '/subscribe',
            search: {
              tabType: 'subscribed'
            }
          })
        }}>
          {/* <Bookmark className='size-5 text-primary' /> */}
          {/* <SvgIcon name='subscribe1' className='text-primary size-5'></SvgIcon> */}
          <img src={SubscribePng} className='w-3 mt-[2px]'></img>
          <span>{t('page.workspace.mySubscribe')}</span>
        </div>
      </div>

      <div className='mt-5 grid gap-4 md:grid-cols-3 sm:grid-cols-2'>
        {aiDataList.map((item) => {
          const meta = cardMetaMap[item.id] ?? cardMetaMap.database
          const Icon = meta.icon

          return (
            <article
              key={item.id}
              className='cursor-pointer rounded-lg border border-transparent bg-background p-4 shadow-none transition-all duration-300 hover:border-[#696AF7] dark:border-[b1]'
              onClick={handleRouterLink(item)}
            >
              <div className='flex items-start gap-4'>
                {item.logo ? (
                  <FooterAgentLogo logo={item.logo} name={item.title} />
                ) : (
                  <div
                    className={cn(
                      'flex size-14 shrink-0 items-center justify-center rounded-lg text-white',
                      meta.iconWrapperClassName
                    )}
                  >
                    <Icon className='size-12' />
                  </div>
                )}

                <div className='min-w-0 flex-1 overflow-hidden'>
                  <div className='flex flex-wrap items-center gap-2'>
                    <div className='flex flex-wrap items-center flex-1 overflow-hidden'>
                      <LineClampTooltip className='text-sm font-[500]'>{item.title}</LineClampTooltip>
                    </div>
                    <Tag type='primary'>
                      {item.tag}
                    </Tag>
                  </div>
                  <p className='mt-1 text-xs text-text-regular truncate'>
                    {item.description}
                  </p>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
