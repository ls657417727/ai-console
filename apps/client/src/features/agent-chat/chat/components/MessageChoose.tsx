import { Button, Textarea } from '@gce/ui'
import { CheckCircle } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChatChartCard } from '@/components/chat-chart'
import { MESSAGE_CHOOSE_CLASS_ENUM } from './enums'
import FileList from './FileList'
import MessageBubble from './MessageBubble'
import MessageContent from './MessageContent'
import type { MessageChooseProps, MessageChooseValue } from './type'
import {
  dispatchOutputMessageEvent,
  parseMessagePayload,
  resolveChooseInputDefaultValue,
} from './utils'

/**
 * MessageChoose: 渲染选择题/输入题类型的交互消息。
 */
export default function MessageChoose({
  message,
  type = 'choose',
  hideChart = false,
}: MessageChooseProps) {
  const { t } = useTranslation()
  const payload = parseMessagePayload(message)
  const [selected, setSelected] = useState<MessageChooseValue | ''>(
    (payload as { hisValue?: MessageChooseValue } | null)?.hisValue ?? ''
  )
  const textRef = useRef<HTMLTextAreaElement | null>(null)
  const [inputSended, setInputSended] = useState(Boolean(selected))

  /**
   * handleSelect: 处理选项选择。
   */
  const handleSelect = (value: MessageChooseValue) => {
    if (selected) return
    if (payload) {
      dispatchOutputMessageEvent({
        payload,
        message,
        value,
      })
    }
    setSelected(value)
  }

  /**
   * handleSend: 处理输入提交。
   */
  const handleSend = () => {
    if (!textRef.current || inputSended) return
    const value = textRef.current.value
    if (!value.trim()) return
    setInputSended(true)
    if (payload) {
      dispatchOutputMessageEvent({
        payload,
        message,
        value,
      })
    }
  }

  const options = Array.isArray(payload?.options) ? payload.options : []

  return (
    <MessageBubble role={message.role} category={message.category}>
      <MessageContent role={message.role} text={message.text} />
      {!hideChart && message.chart ? (
        <ChatChartCard chart={message.chart} />
      ) : null}
      {message.files.length > 0 ? (
        <FileList files={message.files} alignRight={message.role === 'user'} />
      ) : null}
      <div className={MESSAGE_CHOOSE_CLASS_ENUM.section}>
        {type === 'input' ? (
          <div className={MESSAGE_CHOOSE_CLASS_ENUM.inputWrapper}>
            <Textarea
              ref={textRef}
              className='w-full border-0 bg-transparent shadow-none focus-visible:ring-0'
              defaultValue={resolveChooseInputDefaultValue(payload, selected)}
              disabled={inputSended}
            />
            <div className={MESSAGE_CHOOSE_CLASS_ENUM.inputAction}>
              <Button className='h-8 rounded-md' disabled={inputSended} onClick={handleSend}>
                {inputSended ? t('common.submitSuccess') : t('common.confirm')}
              </Button>
            </div>
          </div>
        ) : (
          options.map((opt) => {
            const value = (opt.id ?? opt.label) as MessageChooseValue
            const isSelected = selected === value
            return (
              <button
                type='button'
                key={String(value)}
                className={MESSAGE_CHOOSE_CLASS_ENUM.optionButton}
                onClick={() => handleSelect(value)}
                disabled={Boolean(selected)}
              >
                <span className='break-all'>{opt.label ?? String(value)}</span>
                {isSelected ? (
                  <CheckCircle size={18} className='min-w-4 text-primary' />
                ) : null}
              </button>
            )
          })
        )}
      </div>
    </MessageBubble>
  )
}
