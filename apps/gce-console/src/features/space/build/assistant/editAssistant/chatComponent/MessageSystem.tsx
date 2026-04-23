import { useMemo } from 'react'
import { Copy } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/use-toast'
import MessageMarkDown from '@/features/space/build/flow/FlowChat/MessageMarkDown'
import MessageThinking from '@/features/recommend/agent/chat/components/MessageThinking'
import { copyText } from '@/lib/utils'
import { type ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'

type MessageSystemProps = {
  data: ChatMessageType
}

const extractMessageText = (message: ChatMessageType['message']): string => {
  if (typeof message === 'string') return message.trim()
  if (!message || typeof message !== 'object') return ''
  const payload = message as Record<string, unknown>
  if (typeof payload.msg === 'string') return payload.msg.trim()
  if (typeof payload.content === 'string') return payload.content.trim()
  if (typeof payload.output === 'string') return payload.output.trim()
  return ''
}

export default function MessageSystem({ data }: MessageSystemProps) {
  const { message: toast } = useToast()
  const { t } = useTranslation('flow')
  const isProcessing = data.category === 'processing'

  const handleCopy = (dom: HTMLElement) => {
    copyText(dom)
    toast({
      variant: 'success',
      title: t('prompt'),
      description: t('copySuccess'),
    })
  }

  const displayText = useMemo(() => {
    const messageText = extractMessageText(data.message)
    return (data.thought || messageText || '').trim()
  }, [data.message, data.thought])

  if (isProcessing) {
    return (
      <div className="py-1">
        <MessageThinking text={displayText || t('runLogThinking')} />
      </div>
    )
  }

  const logMkdown = useMemo(() => {
    return displayText ? <MessageMarkDown message={displayText} /> : null
  }, [displayText])

  const border: Record<string, string> = {
    system: 'border-border',
    question: 'border-amber-500/40',
    processing: 'border-cyan-500/40',
    answer: 'border-lime-500/40',
    report: 'border-border',
    guide: 'border-border',
  }

  return (
    <div className="py-1">
      <div
        className={`relative rounded-sm border px-6 py-4 text-sm ${
          data.category === 'guide' ? 'bg-layout' : 'bg-muted/60'
        } ${border[data.category || 'system']}`}
      >
        {logMkdown}
        {data.category === 'report' && (
          <Copy
            className="absolute right-4 top-2 cursor-pointer text-muted-foreground transition-colors hover:text-foreground"
            onClick={(event) =>
              handleCopy(event.currentTarget.parentElement as HTMLElement)
            }
          />
        )}
      </div>
    </div>
  )
}

