import { memo, useCallback, useEffect, useMemo, useState } from 'react'
import {
  agentSquareAssistantDetailGet,
  agentSquareFlowDetailGet,
  agentSquarePageGet,
  agentSceneTagListGet,
} from '@/servers'
import {
  Button,
  Checkbox,
  Input,
  ScrollArea,
} from '@gce/ui'
import { Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn, getImageUrlById } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'
import DialogComp from '@/components/common/dialog'
import EmptyComp from '@/components/common/empty-comp'
import Loading from '@/components/common/loading'
import type { PortalAgentItem } from '../types'
import DefaultAgentPng from '@/assets/imgs/default-agent.png'
export const MAX_PORTAL_AGENT_COUNT = 4

type PortalAgentReference = {
  flowId: number
  flowType: number
}

const ALLOWED_FLOW_TYPES = new Set([2, 3])
const AI_QUESTION_TAG_NAME = 'AI问数'
const isRemoteImage = (value?: string) =>
  Boolean(value && /^(https?:)?\/\//i.test(value))

export const getPortalAgentKey = (
  agent: Pick<PortalAgentItem, 'id' | 'flowType'>
) => `${agent.flowType}-${agent.id}`

const getPortalAgentFallbackName = (
  flowType: number,
  id: number,
  t: (key: string) => string
) =>
  `${flowType === 3 ? t('page.clientConfig.agentType.assistant') : t('page.clientConfig.agentType.workflow')} #${id}`

export async function resolvePortalAgentDetails(
  agents: PortalAgentReference[],
  t: (key: string) => string
): Promise<PortalAgentItem[]> {
  const resolved = await Promise.all(
    agents
      .filter(
        (item) => item.flowId > 0 && ALLOWED_FLOW_TYPES.has(item.flowType)
      )
      .map(async (item) => {
        if (item.flowType === 3) {
          const { data, error } = await agentSquareAssistantDetailGet({
            assistant_id: item.flowId,
          })
          return {
            id: item.flowId,
            flowType: item.flowType,
            name:
              !error && data?.name
                ? data.name
                : getPortalAgentFallbackName(item.flowType, item.flowId, t),
            logo: !error ? data?.logo || '' : '',
          }
        }

        const { data, error } = await agentSquareFlowDetailGet({
          flow_id: item.flowId,
        })
        return {
          id: item.flowId,
          flowType: item.flowType,
          name:
            !error && data?.name
              ? data.name
              : getPortalAgentFallbackName(item.flowType, item.flowId, t),
          logo: !error ? data?.logo || '' : '',
        }
      })
  )

  return resolved
}

export const PortalAgentLogo = memo(function PortalAgentLogo({
  logo,
  name,
  className,
}: {
  logo?: string
  name: string
  className?: string
}) {
  const [url, setUrl] = useState('')

  useEffect(() => {
    let active = true
    let objectUrl = ''

    const load = async () => {
      if (!logo) {
        setUrl('')
        return
      }

      if (isRemoteImage(logo)) {
        setUrl(logo)
        return
      }

      const nextUrl = await getImageUrlById(logo)
      if (!active) {
        if (nextUrl.startsWith('blob:')) {
          URL.revokeObjectURL(nextUrl)
        }
        return
      }

      objectUrl = nextUrl
      setUrl(nextUrl)
    }

    load()
    return () => {
      active = false
      if (objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [logo])

  // if (!url) {
  //   return (
  //     <div
  //       className={cn(
  //         'bg-muted text-muted-foreground flex h-12 w-12 items-center justify-center rounded-2xl border text-sm font-semibold',
  //         className
  //       )}
  //     >
  //       {name.slice(0, 1) || 'A'}
  //     </div>
  //   )
  // }

  return (
    <img
      src={url || DefaultAgentPng}
      alt={name}
      className={cn('h-12 w-12 rounded-full border object-cover', className)}
    />
  )
})

interface PortalAgentSelectProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  value?: PortalAgentItem[]
  onChange?: (items: PortalAgentItem[]) => void
  maxCount?: number
  title?: string
  onlyAiQuestionTag?: boolean
}

export function PortalAgentSelect({
  open,
  onOpenChange,
  value = [],
  onChange,
  maxCount,
  title,
  onlyAiQuestionTag = false,
}: PortalAgentSelectProps) {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [agents, setAgents] = useState<PortalAgentItem[]>([])
  const [aiQuestionTagId, setAiQuestionTagId] = useState('')
  const [internalSelectedAgents, setInternalSelectedAgents] =
    useState<PortalAgentItem[]>(value)

  useEffect(() => {
    setInternalSelectedAgents(value)
  }, [value])

  useEffect(() => {
    if (!open) return
    setAiQuestionTagId('')
    setAgents([])
    if (!onlyAiQuestionTag) return

    const loadTags = async () => {
      const { data, error } = await agentSceneTagListGet({ status: 1 })
      if (!error && Array.isArray(data)) {
        const aiQuestionTag = data.find(
          (item) => item.tagName?.trim() === AI_QUESTION_TAG_NAME
        )
        setAiQuestionTagId(aiQuestionTag?.id ? String(aiQuestionTag.id) : '')
      }
    }

    loadTags()
  }, [open, onlyAiQuestionTag])

  useEffect(() => {
    if (!open) return
    if (onlyAiQuestionTag && !aiQuestionTagId) {
      setAgents([])
      setLoading(false)
      return
    }
    const tagIdParam = onlyAiQuestionTag ? Number(aiQuestionTagId) : undefined

    const timer = setTimeout(async () => {
      setLoading(true)
      const { data, error } = await agentSquarePageGet({
        current: 1,
        size: 100,
        name: searchQuery.trim() || undefined,
        tag_id:
          Number.isFinite(tagIdParam) && Number(tagIdParam) > 0
            ? Number(tagIdParam)
            : undefined,
      })

      if (!error && Array.isArray(data?.content)) {
        const nextAgents = data.content
          .filter((item) => ALLOWED_FLOW_TYPES.has(Number(item.flowType)))
          .map((item) => ({
            id: Number(item.id),
            name:
              item.name ||
              getPortalAgentFallbackName(
                Number(item.flowType),
                Number(item.id),
                t
              ),
            logo: item.logo || '',
            flowType: Number(item.flowType),
          }))
        setAgents(nextAgents)
      } else {
        setAgents([])
      }
      setLoading(false)
    }, 250)

    return () => {
      clearTimeout(timer)
    }
  }, [open, searchQuery, aiQuestionTagId, onlyAiQuestionTag, t])

  const selectedKeySet = useMemo(
    () =>
      new Set(internalSelectedAgents.map((item) => getPortalAgentKey(item))),
    [internalSelectedAgents]
  )

  const handleToggleAgent = useCallback(
    (agent: PortalAgentItem) => {
      const key = getPortalAgentKey(agent)
      if (selectedKeySet.has(key)) {
        setInternalSelectedAgents((prev) =>
          prev.filter((item) => getPortalAgentKey(item) !== key)
        )
        return
      }

      if (
        typeof maxCount === 'number' &&
        internalSelectedAgents.length >= maxCount
      ) {
        toast.warning(
          t('page.clientConfig.message.maxAgentCount', { count: maxCount })
        )
        return
      }

      setInternalSelectedAgents((prev) => [...prev, agent])
    },
    [internalSelectedAgents.length, maxCount, selectedKeySet, t, toast]
  )

  const handleRemoveAgent = useCallback((agent: PortalAgentItem) => {
    const key = getPortalAgentKey(agent)
    setInternalSelectedAgents((prev) =>
      prev.filter((item) => getPortalAgentKey(item) !== key)
    )
  }, [])

  const handleSubmit = useCallback(() => {
    onChange?.(internalSelectedAgents)
    onOpenChange(false)
  }, [internalSelectedAgents, onChange, onOpenChange])

  return (
    <DialogComp
      open={open}
      setOpen={onOpenChange}
      title={title || t('page.clientConfig.selectAgent')}
      className='h-[640px] w-[1000px]'
      boxClassName='flex h-full overflow-hidden p-0'
      footer={false}
    >
      <div className='flex flex-1 overflow-hidden'>
        <div className='flex min-w-[620px] flex-1 flex-col border-r'>
          <div className='flex h-[68px] items-center gap-3 border-b px-4'>
            <div className='relative flex-1'>
              <Search className='text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4' />
              <Input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t('page.clientConfig.searchAgentPlaceholder')}
                className='pl-9'
              />
            </div>
          </div>

          <ScrollArea className='bg-background flex-1 p-4'>
            {loading ? (
              <Loading loading={loading} />
            ) : agents.length === 0 ? (
              <EmptyComp title={t('common.noData')} />
            ) : (
              <div className='grid grid-cols-1 gap-3'>
                {agents.map((agent) => {
                  const selected = selectedKeySet.has(getPortalAgentKey(agent))
                  return (
                    <button
                      key={getPortalAgentKey(agent)}
                      type='button'
                      onClick={() => handleToggleAgent(agent)}
                      className={cn(
                        'hover:bg-muted/40 flex items-center justify-between rounded-sm border p-3 text-left transition-colors',
                        selected
                          ? 'border-primary bg-primary/5'
                          : 'border-border'
                      )}
                    >
                      <div className='flex min-w-0 items-center gap-3'>
                        <PortalAgentLogo logo={agent.logo} name={agent.name} />
                        <div className='min-w-0'>
                          <div className='truncate text-sm font-medium'>
                            {agent.name}
                          </div>
                          <div className='text-muted-foreground mt-1 text-xs'>
                            {agent.flowType === 3
                              ? t('page.clientConfig.agentType.assistant')
                              : t('page.clientConfig.agentType.workflow')}
                          </div>
                        </div>
                      </div>
                      <Checkbox checked={selected} />
                    </button>
                  )
                })}
              </div>
            )}
          </ScrollArea>
        </div>

        <div className='bg-muted/10 flex w-[380px]  flex-col'>
          <div className='flex h-[68px] items-center justify-between border-b px-4'>
            <span className='font-medium'>
              {typeof maxCount === 'number'
                ? `${t('common.selected')} (${internalSelectedAgents.length}/${maxCount})`
                : `${t('common.selected')} (${internalSelectedAgents.length})`}
            </span>
            {internalSelectedAgents.length > 0 ? (
              <Button
                variant='ghost'
                className='text-error hover:text-error/80'
                onClick={() => setInternalSelectedAgents([])}
              >
                {t('common.clearAll')}
              </Button>
            ) : null}
          </div>

          <ScrollArea className='flex-1 p-4'>
            <div className='flex flex-col gap-3'>
              {internalSelectedAgents.length === 0 ? (
                <div className='text-muted-foreground py-8 text-center text-sm'>
                  {t('common.noSelection')}
                </div>
              ) : (
                internalSelectedAgents.map((agent) => (
                  <div
                    key={getPortalAgentKey(agent)}
                    className='group bg-background flex items-center gap-3 rounded-sm border p-3 shadow-sm'
                  >
                    <PortalAgentLogo
                      logo={agent.logo}
                      name={agent.name}
                      className='h-10 w-10'
                    />
                    <div className='min-w-0 flex-1'>
                      <div className='truncate text-sm font-medium'>
                        {agent.name}
                      </div>
                      <div className='text-muted-foreground mt-1 text-xs'>
                        {agent.flowType === 3
                          ? t('page.clientConfig.agentType.assistant')
                          : t('page.clientConfig.agentType.workflow')}
                      </div>
                    </div>
                    <button
                      type='button'
                      className='text-muted-foreground hover:text-foreground shrink-0 opacity-0 transition-opacity group-hover:opacity-100'
                      onClick={() => handleRemoveAgent(agent)}
                    >
                      <X className='h-4 w-4' />
                    </button>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>

          <div className='bg-background border-t p-4'>
            <div className='flex justify-end gap-2'>
              <Button variant='outline' onClick={() => onOpenChange(false)}>
                {t('common.cancel')}
              </Button>
              <Button onClick={handleSubmit}>{t('common.confirm')}</Button>
            </div>
          </div>
        </div>
      </div>
    </DialogComp>
  )
}
