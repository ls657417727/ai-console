import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useMessageStore } from './messageStore'
import MessageBs, { type MessageBsProps } from './MessageBs'
import MessageUser from './MessageUser'
import RunLog from './RunLog'
import FileBs from './FileBs'
import Separator from './Separator'
import GuideQuestions from './GuideQuestions'
import { buildPreviewMessages } from './previewMessageAdapter'
import { type ChatMessageType } from '@/features/space/build/flow/FlowChat/chat-type'

type MessagePanneProps = {
  debug?: boolean
  mark?: boolean
  logo?: MessageBsProps['logo']
  useName?: string
  guideWord?: string
  questions?: string[]
  loadMore?: () => void
  chat?: unknown
  version?: string
  onMarkClick?: (type: 'question' | 'answer', id: number | string | null | undefined, qa?: { q: string; a: string }) => void
}

export default function MessagePanne({
  debug = false,
  mark = false,
  logo,
  useName,
  guideWord,
  questions = [],
  loadMore = () => { },
  chat,
  version,
  onMarkClick,
}: MessagePanneProps) {
  const { t } = useTranslation('flow')
  const { chatId, messages, hisMessages, awaitingReply } = useMessageStore()

  const messagesRef = useRef<HTMLDivElement | null>(null)
  const scrollLockRef = useRef(false)
  const queryLockRef = useRef(false)
  const lastScrollTimeRef = useRef(0)

  useEffect(() => {
    scrollLockRef.current = false
    queryLockRef.current = false
  }, [chatId])

  const messagesList = useMemo(
    () => buildPreviewMessages([...hisMessages, ...messages]),
    [hisMessages, messages]
  )
  const showGuideBlock = messagesList.length === 0

  useEffect(() => {
    if (scrollLockRef.current) return
    if (!messagesRef.current) return
    const now = Date.now()
    if (now - lastScrollTimeRef.current < 1200) return
    messagesRef.current.scrollTop = messagesRef.current.scrollHeight
    lastScrollTimeRef.current = now
  }, [awaitingReply, messagesList])

  useEffect(() => {
    const handleScroll = () => {
      if (!messagesRef.current) return
      if (queryLockRef.current) return
      const { scrollTop, clientHeight, scrollHeight } = messagesRef.current
      scrollLockRef.current = scrollHeight - scrollTop - clientHeight > 400
      if (messagesRef.current.scrollTop <= 90) {
        queryLockRef.current = true
        loadMore()
        setTimeout(() => {
          queryLockRef.current = false
        }, 1000)
      }
    }

    const node = messagesRef.current
    node?.addEventListener('scroll', handleScroll)
    return () => node?.removeEventListener('scroll', handleScroll)
  }, [loadMore])

  const getMessageText = (item: ChatMessageType): string => {
    if (typeof item.message === 'string') return item.message
    const payload = item.message as Record<string, unknown>
    if (item.chatKey && typeof payload[item.chatKey] === 'string') return payload[item.chatKey] as string
    if (typeof payload.msg === 'string') return payload.msg
    if (typeof payload.content === 'string') return payload.content
    if (typeof payload.output === 'string') return payload.output
    if (Array.isArray(payload.content)) {
      return payload.content
        .map((contentItem) => {
          if (!contentItem || typeof contentItem !== 'object') return ''
          const data = contentItem as Record<string, unknown>
          if (typeof data.text === 'string') return data.text
          if (typeof data.content === 'string') return data.content
          if (typeof data.msg === 'string') return data.msg
          if (typeof data.output === 'string') return data.output
          return ''
        })
        .join('')
    }
    return ''
  }

  const findQa = (msgs: ChatMessageType[], index: number) => {
    const item = msgs[index]
    if (item.category === 'answer') {
      const a = getMessageText(item)
      let q = ''
      while (index > -1) {
        const qItem = msgs[--index]
        if (qItem.category === 'question') {
          q = getMessageText(qItem)
          break
        }
      }
      return { q, a }
    }
    if (item.category === 'question') {
      const q = getMessageText(item)
      let a = ''
      while (msgs[++index]) {
        const aItem = msgs[index]
        if (aItem.category === 'answer') {
          a = getMessageText(aItem)
          break
        }
      }
      return { q, a }
    }
    return undefined
  }

  const handleClickGuideQuestion = (text: string) => {
    const event = new CustomEvent('userResendMsgEvent', {
      detail: { send: true, message: text },
    })
    document.dispatchEvent(event)
  }

  return (
    <div id="message-panne" ref={messagesRef} className="min-h-0 px-4 flex-1 overflow-y-auto scrollbar-hide pt-12 pb-6">
      {showGuideBlock && guideWord && (
        <MessageBs
          key="guide"
          version={version}
          start
          logo={logo}
          data={{ message: guideWord, isSend: false, chatKey: '', end: true, user_name: '' } as ChatMessageType}
        />
      )}
      {showGuideBlock && (
        <GuideQuestions
          questions={questions}
          onClick={handleClickGuideQuestion}
        />
      )}
      {messagesList.map((msg, index) => {
        let type = 'llm'
        if (msg.isSend) {
          type = 'user'
        } else if (msg.category === 'divider') {
          type = 'separator'
        } else if (msg.chart) {
          type = 'llm'
        } else if (Array.isArray(msg.files) && msg.files.length) {
          type = 'file'
        } else if (['tool', 'flow', 'knowledge'].includes(msg.category)) {
          type = 'runLog'
        } else if (msg.category === 'processing') {
          type = 'hidden'
        } else if (msg.category === 'reasoning_answer') {
          type = 'reasoning'
        }

        switch (type) {
          case 'user':
            return (
              <MessageUser
                debug={debug}
                mark={mark}
                key={String(msg.id ?? index)}
                useName={useName}
                data={msg}
                onMarkClick={() => onMarkClick?.('question', msg.id, findQa(messagesList, index))}
              />
            )
          case 'llm':
            return (
              <MessageBs
                debug={debug}
                mark={mark}
                logo={logo}
                key={String(msg.id ?? index)}
                version={version}
                data={msg}
                chat={chat}
                onUnlike={() => { }}
                onSource={() => { }}
                onMarkClick={() => onMarkClick?.('answer', msg.id, findQa(messagesList, index))}
              />
            )
          case 'separator': {
            const text = typeof msg.message === 'string' ? msg.message : t('chat.roundOver')
            return <Separator key={String(msg.id ?? index)} text={text} />
          }
          case 'file':
            return <FileBs key={String(msg.id ?? index)} data={msg} />
          case 'runLog':
            return <RunLog key={String(msg.id ?? index)} data={msg} />
          case 'hidden':
            return null
          case 'reasoning':
            return <MessageBs key={String(msg.id ?? index)} data={msg} />
          default:
            return (
              <div className="text-sm mt-2 border rounded-sm p-2" key={String(msg.id ?? index)}>
                Unknown message type
              </div>
            )
        }
      })}
      {awaitingReply && (
        <div className="py-2 pl-2">
          <div className="inline-flex items-center gap-1.5 text-text-hint">
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.24s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-bounce [animation-delay:-0.12s]" />
            <span className="h-1.5 w-1.5 rounded-full bg-current animate-bounce" />
          </div>
        </div>
      )}
    </div>
  )
}
