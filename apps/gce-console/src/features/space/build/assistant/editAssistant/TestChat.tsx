import { useEffect, useMemo } from 'react'
import { getApiBasePath } from '@/lib/base-ur'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import AppAvator from '@/features/space/build/flow/cardComponent/avatar'
import { AppNumType } from '@/features/space/build/flow/app'
import appConfig from '@/config/app'
import chatBg from '@/assets/imgs/chat-bg.png'
import { useAssistantStore } from '../assistant-store'
import ChatComponent from './chatComponent'
import { useMessageStore } from './chatComponent/messageStore'
import bkPoints from '@/assets/imgs/points.png'
import { toAssistantWsInteractionConfig } from '../interaction-config'
import { toAssistantWsFiles } from '../ws-payload'
import SvgIcon from '@/components/common/svg-icon'
import { useTheme } from '@/context/theme-provider'

export type TestChatProps = {
  assistantId: number
  guideQuestion?: string[]
}

export default function TestChat({ assistantId, guideQuestion = [] }: TestChatProps) {
  const { t } = useTranslation('flow')
  const { userInfo } = useAuth()
  const { resolvedTheme } = useTheme()
  const { assistantState } = useAssistantStore()
  const { messages, changeChatId, clearMsgs } = useMessageStore()

  const wsUrl = useMemo(() => {
    if (!assistantId || !userInfo?.id) return ''
    const host = appConfig.websocketHost || window.location.host
    const basePath = getApiBasePath()
    return `${host}${basePath}/atai-agent-platform/api/v1/assistant/chat/${assistantId}?user_id=${userInfo.id}`
  }, [assistantId, userInfo?.id])

  useEffect(() => {
    changeChatId('')
    clearMsgs()
  }, [assistantId, changeChatId, clearMsgs])

  const getWsParamData = (action: string, msg: string, data?: Record<string, unknown>) => {
    const inputKey = 'input'
    const wsFiles = toAssistantWsFiles(
      data && typeof data === 'object'
        ? (data as { files?: unknown }).files
        : undefined
    )
    const payload: Record<string, unknown> = {
      chatHistory: messages,
      flow_id: assistantId,
      chat_id: '',
      name: assistantState.name,
      description: assistantState.description,
      inputs: {},
      interactionConfig: toAssistantWsInteractionConfig(assistantState.interactionConfig),
    }
    if (msg) {
      payload.inputs = { [inputKey]: msg }
    }
    if (wsFiles.length > 0) {
      payload.files = wsFiles
    }
    if (action === 'continue') {
      payload.action = action
    }
    return [payload, inputKey] as [Record<string, unknown>, string]
  }

  return (
    <div
      className="relative flex h-full min-h-0 flex-col bg-background-main-content"
    >
      <div className="z-10 flex w-full items-end gap-2 border-b border-border/60 bg-background-main-content/80 px-3 py-2 backdrop-blur-sm">
        <SvgIcon width={24} height={24} name='debug-preview'></SvgIcon>
        <span className="bg-[linear-gradient(90deg,#38F_0%,#B168FF_100%)] bg-clip-text text-transparent font-medium text-lg">{t('build.debugPreview')}</span>
      </div>

      <div
        className="relative min-h-0 flex-1 overflow-hidden"
        style={{
          backgroundImage: `${resolvedTheme === 'dark'
            ? 'linear-gradient(rgba(17,17,17,0.78),rgba(17,17,17,0.92)),'
            : 'linear-gradient(rgba(255,255,255,0.18),rgba(255,255,255,0.05)),'
            }url(${chatBg})`,
          backgroundPosition: 'center bottom',
          backgroundRepeat: 'no-repeat',
          backgroundSize: 'cover',
        }}
      >
        <ChatComponent
          debug
          clear
          logo={
            <AppAvator
              id={assistantState.name || assistantId}
              url={assistantState.logo}
              flowType={AppNumType.ASSISTANT}
              className="h-8 w-8 shrink-0"
            />
          }
          questions={guideQuestion}
          useName=""
          guideWord={assistantState.guideWord}
          wsUrl={wsUrl}
          onBeforSend={getWsParamData}
          onClickClear={clearMsgs}
          allowUpload={assistantState.interactionConfig.fileUpload}
          allowVoiceInput={assistantState.interactionConfig.voiceInput}
        />
      </div>
    </div>
  )
}
