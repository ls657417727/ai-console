import { Button, Textarea } from '@gce/ui'
import { CheckCircle } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChatChartCard } from '@/components/chat-chart'
import type { ChatMessagePayload } from '@/features/space/build/flow/FlowChat/chat-type'
import type { StandardMessage } from '../types'
import FileList from './FileList'
import MessageBubble from './MessageBubble'
import MessageContent from './MessageContent'

type MessageChooseProps = {
  message: StandardMessage
  type?: 'choose' | 'input'
}

export default function MessageChoose({ message, type = 'choose' }: MessageChooseProps) {
  const { t } = useTranslation('flow')
  const payload: ChatMessagePayload | null =
    typeof message.raw.message === 'string' ? null : message.raw.message
  const [selected, setSelected] = useState<string | number | ''>(
    (payload as { hisValue?: string | number } | null)?.hisValue ?? ''
  )
  const textRef = useRef<HTMLTextAreaElement | null>(null)
  const [inputSended, setInputSended] = useState(Boolean(selected))

  const dispatchOutputEvent = (value: string | number) => {
    if (!payload?.key || !payload.node_id) return
    const event = new CustomEvent('outputMsgEvent', {
      detail: {
        nodeId: payload.node_id,
        message: message.raw,
        data: {
          [payload.key]: value,
        },
      },
    })
    document.dispatchEvent(event)
  }

  const handleSelect = (value: string | number) => {
    if (selected) return
    dispatchOutputEvent(value)
    setSelected(value)
  }

  const handleSend = () => {
    if (!textRef.current || inputSended) return
    const val = textRef.current.value
    if (!val.trim()) return
    setInputSended(true)
    dispatchOutputEvent(val)
  }

  const options = Array.isArray(payload?.options) ? payload?.options : []

  return (
    <MessageBubble role={message.role} category={message.category}>
      <MessageContent role={message.role} text={message.text} />
      {message.chart && <ChatChartCard chart={message.chart} />}
      {message.files.length > 0 && <FileList files={message.files} />}
      <div className="mt-2 space-y-2">
        {type === 'input' ? (
          <div>
            <Textarea
              ref={textRef}
              className="w-full"
              defaultValue={
                typeof (payload as { input_msg?: string }).input_msg === 'string'
                  ? (payload as { input_msg?: string }).input_msg
                  : typeof selected === 'string'
                    ? selected
                    : ''
              }
              disabled={inputSended}
            />
            <div className="mt-2 flex justify-end">
              <Button className="h-8" disabled={inputSended} onClick={handleSend}>
                {inputSended ? t('chat.confirmed') : t('chat.confirm')}
              </Button>
            </div>
          </div>
        ) : (
          options.map((opt) => {
            const value = (opt.id ?? opt.label) as string | number
            const isSelected = selected === value
            return (
              <button
                type="button"
                key={String(value)}
                className="flex w-full min-w-56 items-center justify-between rounded-xl border border-black/5 bg-white/70 px-4 py-2 text-left text-sm text-[#1F2532] hover:bg-[#EEF2FF] dark:border-white/15 dark:bg-black/30 dark:text-white/90 dark:hover:bg-white/10"
                onClick={() => handleSelect(value)}
                disabled={!!selected}
              >
                <span className="break-all">{opt.label ?? String(value)}</span>
                {isSelected && <CheckCircle size={18} className="min-w-4" />}
              </button>
            )
          })
        )}
      </div>
    </MessageBubble>
  )
}
