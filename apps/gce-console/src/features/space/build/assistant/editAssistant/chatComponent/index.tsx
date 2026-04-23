import { type ReactNode } from 'react'
import ChatInput, { type ChatBeforeSend } from './ChatInput'
import MessagePanne from './MessagePanne'

export type ChatComponentProps = {
  stop?: boolean
  debug?: boolean
  logo?: ReactNode | null
  clear?: boolean
  questions?: string[]
  form?: boolean
  useName?: string
  inputForm?: ReactNode | null
  guideWord?: string
  wsUrl: string
  onBeforSend: ChatBeforeSend
  onClickClear?: () => void
  chat?: unknown
  loadMore?: () => void
  version?: string
  allowUpload?: boolean
  allowVoiceInput?: boolean
}

export default function ChatComponent({
  stop: _stop = false,
  debug = false,
  logo = null,
  clear = false,
  questions = [],
  form = false,
  useName = '',
  inputForm = null,
  guideWord = '',
  wsUrl,
  onBeforSend,
  onClickClear,
  chat,
  loadMore = () => {},
  version,
  allowUpload = false,
  allowVoiceInput = false,
}: ChatComponentProps) {
  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <MessagePanne
        logo={logo}
        debug={debug}
        version={version}
        useName={useName}
        guideWord={guideWord}
        questions={questions}
        loadMore={loadMore}
        chat={chat}
      />
      <ChatInput
        clear={clear}
        version={version}
        form={form}
        wsUrl={wsUrl}
        inputForm={inputForm}
        onBeforSend={onBeforSend}
        onClickClear={onClickClear}
        allowUpload={allowUpload}
        allowVoiceInput={allowVoiceInput}
      />
    </div>
  )
}
