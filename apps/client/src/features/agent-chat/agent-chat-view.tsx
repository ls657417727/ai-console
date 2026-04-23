import { Spinner } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import ChatContainer from './chat/ChatContainer'
import type { UseWorkspaceChatResult } from './hooks/use-agent-chat'
import Loading from '@/components/common/loading'
import { useEffect, useRef, useState } from 'react'
import { generateUUID } from './chat/constants'

export default function AgentChatView(props: UseWorkspaceChatResult) {
  const { t } = useTranslation()
  const {
    loading,
    error,
    flowId,
    flowType,
    assistantInfo,
    flowInfo,
    flowChatData,
    assistantWsUrl,
    flowWsUrl,
    guideQuestions,
    guideWord,
    dialogId,
  } = props
  const getKey = (dialogId: string | undefined) => `${flowType}-${flowId}-${dialogId ?? 'new'}`
  const initDialog = useRef('')
  const [chatContainerKey, setChatContainerKey] = useState(getKey(dialogId))
  const initDomRef = useRef(false)
  // useEffect(() => {
  //   if (dialogId) {
  //     setChatContainerKey(getKey(dialogId))
  //   }else if(initDomRef.current) {
  //     setChatContainerKey(getKey(new Date().getTime() + ''+generateUUID(6)))
  //   }
  //   initDomRef.current = true
  // }, [dialogId])
  // useEffect(() => {
  //   // 切换对话
  //   if (dialogId && initDialog.current) {
  //     setChatContainerKey(getKey(dialogId))
  //   }
  //   initDialog.current = dialogId || '';
  //   if (!dialogId && initDomRef.current) {
  //     setChatContainerKey(getKey(new Date().getTime() + ''+generateUUID(6)))
  //   }
  //   initDomRef.current = true
  // }, [dialogId])
  if (loading) {
    return (
      <div className='flex h-full w-full min-h-[560px] items-center justify-center rounded-xl'>
        <div className='flex items-center gap-2 text-sm text-muted-foreground'>
          <Loading loading className='!static !inset-auto !z-auto !bg-transparent !backdrop-blur-0' />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className='flex h-full min-h-[560px] w-full items-center justify-center rounded-xl'>
        <div className='text-muted-foreground text-sm'>{error}</div>
      </div>
    )
  }

  if (!assistantWsUrl && !flowWsUrl) {
    return (
      <div className='flex h-full min-h-[560px] w-full items-center justify-center rounded-xl'>
        <div className='text-muted-foreground text-sm'>
          {t('page.agent.error')}
        </div>
      </div>
    )
  }

  return (
    <div className='h-full min-h-[560px] w-full'>
      <ChatContainer
        // key={chatContainerKey}
        flowType={flowType}
        flowId={flowId}
        assistantInfo={assistantInfo}
        flowInfo={flowInfo}
        flowChatData={flowChatData}
        assistantWsUrl={assistantWsUrl}
        flowWsUrl={flowWsUrl}
        guideQuestions={guideQuestions}
        guideWord={guideWord}
        initialDialogId={dialogId}
      />
    </div>
  )
}
