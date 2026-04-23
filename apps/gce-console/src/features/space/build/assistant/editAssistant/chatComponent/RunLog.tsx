import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { LoadIcon } from '@/components/bs-icons/loading'
import { ToastIcon } from '@/components/bs-icons/toast'
import { formatToolRunLogDetail } from '@/lib/tool-run-log-detail'
import { cn } from '@/lib/utils'
import { useAssistantStore } from '../../assistant-store'
import { type ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'
import { useTranslation } from 'react-i18next'

type RunLogProps = {
  data: ChatMessageType
}

export default function RunLog({ data }: RunLogProps) {
  const [open, setOpen] = useState(false)
  const { t } = useTranslation('flow')
  const assistantState = useAssistantStore((state) => state.assistantState)
  const runLogDetail = useMemo(
    () =>
      formatToolRunLogDetail({
        category: data.category,
        thought: data.thought,
        message: data.message,
        queryLabel: t('runLogQueryLabel'),
      }),
    [data.category, data.message, data.thought, t]
  )
  const isToolCategory = data.category === 'tool'
  const toolInput = runLogDetail.input
  const toolOutput = runLogDetail.output
  const detailLines = runLogDetail.detailLines
  const canToggle = isToolCategory
    ? Boolean(toolInput || toolOutput)
    : detailLines.length > 0

  const title = useMemo(() => {
    let title = ''
    const status = data.end ? t('runLogUsed') : t('runLogUsing')
    if (data.category === 'flow') {
      title = data.end ? t('runLogCalledFlow') : t('runLogCallingFlow')
    } else if (data.category === 'tool') {
      let payload: Record<string, unknown> = {}
      if (typeof data.message === 'string') {
        const rawMessage = data.message.trim()
        if (rawMessage) {
          try {
            payload = JSON.parse(rawMessage) as Record<string, unknown>
          } catch {
            payload = {}
          }
        }
      } else if (data.message && typeof data.message === 'object') {
        payload = data.message as Record<string, unknown>
      }

      const {
        tool_key: toolKey,
        tool_id: toolId,
        id: messageId,
        tool_name: toolName,
        name: fallbackName,
      } = payload as {
        tool_key?: string
        tool_id?: number | string
        id?: number | string
        tool_name?: string
        name?: string
      }

      const resolvedId = toolId ?? messageId
      const tool = assistantState.toolList.find((item) => {
        if (resolvedId !== undefined && resolvedId !== null && resolvedId !== '') {
          return String(item.id) === String(resolvedId)
        }
        return toolKey ? item.tool_key === toolKey : false
      })
      const resolvedToolName =
        tool?.name ||
        toolName ||
        fallbackName ||
        (toolKey ? String(toolKey) : '') ||
        (resolvedId !== undefined && resolvedId !== null && resolvedId !== '' ? String(resolvedId) : '')
      title = resolvedToolName ? `${status} ${resolvedToolName}` : t('runLogToolMissing')
    } else if (data.category === 'knowledge') {
      title = data.end ? t('runLogSearchedKnowledge') : t('runLogSearchingKnowledge')
    } else {
      title = data.end ? t('runLogDone') : t('runLogThinking')
    }
    return title
  }, [assistantState.toolList, data, t])

  return (
    <div className="py-1">
      <div className="max-w-[90%] rounded-sm border border-border bg-background-main-content">
        <div
          className={cn(
            'flex items-center justify-between px-4 py-2',
            canToggle ? 'cursor-pointer' : 'cursor-default'
          )}
          onClick={() => {
            if (!canToggle) return
            setOpen(!open)
          }}
        >
          <div className="flex items-center font-bold gap-2 text-sm">
            {data.end ? (
              <ToastIcon type="success" />
            ) : (
              <LoadIcon className="text-primary duration-300" />
            )}
            <span>{title}</span>
          </div>
          {canToggle && <ChevronDown className={open ? 'rotate-180' : undefined} />}
        </div>
        {canToggle && (
          <div
            className={cn(
              'overflow-hidden bg-layout text-sm',
              open ? 'h-auto px-4 py-3' : 'h-0 p-0'
            )}
          >
            {isToolCategory ? (
              <div className="space-y-3">
                {toolInput && (
                  <section>
                    <p className="mb-1 text-xs text-text-hint">
                      {t('runLogInputLabel')}
                    </p>
                    <p className="text-md text-muted-foreground [overflow-wrap:anywhere]">
                      {toolInput}
                    </p>
                  </section>
                )}
                {toolOutput && (
                  <section>
                    <p className="mb-1 text-xs text-text-hint">
                      {t('runLogOutputLabel')}
                    </p>
                    <p className="text-md whitespace-pre-wrap text-muted-foreground [overflow-wrap:anywhere]">
                      {toolOutput}
                    </p>
                  </section>
                )}
              </div>
            ) : (
              detailLines.map((line, index) => (
                <p className="text-md mb-1 text-muted-foreground" key={index}>
                  {line}
                </p>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
